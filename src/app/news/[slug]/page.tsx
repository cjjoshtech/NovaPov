import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/news/ArticleView";
import { getPublishedArticle, getPublishedSlugs } from "@/lib/news/queries";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await getPublishedSlugs(100)).map((s) => ({ slug: s.slug }));
}

function absoluteUrl(path: string) {
  if (/^https?:\/\//i.test(path)) return path;
  return SITE_URL ? `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}` : path;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) return {};
  const url = `/news/${slug}`;
  // Share cards use our own address, so platforms get the image directly (no redirect).
  // New address so platforms fetch the fast image afresh (old cached failures are skipped).
  const cover = article.cover_image_url ?? "";
  const images = [/\.jpe?g(\?|$)/i.test(cover) ? absoluteUrl(`/api/story-image/${slug}`) : absoluteUrl(`/news/${slug}/opengraph-image`)];
  return {
    title: article.title,
    description: article.summary ?? undefined,
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      siteName: SITE_NAME,
      title: article.title,
      description: article.summary ?? undefined,
      url,
      images,
    },
    twitter: { card: "summary_large_image", title: article.title, description: article.summary ?? undefined, images },
  };
}

export default async function NewsStoryPage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug);
  if (!article) notFound();
  // Articles are switched off, and /articles/[slug] forwards here, so every story kind is shown at /news.
  // (Sending "article" stories back to /articles made the two pages forward to each other forever.)
  return <ArticleView article={article} basePath="/news" />;
}
