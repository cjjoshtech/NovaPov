import type { Metadata } from "next";
import { MediaEmbed } from "@/components/library/MediaEmbed";
import { createPublicClient } from "@/lib/supabase/public";

export const metadata: Metadata = { title: "Podcasts", description: "Listen to NovaPov podcast episodes." };
export const revalidate = 60;

export default async function PodcastsPage() {
  const db = createPublicClient();
  const { data } = db ? await db.from("library_items").select("id, title, description, media_url").eq("kind", "podcast").eq("is_published", true).order("created_at", { ascending: false }).limit(48) : { data: null };
  const rows = (data ?? []) as { id: string; title: string; description: string | null; media_url: string }[];
  return (
    <section className="container-np max-w-3xl py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Podcasts</h1>
      <p className="mt-3 text-fg-2">Listen to NovaPov episodes.</p>
      {rows.length === 0 ? (
        <p className="mt-10 text-fg-2">No episodes yet. Check back soon.</p>
      ) : (
        <ul className="mt-10 grid gap-6">
          {rows.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-card p-5">
              <h2 className="text-base font-semibold text-fg">{r.title}</h2>
              {r.description ? <p className="mt-1 text-sm text-fg-2">{r.description}</p> : null}
              <div className="mt-4"><MediaEmbed url={r.media_url} kind="podcast" title={r.title} /></div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
