import { getPublishedArticles } from "@/lib/news/queries";
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/site";

export const revalidate = 300;

function escapeXml(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export async function GET() {
  const base = SITE_URL ?? "https://example.com";
  const feedUrl = `${base}/feed.xml`;
  const [p1, p2, p3] = await Promise.all([
    getPublishedArticles({ page: 1 }),
    getPublishedArticles({ page: 2 }),
    getPublishedArticles({ page: 3 }),
  ]);
  const all = [...p1.articles, ...p2.articles, ...p3.articles].slice(0, 30);
  const items = all.map((a) => {
    const link = `${base}/news/${a.slug}`;
    const imgUrl = a.cover_image_url ? (a.cover_image_url.startsWith("http") ? a.cover_image_url : `${base}${a.cover_image_url}`) : null;
    return `    <item>
      <title>${escapeXml(a.title)}</title>
      <link>${escapeXml(link)}</link>
      <guid isPermaLink="true">${escapeXml(link)}</guid>
      ${a.summary ? `<description>${escapeXml(a.summary)}</description>` : ""}
      ${a.published_at ? `<pubDate>${new Date(a.published_at).toUTCString()}</pubDate>` : ""}
      ${a.author_name ? `<dc:creator>${escapeXml(a.author_name)}</dc:creator>` : ""}
      ${a.category ? `<category>${escapeXml(a.category.name)}</category>` : ""}${imgUrl ? `\n      <enclosure url="${escapeXml(imgUrl)}" type="image/jpeg" length="0" />` : ""}
    </item>`;
  }).join("\n");
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">\n  <channel>\n    <title>${escapeXml(SITE_NAME)}</title>\n    <link>${escapeXml(base)}</link>\n    <description>${escapeXml(SITE_DESCRIPTION)}</description>\n    <language>en</language>\n    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />\n${items}\n  </channel>\n</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
