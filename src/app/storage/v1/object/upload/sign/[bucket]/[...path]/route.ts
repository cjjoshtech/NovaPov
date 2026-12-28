import { NextResponse } from "next/server";
import { checkToken, uploadBytes } from "@/shim/client";

/** Receives a file sent with a one-time upload ticket (issued by the server after its own checks). */
type Ctx = { params: Promise<{ bucket: string; path: string[] }> };
export const dynamic = "force-dynamic";
const BUCKETS = new Set(["article-images", "avatars", "ad-media", "story-media", "problem-reports"]);
const MAX = 200 * 1024 * 1024;

async function handle(req: Request, ctx: Ctx) {
  const { bucket, path } = await ctx.params;
  const p = (path ?? []).join("/");
  if (!BUCKETS.has(bucket)) return new NextResponse("Unknown bucket", { status: 404 });
  let ok = false;
  try {
    ok = checkToken(bucket, p, new URL(req.url).searchParams.get("token"));
  } catch {
    ok = false;
  }
  if (!ok) return new NextResponse("Upload ticket expired. Try again.", { status: 403 });
  let bytes: Uint8Array;
  let type = req.headers.get("content-type") ?? "application/octet-stream";
  if (type.startsWith("multipart/form-data")) {
    const form = await req.formData();
    const f = form.get("file") ?? [...form.values()].find((v) => typeof v !== "string");
    if (!f || typeof f === "string") return new NextResponse("No file", { status: 400 });
    bytes = new Uint8Array(await f.arrayBuffer());
    type = f.type || type;
  } else bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0 || bytes.length > MAX) return new NextResponse("File is empty or too big", { status: 413 });
  try {
    await uploadBytes(bucket, p, bytes, type, false);
  } catch (e) {
    return new NextResponse(e instanceof Error ? e.message : "Upload failed", { status: 500 });
  }
  return NextResponse.json({ Key: `${bucket}/${p}` });
}
export const PUT = handle;
export const POST = handle;
