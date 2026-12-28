import type { MetadataRoute } from "next";
import { getCategories, getPublishedSlugs } from "@/lib/news/queries";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!SITE_URL) return [];
  const [slugs, categories] = await Promise.all([getPublishedSlugs(), getCategories()]);
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/news`, changeFrequency: "hourly", priority: 0.9 },
    ...["about", "editorial-standards", "privacy", "terms", "contact", "topics", "videos", "podcasts", "big-tech", "companies", "people", "help"].map((p) => ({ url: `${SITE_URL}/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
    ...categories.map((c) => ({ url: `${SITE_URL}/categories/${c.slug}`, changeFrequency: "daily" as const, priority: 0.6 })),
    ...slugs.map((s) => {
      const gallery = Array.isArray(s.images) ? (s.images as { url?: unknown }[]).map((i) => i?.url).filter((u): u is string => typeof u === "string") : [];
      const pics = [s.cover_image_url, ...gallery].filter((u): u is string => typeof u === "string" && /^https?:\/\//.test(u));
      return { url: `${SITE_URL}/news/${s.slug}`, lastModified: s.updated_at, priority: 0.7, ...(pics.length ? { images: Array.from(new Set(pics)).slice(0, 10) } : {}) };
    }),
  ];
}
