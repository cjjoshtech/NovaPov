import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import type { ArticleSummary } from "@/lib/news/types";

const COLS = "id, slug, title, summary, cover_image_url, cover_image_alt, published_at, author_name, author_role, is_breaking, kind, reading_minutes, why_it_matters, category:categories!articles_category_id_fkey(slug, name)";

/** Newest published stories (news, articles, explainers) in any of the given categories. */
export async function getStoriesIn(categoryIds: string[], limit = 30) {
  const db = createPublicClient();
  if (!db || categoryIds.length === 0) return [] as ArticleSummary[];
  const { data: extraRows } = await db.from("article_categories").select("article_id").in("category_id", categoryIds).limit(500);
  const extra = (extraRows ?? []).map((r) => r.article_id as string);
  const filter = extra.length ? `category_id.in.(${categoryIds.join(",")}),id.in.(${extra.join(",")})` : `category_id.in.(${categoryIds.join(",")})`;
  const { data } = await db.from("articles").select(COLS).eq("status", "published").lte("published_at", new Date().toISOString()).or(filter).order("published_at", { ascending: false }).limit(limit);
  return (data ?? []) as unknown as ArticleSummary[];
}
