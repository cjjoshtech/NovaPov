import { NextResponse } from "next/server";
import { aw, endpoint, fileIdFor, projectId } from "@/shim/aw";
import { checkToken } from "@/shim/client";

/** Private files (problem-report screenshots) with a short-lived signed link. */
type Ctx = { params: Promise<{ bucket: string; path: string[] }> };
export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: Ctx) {
  const { bucket, path } = await ctx.params;
  const p = (path ?? []).join("/");
  let ok = false;
  try {
    ok = checkToken(bucket, p, new URL(req.url).searchParams.get("token"));
  } catch {
    ok = false;
  }
  if (!ok) return new NextResponse("Link expired", { status: 403 });
  void aw;
  const key = req.headers.get("x-appwrite-key") ?? process.env.APPWRITE_API_KEY ?? "";
  const r = await fetch(`${endpoint()}/storage/buckets/${bucket}/files/${fileIdFor(p)}/view`, {
    headers: { "X-Appwrite-Project": projectId(), "X-Appwrite-Key": key },
    cache: "no-store",
  });
  if (!r.ok) return new NextResponse("Not found", { status: 404 });
  return new NextResponse(r.body, { headers: { "content-type": r.headers.get("content-type") ?? "application/octet-stream", "Cache-Control": "private, max-age=300" } });
}
