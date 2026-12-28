import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Likes and ratings" };
export const dynamic = "force-dynamic";

type Vote = { article_id: string; liked: boolean; stars: number | null };

export default async function ReactionsAdmin() {
  await requireAdmin();
  const supabase = await createClient();
  const { data: votes } = await supabase.from("story_reactions").select("article_id, liked, stars").limit(10000);
  const byStory = new Map<string, { likes: number; stars: number[] }>();
  for (const v of (votes ?? []) as Vote[]) {
    const e = byStory.get(v.article_id) ?? { likes: 0, stars: [] };
    if (v.liked) e.likes += 1;
    if (v.stars) e.stars.push(v.stars);
    byStory.set(v.article_id, e);
  }
  const ids = [...byStory.keys()];
  const { data: arts } = ids.length ? await supabase.from("articles").select("id, slug, title, kind").in("id", ids) : { data: [] };
  const rows = ((arts ?? []) as { id: string; slug: string; title: string; kind: string }[])
    .map((a) => {
      const e = byStory.get(a.id)!;
      const avg = e.stars.length ? e.stars.reduce((x, y) => x + y, 0) / e.stars.length : null;
      return { ...a, likes: e.likes, ratings: e.stars.length, avg };
    })
    .sort((a, b) => b.likes + b.ratings - (a.likes + a.ratings));

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Likes and ratings</h1>
      <p className="mt-3 text-fg-2">Votes from logged-in readers, one per story. The public sees the star average only once a story has at least 5 ratings.</p>
      {rows.length === 0 ? <p className="mt-8 text-fg-2">No votes yet.</p> : (
        <ul className="mt-8 divide-y divide-line rounded-2xl border border-line bg-card">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <Link href={`/${r.kind === "article" ? "articles" : "news"}/${r.slug}`} className="min-w-0 flex-1 font-medium text-fg underline-offset-4 hover:underline">{r.title}</Link>
              <p className="text-sm text-fg-2">♥ {r.likes} · ★ {r.avg === null ? "none" : `${r.avg.toFixed(1)} (${r.ratings})`}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
