/**
 * Minimal Appwrite REST client used by the Supabase compatibility layer.
 * Server only. The API key comes from Appwrite itself: at run time it is the
 * short-lived key Appwrite sends on every request (x-appwrite-key header), at
 * build time it is APPWRITE_SITE_API_KEY. No long-lived key is stored.
 */
export const DB_ID = "public";

type G = typeof globalThis & { __npKey?: { k: string; at: number } };
const g = globalThis as G;

export function endpoint() {
  return (
    process.env.APPWRITE_SITE_API_ENDPOINT ||
    process.env.APPWRITE_ENDPOINT ||
    process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT ||
    "https://nyc.cloud.appwrite.io/v1"
  ).replace(/\/$/, "");
}
export function projectId() {
  return process.env.APPWRITE_SITE_PROJECT_ID || process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || "6b2fda1b00321c3f4e28";
}

/** Remember the newest request key so code running outside a request (caches) can still read. */
export function rememberKey(k: string | null | undefined) {
  if (k) g.__npKey = { k, at: Date.now() };
}

async function apiKey(): Promise<string> {
  // At run time Appwrite sends a short-lived key with every request; at build time it sets APPWRITE_SITE_API_KEY.
  try {
    const { headers } = await import("next/headers");
    const k = (await headers()).get("x-appwrite-key");
    if (k) {
      rememberKey(k);
      return k;
    }
  } catch {
    /* not inside a request (build, cached/static work) */
  }
  if (g.__npKey && Date.now() - g.__npKey.at < 10 * 60 * 1000) return g.__npKey.k;
  return process.env.APPWRITE_API_KEY || process.env.APPWRITE_SITE_API_KEY || g.__npKey?.k || "";
}

/** Errors Next.js uses for control flow (redirect, notFound, dynamic rendering) must never be swallowed. */
export function isNextSignal(e: unknown) {
  return !!e && typeof e === "object" && typeof (e as { digest?: unknown }).digest === "string";
}

export class AwError extends Error {
  code: number;
  type: string;
  constructor(message: string, code: number, type: string) {
    super(message);
    this.code = code;
    this.type = type;
  }
}

export async function aw<T = any>(
  method: string,
  path: string,
  body?: unknown,
  opts: { session?: string; noKey?: boolean; form?: FormData; headers?: Record<string, string> } = {},
): Promise<T> {
  const h: Record<string, string> = { "X-Appwrite-Project": projectId(), ...(opts.headers ?? {}) };
  if (!opts.noKey) {
    const k = await apiKey();
    if (k) h["X-Appwrite-Key"] = k;
  }
  if (opts.session) h["X-Appwrite-Session"] = opts.session;
  let payload: BodyInit | undefined;
  if (opts.form) payload = opts.form;
  else if (body !== undefined && method !== "GET") {
    h["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const res = await fetch(endpoint() + path, { method, headers: h, body: payload });
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new AwError(String(data?.message ?? res.statusText), res.status, String(data?.type ?? ""));
  }
  return data as T;
}

export type Q = Record<string, unknown>;
export const qs = (queries: Q[]) => queries.map((q) => "queries[]=" + encodeURIComponent(JSON.stringify(q))).join("&");

export async function listRows(table: string, queries: Q[], total = false) {
  const extra = total ? "" : "&total=false";
  return aw<{ total: number; rows: any[] }>("GET", `/tablesdb/${DB_ID}/tables/${table}/rows?${qs(queries)}${extra}`);
}
export const createRow = (table: string, rowId: string, data: Record<string, unknown>) =>
  aw("POST", `/tablesdb/${DB_ID}/tables/${table}/rows`, { rowId, data });
export const updateRow = (table: string, rowId: string, data: Record<string, unknown>) =>
  aw("PATCH", `/tablesdb/${DB_ID}/tables/${table}/rows/${rowId}`, { data });
export const deleteRow = (table: string, rowId: string) => aw("DELETE", `/tablesdb/${DB_ID}/tables/${table}/rows/${rowId}`);

export const fileViewUrl = (bucket: string, fileId: string) =>
  `${endpoint()}/storage/buckets/${bucket}/files/${encodeURIComponent(fileId)}/view?project=${projectId()}`;

/** File id used in Appwrite for a storage path: the file name without its extension. */
export const fileIdFor = (path: string) =>
  (path.split("/").pop() ?? path).replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 36) || "file";
