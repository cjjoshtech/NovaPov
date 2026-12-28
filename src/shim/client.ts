/**
 * Server-side stand-in for a supabase-js client, backed by Appwrite:
 * .from()/.rpc() (database), .auth (accounts and sessions), .storage (files).
 */
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { Db, siteOrigin, type Res } from "./db";
import { callRpc } from "./rpc";
import { aw, AwError, endpoint, fileIdFor, projectId } from "./aw";
import type { Ctx } from "./policies";

export const SESSION_COOKIE = "np-session";
export const RECOVERY_COOKIE = "np-recovery";

export type CookieIO = {
  get(name: string): string | undefined;
  set(name: string, value: string, maxAgeSeconds: number): void;
};

const cookieBase = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/" };
export const cookieOptions = (maxAge: number) => ({ ...cookieBase, maxAge });

type Sess = { u: string; s: string };
export function decodeSession(v: string | undefined): Sess | null {
  if (!v) return null;
  try {
    const o = JSON.parse(Buffer.from(v, "base64url").toString("utf8"));
    return typeof o?.u === "string" && typeof o?.s === "string" ? o : null;
  } catch {
    return null;
  }
}
const encodeSession = (s: Sess) => Buffer.from(JSON.stringify(s)).toString("base64url");

/* --------------------------------------------------------------- signing (uploads, private files) */

function signingSecret() {
  const s = process.env.NP_SIGNING_SECRET;
  if (!s || s.length < 32) throw new Error("NP_SIGNING_SECRET is not set");
  return s;
}
export function signToken(bucket: string, path: string, seconds: number) {
  const exp = Math.floor(Date.now() / 1000) + seconds;
  const mac = createHmac("sha256", signingSecret()).update(`${bucket}|${path}|${exp}`).digest("base64url");
  return `${exp}.${mac}`;
}
export function checkToken(bucket: string, path: string, token: string | null) {
  if (!token) return false;
  const [expS, mac] = token.split(".");
  const exp = Number(expS);
  if (!exp || exp < Date.now() / 1000 || !mac) return false;
  const want = createHmac("sha256", signingSecret()).update(`${bucket}|${path}|${exp}`).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(want);
  return a.length === b.length && timingSafeEqual(a, b);
}

/* --------------------------------------------------------------- files */

export async function uploadBytes(bucket: string, path: string, bytes: Uint8Array, contentType: string, upsert = false) {
  const fileId = fileIdFor(path);
  if (upsert) {
    try {
      await aw("DELETE", `/storage/buckets/${bucket}/files/${fileId}`);
    } catch {
      /* not there yet */
    }
  }
  const CH = 5 * 1024 * 1024;
  const name = path.split("/").pop() || "file";
  for (let start = 0; start < bytes.length || start === 0; start += CH) {
    const end = Math.min(start + CH, bytes.length);
    const fd = new FormData();
    fd.append("fileId", fileId);
    fd.append("file", new Blob([bytes.slice(start, end)], { type: contentType || "application/octet-stream" }), name);
    const headers: Record<string, string> = {};
    if (bytes.length > CH) {
      headers["Content-Range"] = `bytes ${start}-${end - 1}/${bytes.length}`;
      if (start > 0) headers["x-appwrite-id"] = fileId;
    }
    await aw("POST", `/storage/buckets/${bucket}/files`, undefined, { form: fd, headers });
    if (bytes.length === 0) break;
  }
  return fileId;
}

function storageApi() {
  return {
    from(bucket: string) {
      const publicUrl = (p: string) => `${siteOrigin()}/storage/v1/object/public/${bucket}/${p}`;
      return {
        async createSignedUploadUrl(path: string) {
          const token = signToken(bucket, path, 2 * 3600);
          return { data: { path, token, signedUrl: `${siteOrigin()}/storage/v1/object/upload/sign/${bucket}/${path}?token=${token}` }, error: null };
        },
        async upload(path: string, body: Blob | ArrayBuffer | Uint8Array | Buffer, opts?: { contentType?: string; upsert?: boolean; cacheControl?: string }) {
          try {
            let bytes: Uint8Array;
            if (body instanceof Uint8Array) bytes = body;
            else if (body instanceof ArrayBuffer) bytes = new Uint8Array(body);
            else bytes = new Uint8Array(await (body as Blob).arrayBuffer());
            const type = opts?.contentType || (body as Blob)?.type || "application/octet-stream";
            await uploadBytes(bucket, path, bytes, type, !!opts?.upsert);
            return { data: { path, id: fileIdFor(path), fullPath: `${bucket}/${path}` }, error: null };
          } catch (e) {
            return { data: null, error: { message: e instanceof Error ? e.message : "upload failed", statusCode: String((e as AwError).code ?? 500) } };
          }
        },
        async remove(paths: string[]) {
          const done: { name: string }[] = [];
          for (const p of paths) {
            try {
              await aw("DELETE", `/storage/buckets/${bucket}/files/${fileIdFor(p)}`);
              done.push({ name: p });
            } catch {
              /* already gone */
            }
          }
          return { data: done, error: null };
        },
        async createSignedUrls(paths: string[], seconds: number) {
          return {
            data: paths.map((p) => ({ path: p, error: null, signedUrl: `${siteOrigin()}/storage/v1/object/sign/${bucket}/${p}?token=${signToken(bucket, p, seconds)}` })),
            error: null,
          };
        },
        async createSignedUrl(path: string, seconds: number) {
          return { data: { signedUrl: `${siteOrigin()}/storage/v1/object/sign/${bucket}/${path}?token=${signToken(bucket, path, seconds)}` }, error: null };
        },
        getPublicUrl(path: string) {
          return { data: { publicUrl: publicUrl(path) } };
        },
      };
    },
  };
}

/* --------------------------------------------------------------- auth */

type AuthErr = { message: string; code?: string; status?: number; name: string };
const authErr = (message: string, code?: string, status?: number): AuthErr => ({ message, code, status, name: "AuthApiError" });

function toUser(a: any) {
  return {
    id: a.$id,
    aud: "authenticated",
    role: "authenticated",
    email: a.email,
    email_confirmed_at: a.emailVerification ? a.registration : null,
    created_at: a.registration ?? a.$createdAt,
    updated_at: a.$updatedAt,
    user_metadata: { display_name: a.name || undefined, ...(a.prefs ?? {}) },
    app_metadata: { provider: "email" },
    identities: [{ provider: "email" }],
  };
}

function mapAwAuthError(e: unknown): AuthErr {
  if (e instanceof AwError) {
    if (e.code === 429) return authErr("Too many requests", "over_request_rate_limit", 429);
    if (e.code === 409) return authErr("User already registered", "user_already_exists", 422);
    if (e.code === 401) return authErr("Invalid login credentials", "invalid_credentials", 400);
    if (e.code === 400 && /password/i.test(e.message)) return authErr(e.message, "weak_password", 422);
    return authErr(e.message, String(e.type || e.code), e.code);
  }
  return authErr(e instanceof Error ? e.message : String(e), "unexpected_failure", 500);
}

export function createAppClient(cookies: CookieIO) {
  let verified: Promise<any | null> | null = null;
  const session = () => decodeSession(cookies.get(SESSION_COOKIE));

  const verify = () => {
    if (!verified) {
      verified = (async () => {
        const s = session();
        if (!s) return null;
        try {
          return await aw("GET", "/account", undefined, { session: s.s, noKey: true });
        } catch {
          return null;
        }
      })();
    }
    return verified;
  };

  let ctxP: Promise<Ctx> | null = null;
  const ctx = () => {
    if (!ctxP) {
      ctxP = (async () => {
        const acct = await verify();
        if (!acct) return { uid: null, role: null, isAi: false };
        const { data } = await new Db(async () => ({ uid: acct.$id, role: null, isAi: false }), { bypass: true })
          .from("profiles")
          .select("role, is_ai, email")
          .eq("id", acct.$id)
          .maybeSingle();
        return { uid: acct.$id, role: data?.role ?? "user", isAi: !!data?.is_ai, email: acct.email };
      })();
    }
    return ctxP;
  };

  const setSession = (userId: string, secret: string, expire?: string) => {
    const maxAge = expire ? Math.max(60, Math.floor((new Date(expire).getTime() - Date.now()) / 1000)) : 60 * 60 * 24 * 30;
    cookies.set(SESSION_COOKIE, encodeSession({ u: userId, s: secret }), maxAge);
    verified = null;
    ctxP = null;
  };

  const db = new Db(ctx);

  const auth = {
    async getUser() {
      const a = await verify();
      if (!a) return { data: { user: null }, error: authErr("Auth session missing!", "session_not_found", 400) };
      return { data: { user: toUser(a) }, error: null };
    },
    async getClaims() {
      const s = session();
      return { data: s ? { claims: { sub: s.u } } : null, error: null };
    },
    async getSession() {
      const a = await verify();
      const s = session();
      return { data: { session: a && s ? { access_token: s.s, user: toUser(a) } : null }, error: null };
    },
    async signInWithPassword({ email, password }: { email: string; password: string }) {
      try {
        const sess: any = await aw("POST", "/account/sessions/email", { email, password });
        if (!sess?.secret) return { data: { user: null, session: null }, error: authErr("Sign-in is not available right now.", "unexpected_failure", 500) };
        setSession(sess.userId, sess.secret, sess.expire);
        const a = await aw("GET", "/account", undefined, { session: sess.secret, noKey: true });
        return { data: { user: toUser(a), session: { access_token: sess.secret } }, error: null };
      } catch (e) {
        return { data: { user: null, session: null }, error: mapAwAuthError(e) };
      }
    },
    async signUp({ email, password, options }: { email: string; password: string; options?: { data?: Record<string, unknown>; emailRedirectTo?: string } }) {
      const id = randomUUID();
      const name = String(options?.data?.display_name ?? "").trim().slice(0, 60);
      try {
        await aw("POST", "/users", { userId: id, email, password, name: name || undefined });
      } catch (e) {
        return { data: { user: null, session: null }, error: mapAwAuthError(e) };
      }
      try {
        await aw("PATCH", `/users/${id}/verification`, { emailVerification: true });
      } catch {
        /* not essential */
      }
      await new Db(async () => ({ uid: id, role: null, isAi: false }), { bypass: true })
        .from("profiles")
        .insert({ id, email, display_name: name || null });
      try {
        const sess: any = await aw("POST", "/account/sessions/email", { email, password });
        setSession(id, sess.secret, sess.expire);
        const a = await aw("GET", "/account", undefined, { session: sess.secret, noKey: true });
        return { data: { user: toUser(a), session: { access_token: sess.secret } }, error: null };
      } catch (e) {
        return { data: { user: { id, email, identities: [{}] }, session: null }, error: null, _e: e };
      }
    },
    async signOut() {
      const s = session();
      if (s) {
        try {
          await aw("DELETE", "/account/sessions/current", undefined, { session: s.s, noKey: true });
        } catch {
          /* already ended */
        }
      }
      cookies.set(SESSION_COOKIE, "", 0);
      verified = null;
      ctxP = null;
      return { error: null };
    },
    async resetPasswordForEmail(email: string, opts?: { redirectTo?: string }) {
      try {
        await aw("POST", "/account/recovery", { email, url: opts?.redirectTo ?? `${siteOrigin()}/auth/callback?next=/reset-password` });
      } catch (e) {
        if (e instanceof AwError && e.code === 429) return { data: null, error: authErr("rate limit", "over_email_send_rate_limit", 429) };
      }
      return { data: {}, error: null };
    },
    /** Our recovery links carry "rec:<userId>:<secret>" as the code. */
    async exchangeCodeForSession(code: string) {
      const m = /^rec:([^:]+):(.+)$/.exec(code ?? "");
      if (!m) return { data: null, error: authErr("Invalid link", "bad_code_verifier", 400) };
      cookies.set(RECOVERY_COOKIE, Buffer.from(JSON.stringify({ u: m[1], s: m[2] })).toString("base64url"), 3600);
      return { data: {}, error: null };
    },
    async verifyOtp(_p: unknown) {
      return { data: null, error: authErr("This link has expired. Request a new one.", "otp_expired", 403) };
    },
    async updateUser(attrs: { password?: string; email?: string; data?: Record<string, unknown> }) {
      const rec = decodeSession(cookies.get(RECOVERY_COOKIE));
      const a = await verify();
      try {
        if (!a && rec && attrs.password) {
          await aw("PUT", "/account/recovery", { userId: rec.u, secret: rec.s, password: attrs.password }, { noKey: true });
          cookies.set(RECOVERY_COOKIE, "", 0);
          const sess: any = await aw("POST", `/users/${rec.u}/sessions`, {});
          setSession(rec.u, sess.secret, sess.expire);
          const acct = await aw("GET", "/account", undefined, { session: sess.secret, noKey: true });
          return { data: { user: toUser(acct) }, error: null };
        }
        if (!a) return { data: { user: null }, error: authErr("Auth session missing!", "session_not_found", 401) };
        if (attrs.password) await aw("PATCH", `/users/${a.$id}/password`, { password: attrs.password });
        if (attrs.email) {
          await aw("PATCH", `/users/${a.$id}/email`, { email: attrs.email });
          await new Db(ctx, { bypass: true }).from("profiles").update({ email: attrs.email }).eq("id", a.$id);
        }
        if (attrs.data?.display_name !== undefined) await aw("PATCH", `/users/${a.$id}/name`, { name: String(attrs.data.display_name ?? "").slice(0, 128) });
        verified = null;
        const fresh = await verify();
        return { data: { user: fresh ? toUser(fresh) : null }, error: null };
      } catch (e) {
        return { data: { user: null }, error: mapAwAuthError(e) };
      }
    },
  };

  return {
    from: (t: string) => db.from(t),
    rpc: (name: string, args?: Record<string, unknown>) => rpcThenable(db, name, args ?? {}),
    auth,
    storage: storageApi(),
    channel: () => ({ on() { return this; }, subscribe() { return this; } }),
    removeChannel: () => Promise.resolve("ok"),
    /** for code that needs to know who is calling */
    _ctx: ctx,
  };
}

function rpcThenable(db: Db, name: string, args: Record<string, unknown>): RpcThen {
  let mode: "" | "single" | "maybe" = "";
  const exec = async () => {
    const r: any = await callRpc(db, name, args);
    if (!r.error && mode && Array.isArray(r.data)) {
      if (r.data.length === 0 && mode === "single") return { ...r, data: null, error: { message: "JSON object requested, multiple (or no) rows returned", code: "PGRST116", details: null, hint: null } };
      return { ...r, data: r.data[0] ?? null };
    }
    return r;
  };
  const p: RpcThen = {
    single() {
      mode = "single";
      return p;
    },
    maybeSingle() {
      mode = "maybe";
      return p;
    },
    then(ok, bad) {
      return exec().then(ok, bad);
    },
  };
  return p;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RpcThen = PromiseLike<Res<any>> & { single(): RpcThen; maybeSingle(): RpcThen };

/** A client with no signed-in person (public pages). */
export function createAnonClient() {
  return createAppClient({ get: () => undefined, set: () => {} });
}

export { endpoint, projectId };
