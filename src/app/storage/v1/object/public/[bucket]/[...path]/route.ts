import { NextResponse } from "next/server";
import { fileIdFor, fileViewUrl } from "@/shim/aw";

/** Public files keep their old address shape; this sends the browser to the file in Appwrite Storage. */
const PUBLIC = new Set(["article-images", "avatars", "ad-media", "story-media"]);
type Ctx = { params: Promise<{ bucket: string; path: string[] }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { bucket, path } = await ctx.params;
  if (!PUBLIC.has(bucket) || !path?.length) return new NextResponse("Not found", { status: 404 });
  const res = NextResponse.redirect(fileViewUrl(bucket, fileIdFor(path.join("/"))), 302);
  res.headers.set("Cache-Control", "public, max-age=86400, immutable");
  return res;
}
export const HEAD = GET;
