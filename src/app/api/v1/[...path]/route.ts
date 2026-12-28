import { NextResponse } from "next/server";
import { bearer, ops, isUuid, readJson, readUpload, uploadImage, type Result } from "@/lib/api/muse";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ path?: string[] }> };

function out(r: Result) {
  return NextResponse.json(r.ok ? { ok: true, data: r.data } : { ok: false, error: r.error }, { status: r.ok ? 200 : r.status, headers: { "Cache-Control": "no-store" } });
}
const err = (status: number, error: string): Result => ({ ok: false, status, error });

async function handle(req: Request, ctx: Ctx) {
  const token = bearer(req);
  if (!token) return out(err(401, "Send your token as: Authorization: Bearer <token>"));
  const [a, b, c] = (await ctx.params).path ?? [];
  const m = req.method;
  const q = new URL(req.url).searchParams;

  if (m === "GET" && a === "categories" && !b) return out(await ops.categories(token));
  if (m === "GET" && a === "analytics" && !b) return out(await ops.analytics(token, Number(q.get("days")) || 7));
  if (m === "POST" && a === "uploads" && !b) {
    const bytes = await readUpload(req);
    return out(typeof bytes === "string" ? err(400, bytes) : await uploadImage(token, bytes));
  }
  if (a === "stories") {
    if (!b) {
      if (m === "GET") return out(await ops.list(token, q.get("status") ?? undefined, Number(q.get("limit")) || undefined));
      if (m === "POST") {
        const body = await readJson(req);
        return out(body ? await ops.create(token, body) : err(400, "Send a JSON object (max 400 KB)."));
      }
    } else if (isUuid(b)) {
      if (m === "GET" && !c) return out(await ops.get(token, b));
      if (m === "PATCH" && !c) {
        const body = await readJson(req);
        return out(body ? await ops.update(token, b, body) : err(400, "Send a JSON object (max 400 KB)."));
      }
      if (m === "POST" && c === "submit") return out(await ops.submit(token, b));
    }
  }
  return out(err(404, "Unknown endpoint."));
}

export const GET = handle;
export const POST = handle;
export const PATCH = handle;
