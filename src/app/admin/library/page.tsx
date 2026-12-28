import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { StoryMediaField } from "@/components/admin/StoryMediaField";
import { addLibraryItem, toggleLibraryItem, deleteLibraryItem } from "@/lib/library/actions";

export const metadata: Metadata = { title: "Video and podcast library" };
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function LibraryAdmin({ searchParams }: Props) {
  const { profile } = await requireStaff();
  const q = await searchParams;
  const db = await createClient();
  const { data } = await db.from("library_items").select("id, kind, title, media_url, is_published, created_at").order("created_at", { ascending: false }).limit(100);
  const isAdmin = profile.role === "owner" || profile.role === "super_admin";
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Video and podcast library</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Add videos for the Videos page and episodes for the Podcasts page. Paste a link (YouTube, TikTok, or a direct video or audio file) or upload a file. You don&apos;t need a story for these.</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <section className={`mt-8 ${cardCls}`}>
        <h2 className="text-xl font-semibold text-fg">Add to the library</h2>
        <form action={addLibraryItem} className="mt-3 grid gap-3">
          <label className="grid gap-1 text-sm text-fg">Type
            <select name="kind" className={inputCls}><option value="video">Video</option><option value="podcast">Podcast episode</option></select>
          </label>
          <label className="grid gap-1 text-sm text-fg">Title<input name="title" required maxLength={200} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Short description (optional)<textarea name="description" rows={2} maxLength={600} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Paste a link
            <input name="mediaLink" inputMode="url" placeholder="https://www.youtube.com/watch?v=…  or  https://www.tiktok.com/@novapovmedia/video/…" className={inputCls} />
          </label>
          <p className="text-sm text-fg-2">Or upload a file instead (video for a video, audio for a podcast):</p>
          <StoryMediaField initialVideo="" initialAudio="" />
          <button type="submit" className={`${primaryBtn} justify-self-start`}>Add to library</button>
        </form>
      </section>
      <section className="mt-8">
        <h2 className="text-xl font-semibold text-fg">In the library</h2>
        {(data ?? []).length === 0 ? <p className="mt-3 text-fg-2">Nothing yet.</p> : (
          <ul className="mt-3 grid gap-3">
            {(data ?? []).map((i) => (
              <li key={i.id} className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
                <div className="min-w-0">
                  <p className="truncate font-medium text-fg">{i.title}</p>
                  <p className="text-xs text-fg-2">{i.kind === "podcast" ? "Podcast" : "Video"} · {i.is_published ? "Shown" : "Hidden"}</p>
                </div>
                <div className="flex gap-2">
                  <form action={toggleLibraryItem}><input type="hidden" name="id" value={i.id} /><input type="hidden" name="show" value={i.is_published ? "0" : "1"} /><button className={btnCls}>{i.is_published ? "Hide" : "Show"}</button></form>
                  {isAdmin ? <form action={deleteLibraryItem}><input type="hidden" name="id" value={i.id} /><button className={btnCls}>Delete</button></form> : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
