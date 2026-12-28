import { getPublishedArticle } from "@/lib/news/queries";
import { GET as coverGET } from "@/app/api/cover/[slug]/route";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug).catch(() => null);
  const url = article?.cover_image_url ?? "";
  if (url) {
    try {
      const res = await fetch(url, { cache: "no-store" });
      const type = res.headers.get("content-type") ?? "";
      if (res.ok && type.startsWith("image/")) {
        return new Response(await res.arrayBuffer(), {
          headers: { "Content-Type": type, "Cache-Control": "public, max-age=0, s-maxage=3600" },
        });
      }
    } catch {}
  }
  return coverGET(req, { params: Promise.resolve({ slug }) });
}
