import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { MediaEmbed } from "@/components/library/MediaEmbed";
import { SOCIAL_LINKS } from "@/lib/site";
import { TikTokIcon } from "@/components/ui/Icons";

export const metadata: Metadata = { title: "Videos", description: "Watch NovaPov stories that come with video." };
export const revalidate = 60;

type Row = { slug: string; title: string; kind: string; cover_image_url: string | null; cover_image_alt: string | null; published_at: string };

export default async function VideosPage() {
  const db = createPublicClient();
  const { data } = db
    ? await db.from("articles").select("slug, title, kind, cover_image_url, cover_image_alt, published_at").eq("status", "published").not("video_url", "is", null).lte("published_at", new Date().toISOString()).order("published_at", { ascending: false }).limit(48)
    : { data: null };
  const rows = (data ?? []) as Row[];
  const { data: lib } = db ? await db.from("library_items").select("id, title, description, media_url").eq("kind", "video").eq("is_published", true).order("created_at", { ascending: false }).limit(48) : { data: null };
  const library = (lib ?? []) as { id: string; title: string; description: string | null; media_url: string }[];
  const tiktok = SOCIAL_LINKS.find((s) => s.label === "TikTok")?.href;
  return (
    <section className="container-np py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Videos</h1>
      <p className="mt-3 text-fg-2">Watch NovaPov videos and stories that come with video.</p>
      {tiktok ? (
        <a href={tiktok} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-medium text-fg hover:border-fg-2/50">
          <TikTokIcon className="mr-2 h-4 w-4" />Watch more on our TikTok
        </a>
      ) : null}
      {library.length > 0 ? (
        <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {library.map((l) => (
            <li key={l.id}>
              <MediaEmbed url={l.media_url} kind="video" title={l.title} />
              <p className="mt-3 text-base font-semibold text-fg">{l.title}</p>
              {l.description ? <p className="mt-1 text-sm text-fg-2">{l.description}</p> : null}
            </li>
          ))}
        </ul>
      ) : null}
      {rows.length === 0 && library.length === 0 ? (
        <p className="mt-10 text-fg-2">No videos yet. Check back soon.</p>
      ) : rows.length === 0 ? null : (
        <>
        <h2 className="mt-12 text-xl font-semibold text-fg">Stories with video</h2>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <li key={r.slug}>
              <Link href={`${r.kind === "article" ? "/articles" : "/news"}/${r.slug}`} className="group block">
                <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-card">
                  {r.cover_image_url ? <Image src={r.cover_image_url} alt={r.cover_image_alt ?? ""} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" /> : null}
                  <span aria-hidden className="absolute inset-0 flex items-center justify-center"><span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-black/60 text-xl text-white">▶</span></span>
                </div>
                <p className="mt-3 text-base font-semibold text-fg group-hover:underline">{r.title}</p>
              </Link>
            </li>
          ))}
        </ul>
        </>
      )}
    </section>
  );
}
