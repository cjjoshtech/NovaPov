import "server-only";
import { createPublicClient } from "@/lib/supabase/public";
import type { ArticleSummary } from "@/lib/news/types";

export type Entity = { id: string; kind: "company" | "person" | "topic"; slug: string; name: string; tagline: string | null; summary: string | null; image_url: string | null; website_url: string | null; x_url: string | null; linkedin_url: string | null };
const E = "id, kind, slug, name, tagline, summary, image_url, website_url, x_url, linkedin_url";
const A = "id, slug, title, summary, cover_image_url, cover_image_alt, published_at, author_name, author_role, is_breaking, kind, reading_minutes, why_it_matters, category:categories!articles_category_id_fkey(slug, name)";

export async function getEntities(kind: Entity["kind"]) {
  const db = createPublicClient();
  if (!db) return [] as Entity[];
  const { data } = await db.from("entities").select(E).eq("kind", kind).eq("is_active", true).order("name").limit(500);
  return (data ?? []) as Entity[];
}
export async function getEntity(kind: Entity["kind"], slug: string) {
  const db = createPublicClient();
  if (!db) return null;
  const { data } = await db.from("entities").select(E).eq("kind", kind).eq("slug", slug).eq("is_active", true).maybeSingle();
  return (data as Entity | null) ?? null;
}
/** Stories tagged with this entity, plus (for companies) stories in the category of the same name. */
export async function getEntityStories(entity: Entity, limit = 24) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  const ids = new Set<string>();
  const { data: tags } = await db.from("article_entities").select("article_id").eq("entity_id", entity.id).limit(300);
  (tags ?? []).forEach((t) => ids.add(t.article_id as string));
  let catFilter = "";
  if (entity.kind === "company") {
    const { data: cat } = await db.from("categories").select("id").eq("slug", entity.slug).maybeSingle();
    if (cat?.id) catFilter = `category_id.eq.${cat.id}`;
  }
  const parts = [ids.size ? `id.in.(${[...ids].join(",")})` : "", catFilter].filter(Boolean);
  if (parts.length === 0) return [] as ArticleSummary[];
  const { data } = await db.from("articles").select(A).eq("status", "published").lte("published_at", new Date().toISOString()).or(parts.join(",")).order("published_at", { ascending: false }).limit(limit);
  return (data ?? []) as unknown as ArticleSummary[];
}
export type Link = { id: string; relation: string; direction: "out" | "in"; other: Pick<Entity, "id" | "kind" | "slug" | "name"> };
export async function getEntityLinks(entityId: string): Promise<Link[]> {
  const db = createPublicClient();
  if (!db) return [];
  const sel = "id, relation, from:entities!entity_links_from_id_fkey(id, kind, slug, name, is_active), to:entities!entity_links_to_id_fkey(id, kind, slug, name, is_active)";
  const [o, i] = await Promise.all([
    db.from("entity_links").select(sel).eq("from_id", entityId).limit(60),
    db.from("entity_links").select(sel).eq("to_id", entityId).limit(60),
  ]);
  type Row = { id: string; relation: string; from: Entity & { is_active: boolean }; to: Entity & { is_active: boolean } };
  const out = ((o.data ?? []) as unknown as Row[]).map((r) => ({ id: r.id, relation: r.relation, direction: "out" as const, other: r.to }));
  const inn = ((i.data ?? []) as unknown as Row[]).map((r) => ({ id: r.id, relation: r.relation, direction: "in" as const, other: r.from }));
  return [...out, ...inn].filter((l) => l.other && (l.other as unknown as { is_active: boolean }).is_active !== false);
}
export async function getArticleEntities(articleId: string) {
  const db = createPublicClient();
  if (!db) return [] as Entity[];
  const { data } = await db.from("article_entities").select("entity:entities(id, kind, slug, name, tagline, summary, image_url, website_url, x_url, linkedin_url, is_active)").eq("article_id", articleId).limit(20);
  return ((data ?? []) as unknown as { entity: (Entity & { is_active: boolean }) | null }[]).map((r) => r.entity).filter((e): e is Entity & { is_active: boolean } => !!e && e.is_active);
}
/** Published stories tagged with any company profile (so a tagged story shows in Big Tech). */
export async function getCompanyTaggedStories(limit = 30) {
  const db = createPublicClient();
  if (!db) return [] as ArticleSummary[];
  const { data: comps } = await db.from("entities").select("id").eq("kind", "company").eq("is_active", true).limit(500);
  const ids = (comps ?? []).map((c) => c.id as string);
  if (ids.length === 0) return [] as ArticleSummary[];
  const { data: tags } = await db.from("article_entities").select("article_id").in("entity_id", ids).limit(500);
  const aids = [...new Set((tags ?? []).map((t) => t.article_id as string))];
  if (aids.length === 0) return [] as ArticleSummary[];
  const { data } = await db.from("articles").select(A).in("id", aids).eq("status", "published").lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(limit);
  return (data ?? []) as unknown as ArticleSummary[];
}
export type Thread = { id: string; slug: string; title: string; summary: string | null };
export async function getThreads() {
  const db = createPublicClient();
  if (!db) return [] as Thread[];
  const { data } = await db.from("story_threads").select("id, slug, title, summary").eq("is_active", true).order("created_at", { ascending: false }).limit(100);
  return (data ?? []) as Thread[];
}
export async function getThread(slug: string) {
  const db = createPublicClient();
  if (!db) return null;
  const { data: thread } = await db.from("story_threads").select("id, slug, title, summary").eq("slug", slug).eq("is_active", true).maybeSingle();
  if (!thread) return null;
  const { data } = await db.from("thread_articles").select(`note, article:articles(${A})`).eq("thread_id", thread.id).limit(100);
  const items = ((data ?? []) as unknown as { note: string | null; article: ArticleSummary | null }[])
    .filter((r) => r.article && r.article.published_at)
    .sort((a, b) => new Date(a.article!.published_at!).getTime() - new Date(b.article!.published_at!).getTime())
    .map((r) => ({ note: r.note, article: r.article! }));
  return { thread: thread as Thread, items };
}
export async function getArticleThreads(articleId: string) {
  const db = createPublicClient();
  if (!db) return [] as Thread[];
  const { data } = await db.from("thread_articles").select("thread:story_threads(id, slug, title, summary, is_active)").eq("article_id", articleId).limit(5);
  return ((data ?? []) as unknown as { thread: (Thread & { is_active: boolean }) | null }[]).map((r) => r.thread).filter((t): t is Thread & { is_active: boolean } => !!t && t.is_active);
}
