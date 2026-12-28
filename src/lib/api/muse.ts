import "server-only";
import { createPublicClient } from "@/lib/supabase/public";

export type Result = { ok: true; data: unknown } | { ok: false; status: number; error: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: unknown): s is string => typeof s === "string" && UUID.test(s);

export function bearer(req: Request): string {
  const m = /^Bearer\s+(\S+)$/i.exec(req.headers.get("authorization") ?? "");
  return m ? m[1] : "";
}

const fail = (status: number, error: string): Result => ({ ok: false, status, error });

async function rpc(name: string, args: Record<string, unknown>): Promise<Result> {
  const sb = createPublicClient();
  if (!sb) return fail(503, "The database isn't connected.");
  const { data, error } = await sb.rpc(name, args);
  if (error) {
    const m = error.message ?? "";
    if (/invalid_token/.test(m)) return fail(401, "The token is invalid, expired or revoked, or it does not have this permission.");
    if (/not_found|story_not_found/.test(m)) return fail(404, "That story was not found, or it is not one the token may use.");
    if (/bot_missing/.test(m)) return fail(500, "The AI writer account is missing.");
    return fail(400, m.slice(0, 300));
  }
  return { ok: true, data };
}

export const ops = {
  categories: (t: string) => rpc("api_list_categories", { p_token: t }),
  list: (t: string, status?: string, limit?: number) => rpc("api_list_stories", { p_token: t, p_status: status ?? null, p_limit: limit ?? 20 }),
  get: (t: string, id: string) => (isUuid(id) ? rpc("api_get_story", { p_token: t, p_id: id }) : Promise.resolve(fail(400, "id must be a story id."))),
  create: (t: string, fields: Record<string, unknown>) => rpc("api_create_draft", { p_token: t, p_fields: fields }),
  update: (t: string, id: string, fields: Record<string, unknown>) => (isUuid(id) ? rpc("api_update_draft", { p_token: t, p_id: id, p_fields: fields }) : Promise.resolve(fail(400, "id must be a story id."))),
  submit: (t: string, id: string) => (isUuid(id) ? rpc("api_submit_for_review", { p_token: t, p_id: id }) : Promise.resolve(fail(400, "id must be a story id."))),
  analytics: (t: string, days?: number) => rpc("api_analytics", { p_token: t, p_days: days ?? 7 }),
};

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  const text = await req.text();
  if (text.length > 400_000) return null;
  try {
    const j: unknown = JSON.parse(text || "{}");
    return j && typeof j === "object" && !Array.isArray(j) ? (j as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}


const MAX_IMAGE = 3 * 1024 * 1024;
function sniff(b: Uint8Array): { ext: "jpg" | "png" | "webp"; type: string } | null {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.length > 12 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { ext: "png", type: "image/png" };
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return { ext: "webp", type: "image/webp" };
  return null;
}

/** Reads a picture sent either as the raw image or as JSON {"content_base64": "..."}. */
export async function readUpload(req: Request): Promise<Uint8Array | string> {
  const ct = (req.headers.get("content-type") ?? "").toLowerCase();
  if (ct.startsWith("image/")) return new Uint8Array(await req.arrayBuffer());
  const text = await req.text();
  if (text.length > 4_400_000) return "The picture is too large (max 3 MB).";
  try {
    const j: unknown = JSON.parse(text);
    const b64 = j && typeof j === "object" ? (j as Record<string, unknown>).content_base64 : undefined;
    if (typeof b64 !== "string") return "Send JSON like {\"content_base64\":\"...\"} or the raw picture with an image Content-Type.";
    return new Uint8Array(Buffer.from(b64.replace(/^data:[^,]*,/, ""), "base64"));
  } catch {
    return "Send valid JSON.";
  }
}

/** Uploads a picture through a one-time, token-checked slot and returns its public address. */
export async function uploadImage(token: string, bytes: Uint8Array): Promise<Result> {
  const kind = sniff(bytes);
  if (!kind) return fail(400, "Use a JPG, PNG or WebP picture.");
  if (bytes.length > MAX_IMAGE) return fail(413, "The picture is too large (max 3 MB).");
  const slot = await rpc("api_new_upload_slot", { p_token: token, p_ext: kind.ext });
  if (!slot.ok) return slot;
  const sb = createPublicClient();
  if (!sb) return fail(503, "The database isn't connected.");
  const path = String(slot.data);
  const up = await sb.storage.from("article-images").upload(path, bytes, { contentType: kind.type, upsert: false, cacheControl: "31536000" });
  if (up.error) return fail(502, "The upload failed. Try again.");
  const fin = await rpc("api_finish_upload", { p_token: token, p_path: path });
  return fin.ok ? { ok: true, data: { url: String(fin.data) } } : fin;
}
