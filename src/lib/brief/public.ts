import { createPublicClient } from "@/lib/supabase/public";
import { storyPath } from "@/lib/news/paths";

export type PublicBrief = { id: string; brief_date: string; title: string; intro: string | null; items: { position: number; note: string | null; title: string; summary: string | null; href: string }[] };

export async function getBriefDates(limit = 60) {
  const db = createPublicClient(); if (!db) return [];
  const { data } = await db.from("daily_briefs").select("brief_date,title").order("brief_date", { ascending: false }).limit(limit);
  return (data ?? []) as { brief_date: string; title: string }[];
}
export async function getBrief(date?: string): Promise<PublicBrief | null> {
  const db = createPublicClient(); if (!db) return null;
  let q = db.from("daily_briefs").select("id,brief_date,title,intro").order("brief_date", { ascending: false }).limit(1);
  if (date) q = q.eq("brief_date", date);
  const { data: b } = await q.maybeSingle(); if (!b) return null;
  const { data: items } = await db.from("daily_brief_items").select("position,note,article:articles(title,summary,slug,kind,status,published_at)").eq("brief_id", b.id).order("position");
  return { ...(b as Omit<PublicBrief, "items">), items: (items ?? []).flatMap((i) => { const a = i.article as unknown as { title: string; summary: string | null; slug: string; kind: string; status: string } | null; return a && a.status === "published" ? [{ position: i.position, note: i.note, title: a.title, summary: a.summary, href: storyPath(a.kind, a.slug) }] : []; }) };
}
