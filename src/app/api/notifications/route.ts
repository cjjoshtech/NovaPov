import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

type Item = { title: string; url: string | null; at: string };

/** Bell items: alerts dropped by the admin, plus stories ticked "show on the bell". Only the last 24 hours. */
export async function GET() {
  const db = createPublicClient();
  if (!db) return NextResponse.json({ items: [] });
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const now = new Date().toISOString();

  const [alerts, stories] = await Promise.all([
    db.from("bell_alerts").select("message, link, created_at").gt("created_at", since).order("created_at", { ascending: false }).limit(20),
    db
      .from("articles")
      .select("title, slug, kind, published_at")
      .eq("status", "published")
      .eq("show_in_bell", true)
      .gt("published_at", since)
      .lte("published_at", now)
      .order("published_at", { ascending: false })
      .limit(20),
  ]);

  const items: Item[] = [
    ...(alerts.data ?? []).map((a: { message: string; link: string | null; created_at: string }) => ({ title: a.message, url: a.link, at: a.created_at })),
    ...(stories.data ?? []).map((a: { title: string; slug: string; kind: string; published_at: string }) => ({
      title: a.title,
      url: `${a.kind === "article" ? "/articles" : "/news"}/${a.slug}`,
      at: a.published_at,
    })),
  ]
    .sort((x, y) => new Date(y.at).getTime() - new Date(x.at).getTime())
    .slice(0, 20);

  return NextResponse.json({ items });
}
