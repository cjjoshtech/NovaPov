import "server-only";
import { memo as unstable_cache } from "@/shim/cache";
import { createPublicClient } from "@/lib/supabase/public";
import type { ArticleFull, ArticleSummary, Category } from "@/lib/news/types";

export const PAGE_SIZE = 12;

const SUMMARY_COLUMNS =
  "id, slug, title, summary, cover_image_url, cover_thumb_url, cover_image_alt, published_at, author_name, author_role, is_breaking, kind, reading_minutes, why_it_matters, category:categories!articles_category_id_fkey(slug, name)";
const FULL_COLUMNS = `${SUMMARY_COLUMNS}, body, sources, correction_note, corrected_at, updated_at, comments_enabled, images, cover_image_credit, cover_image_credit_url, author_avatar_url, video_url, audio_url`;

/** Stories that list one of these categories as an extra ("also show in") category. */
async function extraArticleIds(db: NonNullable<ReturnType<typeof createPublicClient>>, categoryIds: string[]) {
  if (categoryIds.length === 0) return [] as string[];
  const { data } = await db.from("article_categories").select("article_id").in("category_id", categoryIds).limit(500);
  return (data ?? []).map((r) => r.article_id as string);
}
const inCategories = (ids: string[], extra: string[]) =>
  extra.length ? `category_id.in.(${ids.join(",")}),id.in.(${extra.join(",")})` : `category_id.in.(${ids.join(",")})`;

// supabase-js types joined rows loosely; the shapes above are what we select.
const asSummaries = (rows: unknown) => (rows ?? []) as unknown as ArticleSummary[];

async function loadCategories(): Promise<Category[]> {
  const db = createPublicClient();
  if (!db) return [];
  // V3 adds is_active/legacy; before that migration the columns do not exist, so fall back to the V2 query.
  const v3 = await db.from("categories").select("id, slug, name, parent_id, legacy").eq("is_active", true).order("sort_order");
  if (!v3.error) {
    // Old categories stay visible only while published stories still sit in them (nothing disappears before the owner approves the remap).
    const { data: used } = await db.rpc("used_category_ids");
    const inUse = new Set(((used ?? []) as { category_id: string }[]).map((r) => r.category_id));
    return (v3.data ?? []).filter((c) => !c.legacy || inUse.has(c.id)).map((c) => ({ id: c.id, slug: c.slug, name: c.name, parent_id: c.parent_id })) as Category[];
  }
  const { data } = await db.from("categories").select("id, slug, name, parent_id").order("sort_order");
  return (data ?? []) as Category[];
}

async function getCategoryBySlugFresh(slug: string): Promise<Category | null> {
  const db = createPublicClient();
  if (!db) return null;
  const { data } = await db.from("categories").select("id, slug, name, parent_id").eq("slug", slug).maybeSingle();
  return (data as Category | null) ?? null;
}

/** The big technology companies for the Big Tech menu and page. */
async function loadBigTechCompanies() {
  const db = createPublicClient();
  if (!db) return [] as { id: string; slug: string; name: string }[];
  const { data } = await db.from("big_tech_categories").select("category:categories(id, slug, name, sort_order)");
  return ((data ?? []) as unknown as { category: { id: string; slug: string; name: string; sort_order: number } | null }[])
    .map((r) => r.category)
    .filter((c): c is NonNullable<typeof c> => !!c)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map(({ id, slug, name }) => ({ id, slug, name }));
}

async function getPublishedArticlesFresh(options: { page?: number; categoryId?: string | string[]; kind?: "news" | "article" } = {}) {
  const db = createPublicClient();
  if (!db) return { articles: [] as ArticleSummary[], total: 0, available: false };

  const page = Math.max(1, Math.floor(options.page ?? 1));
  const from = (page - 1) * PAGE_SIZE;

  let query = db
    .from("articles")
    .select(SUMMARY_COLUMNS, { count: "exact" })
    .eq("kind", options.kind ?? "news")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  if (options.categoryId) {
    const ids = Array.isArray(options.categoryId) ? options.categoryId : [options.categoryId];
    query = query.in("category_id", ids);
  }

  const { data, count } = await query;
  return { articles: asSummaries(data), total: count ?? 0, available: true };
}

async function getFrontPageFresh() {
  const db = createPublicClient();
  if (!db) return { top: null as ArticleSummary | null, secondary: [] as ArticleSummary[], latest: [] as ArticleSummary[], breaking: [] as ArticleSummary[], pool: [] as ArticleSummary[], available: false };
  const { data } = await db
    .from("articles")
    .select(SUMMARY_COLUMNS)
    .eq("kind", "news")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(40);
  const articles = asSummaries(data);
  const breaking = articles.filter((a) => a.is_breaking).slice(0, 3);
  const rest = articles.filter((a) => !a.is_breaking);
  const top = rest[0] ?? articles[0] ?? null;
  const secondary = (rest.length > 0 ? rest.slice(1, 5) : articles.slice(1, 5));
  const usedIds = new Set([top?.id, ...secondary.map((s) => s.id)].filter(Boolean));
  const latest = articles.filter((a) => !usedIds.has(a.id)).slice(0, 10);
  return { top, secondary, latest, breaking, pool: articles.filter((a) => !a.is_breaking), available: true };
}

async function getCategoryLeadFresh(categoryId: string | string[]) {
  const db = createPublicClient();
  if (!db) return { lead: null as ArticleSummary | null, rest: [] as ArticleSummary[] };
  let query = db
    .from("articles")
    .select(SUMMARY_COLUMNS)
    .eq("kind", "news")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(13);
  const ids = Array.isArray(categoryId) ? categoryId : [categoryId];
  query = query.in("category_id", ids);
  const { data } = await query;
  const articles = asSummaries(data);
  return { lead: articles[0] ?? null, rest: articles.slice(1) };
}

/** Stories about the same topic first (shared keywords), then newest in the same category to fill up to 3. */
async function getRelatedArticlesFresh(articleId: string, categoryId: string | null) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  const { data: ids } = await db.rpc("related_article_ids", { p_article: articleId, p_limit: 3 });
  const topical = Array.isArray(ids) ? (ids as string[]) : [];
  let picked: ArticleSummary[] = [];
  if (topical.length) {
    const { data } = await db
      .from("articles")
      .select(SUMMARY_COLUMNS)
      .in("id", topical)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString());
    const byId = new Map(asSummaries(data).map((a) => [a.id, a] as const));
    picked = topical.map((id) => byId.get(id)).filter((a): a is ArticleSummary => Boolean(a));
  }
  if (picked.length >= 3) return picked.slice(0, 3);
  const more = await getRelatedByCategory(articleId, categoryId);
  const have = new Set(picked.map((a) => a.id));
  return [...picked, ...more.filter((a) => !have.has(a.id))].slice(0, 3);
}

async function getRelatedByCategory(articleId: string, categoryId: string | null) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  let query = db
    .from("articles")
    .select(SUMMARY_COLUMNS)
    .eq("kind", "news")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .neq("id", articleId)
    .order("published_at", { ascending: false })
    .limit(3);
  if (categoryId) query = query.eq("category_id", categoryId);
  const { data } = await query;
  return asSummaries(data);
}

async function getMostReadFresh(limit = 5) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  // Honest "most read": most recently published, labelled as trending.
  // Real view tracking is a later stage; never invent counts.
  const { data } = await db
    .from("articles")
    .select(SUMMARY_COLUMNS)
    .eq("kind", "news")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);
  return asSummaries(data);
}

async function getPublishedArticleFresh(slug: string): Promise<ArticleFull | null> {
  const db = createPublicClient();
  if (!db) return null;
  const { data } = await db
    .from("articles")
    .select(FULL_COLUMNS)
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  return (data as unknown as ArticleFull | null) ?? null;
}

async function getPublishedSlugsFresh(limit = 500) {
  const db = createPublicClient();
  if (!db) return [] as { slug: string; updated_at: string; cover_image_url?: string | null; images?: unknown }[];
  const { data } = await db
    .from("articles")
    .select("slug, updated_at, cover_image_url, images")
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as { slug: string; updated_at: string; cover_image_url?: string | null; images?: unknown }[];
}

export async function searchArticles(term: string, filters: { categoryIds?: string[]; kind?: "news" | "article" | "explainer"; since?: string } = {}) {
  const db = createPublicClient();
  if (!db) return { articles: [] as ArticleSummary[], available: false, fuzzy: false };
  let query = db
    .from("articles")
    .select(SUMMARY_COLUMNS)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .textSearch("search", term, { type: "websearch", config: "english" })
    .order("published_at", { ascending: false })
    .limit(30);
  if (filters.categoryIds && filters.categoryIds.length > 0) query = query.in("category_id", filters.categoryIds);
  if (filters.kind) query = query.eq("kind", filters.kind);
  if (filters.since) query = query.gte("published_at", filters.since);
  let { data } = await query;
  let fuzzy = false;
  if ((!data || data.length === 0) && term.trim().length >= 3) {
    // Nothing matched exactly: look for close matches so small typos still find the story.
    const { data: ids } = await db.rpc("search_fuzzy_ids", { p_q: term });
    if (Array.isArray(ids) && ids.length > 0) {
      let q2 = db.from("articles").select(SUMMARY_COLUMNS).in("id", ids as string[]).eq("status", "published").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(30);
      if (filters.categoryIds && filters.categoryIds.length > 0) q2 = q2.in("category_id", filters.categoryIds);
      if (filters.kind) q2 = q2.eq("kind", filters.kind);
      if (filters.since) q2 = q2.gte("published_at", filters.since);
      data = (await q2).data;
      fuzzy = true;
    }
  }
  return { articles: asSummaries(data), available: true, fuzzy };
}

export async function getApprovedComments(articleId: string) {
  const db = createPublicClient();
  if (!db) return [] as { id: string; author_name: string; body: string; created_at: string; parent_id: string | null }[];
  const { data } = await db
    .from("comments")
    .select("id, author_name, body, created_at, parent_id")
    .eq("article_id", articleId)
    .eq("status", "approved")
    .order("created_at", { ascending: true })
    .limit(200);
  return (data ?? []) as { id: string; author_name: string; body: string; created_at: string; parent_id: string | null }[];
}

async function getDailyBriefFresh(limit = 5) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  const base = () =>
    db
      .from("articles")
      .select(SUMMARY_COLUMNS)
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false });
  const { data: pinned } = await base().eq("brief_pinned", true).limit(limit);
  const chosen = asSummaries(pinned);
  if (chosen.length >= limit) return chosen.slice(0, limit);
  const { data: recent } = await base().eq("kind", "news").limit(limit + chosen.length);
  const ids = new Set(chosen.map((a) => a.id));
  for (const a of asSummaries(recent)) {
    if (chosen.length >= limit) break;
    if (!ids.has(a.id)) chosen.push(a);
  }
  return chosen;
}

/** Stories that carry a written "why it matters" line. */
async function getInSixtyFresh(limit = 4) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  const { data } = await db
    .from("articles")
    .select(SUMMARY_COLUMNS)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .not("why_it_matters", "is", null)
    .neq("why_it_matters", "")
    .order("published_at", { ascending: false })
    .limit(limit);
  return asSummaries(data);
}

export type ExplainerTerm = { term: string; definition: string };
export type Explainer = {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  takeaways: string[];
  terms: ExplainerTerm[];
  published_at: string | null;
};

const asExplainers = (rows: unknown) => (rows ?? []) as unknown as Explainer[];

/** Explainers written through the editorial workflow (articles of kind "explainer"). */
async function getExplainerStoriesFresh(limit = 24) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  const { data } = await db.from("articles").select(SUMMARY_COLUMNS).eq("kind", "explainer").eq("status", "published")
    .lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(limit);
  return asSummaries(data);
}

async function getExplainersFresh(limit = 24) {
  const db = createPublicClient();
  if (!db) return [] as Explainer[];
  const { data } = await db
    .from("explainers")
    .select("id, slug, title, summary, body, takeaways, terms, published_at")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(limit);
  return asExplainers(data);
}

async function getExplainerFresh(slug: string) {
  const db = createPublicClient();
  if (!db) return null;
  const { data } = await db
    .from("explainers")
    .select("id, slug, title, summary, body, takeaways, terms, published_at")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return (data as unknown as Explainer | null) ?? null;
}


/** Stories published in the last 7 days, newest first (used by the Saturday-night weekly recap). */
async function getWeeklyRecapFresh(limit = 8) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  const now = new Date();
  const since = new Date(now.getTime() - 7 * 24 * 3600 * 1000).toISOString();
  const { data } = await db
    .from("articles")
    .select(SUMMARY_COLUMNS)
    .eq("kind", "news")
    .eq("status", "published")
    .gte("published_at", since)
    .lte("published_at", now.toISOString())
    .order("published_at", { ascending: false })
    .limit(limit);
  return asSummaries(data);
}


// Menu data is the same for every visitor, so it is fetched once every two minutes instead of on every page.
export const getCategories = unstable_cache(loadCategories, ["np-categories-v1"], { revalidate: 120 });
export const getBigTechCompanies = unstable_cache(loadBigTechCompanies, ["np-bigtech-v1"], { revalidate: 120 });

// Public stories are the same for every visitor: keep each answer for a minute so pages load fast.
export const getCategoryBySlug = unstable_cache(getCategoryBySlugFresh, ["np-getCategoryBySlug"], { revalidate: 60 });
export const getPublishedArticles = unstable_cache(getPublishedArticlesFresh, ["np-getPublishedArticles"], { revalidate: 60 });
export const getFrontPage = unstable_cache(getFrontPageFresh, ["np-getFrontPage"], { revalidate: 60 });
export const getCategoryLead = unstable_cache(getCategoryLeadFresh, ["np-getCategoryLead"], { revalidate: 60 });
export const getRelatedArticles = unstable_cache(getRelatedArticlesFresh, ["np-getRelatedArticles"], { revalidate: 60 });
export const getMostRead = unstable_cache(getMostReadFresh, ["np-getMostRead"], { revalidate: 60 });
export const getPublishedArticle = unstable_cache(getPublishedArticleFresh, ["np-getPublishedArticle"], { revalidate: 60 });
export const getPublishedSlugs = unstable_cache(getPublishedSlugsFresh, ["np-getPublishedSlugs"], { revalidate: 60 });
export const getDailyBrief = unstable_cache(getDailyBriefFresh, ["np-getDailyBrief"], { revalidate: 60 });
export const getInSixty = unstable_cache(getInSixtyFresh, ["np-getInSixty"], { revalidate: 60 });
export const getExplainerStories = unstable_cache(getExplainerStoriesFresh, ["np-getExplainerStories"], { revalidate: 60 });
export const getExplainers = unstable_cache(getExplainersFresh, ["np-getExplainers"], { revalidate: 60 });
export const getExplainer = unstable_cache(getExplainerFresh, ["np-getExplainer"], { revalidate: 60 });
export const getWeeklyRecap = unstable_cache(getWeeklyRecapFresh, ["np-getWeeklyRecap"], { revalidate: 60 });

// Public stories are the same for every visitor: keep each answer for a minute so pages load fast.
export const getCategoryBySlug = unstable_cache(getCategoryBySlugFresh, ["np-getCategoryBySlug"], { revalidate: 60 });
export const getPublishedArticles = unstable_cache(getPublishedArticlesFresh, ["np-getPublishedArticles"], { revalidate: 60 });
export const getFrontPage = unstable_cache(getFrontPageFresh, ["np-getFrontPage"], { revalidate: 60 });
export const getCategoryLead = unstable_cache(getCategoryLeadFresh, ["np-getCategoryLead"], { revalidate: 60 });
export const getRelatedArticles = unstable_cache(getRelatedArticlesFresh, ["np-getRelatedArticles"], { revalidate: 60 });
export const getMostRead = unstable_cache(getMostReadFresh, ["np-getMostRead"], { revalidate: 60 });
export const getPublishedArticle = unstable_cache(getPublishedArticleFresh, ["np-getPublishedArticle"], { revalidate: 60 });
export const getPublishedSlugs = unstable_cache(getPublishedSlugsFresh, ["np-getPublishedSlugs"], { revalidate: 60 });
export const getDailyBrief = unstable_cache(getDailyBriefFresh, ["np-getDailyBrief"], { revalidate: 60 });
export const getInSixty = unstable_cache(getInSixtyFresh, ["np-getInSixty"], { revalidate: 60 });
export const getExplainerStories = unstable_cache(getExplainerStoriesFresh, ["np-getExplainerStories"], { revalidate: 60 });
export const getExplainers = unstable_cache(getExplainersFresh, ["np-getExplainers"], { revalidate: 60 });
export const getExplainer = unstable_cache(getExplainerFresh, ["np-getExplainer"], { revalidate: 60 });
export const getWeeklyRecap = unstable_cache(getWeeklyRecapFresh, ["np-getWeeklyRecap"], { revalidate: 60 });
