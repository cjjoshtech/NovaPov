import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/news/ArticleCard";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { firstParam } from "@/lib/auth/redirect";
import { setBookmarkFolder } from "@/lib/member/actions";
import type { ArticleSummary } from "@/lib/news/types";

export const metadata: Metadata = { title: "Saved stories", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

type Row = { folder: string | null; article: ArticleSummary | null };

export default async function BookmarksPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const user = await requireUser("/account/bookmarks");
  const pick = (firstParam((await searchParams).folder) ?? "").slice(0, 40);
  const supabase = await createClient();
  const { data } = await supabase
    .from("bookmarks")
    .select("folder, created_at, article:articles(id, slug, title, summary, cover_image_url, cover_image_alt, published_at, category:categories!articles_category_id_fkey(slug, name))")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const all = ((data ?? []) as unknown as Row[]).filter((r): r is Row & { article: ArticleSummary } => !!r.article);
  const folders = [...new Set(all.map((r) => r.folder).filter((f): f is string => !!f))].sort();
  const shown = pick ? all.filter((r) => (pick === "_none" ? !r.folder : r.folder === pick)) : all;
  const chip = (active: boolean) => `inline-flex min-h-10 items-center rounded-full border px-4 text-sm ${active ? "border-accent text-fg" : "border-line text-fg-2 hover:text-fg"}`;

  return (
    <section aria-labelledby="saved-title" className="container-np py-12 md:py-16">
      <h1 id="saved-title" className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Saved stories</h1>
      {all.length > 0 ? (
        <ul className="mt-6 flex flex-wrap gap-2">
          <li><Link href="/account/bookmarks" className={chip(!pick)}>All ({all.length})</Link></li>
          {folders.map((f) => <li key={f}><Link href={`/account/bookmarks?folder=${encodeURIComponent(f)}`} className={chip(pick === f)}>{f}</Link></li>)}
          <li><Link href="/account/bookmarks?folder=_none" className={chip(pick === "_none")}>No folder</Link></li>
        </ul>
      ) : null}
      {shown.length === 0 ? (
        <p className="mt-8 text-fg-2">{all.length ? "Nothing in this folder." : "Nothing saved yet. Use “Save for later” on any story."}</p>
      ) : (
        <>
          <datalist id="folder-list">{folders.map((f) => <option key={f} value={f} />)}</datalist>
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((r) => (
              <li key={r.article.id}>
                <div className="relative"><ArticleCard article={r.article} /></div>
                <form action={setBookmarkFolder} className="mt-3 flex gap-2">
                  <input type="hidden" name="articleId" value={r.article.id} />
                  <label className="sr-only" htmlFor={`f-${r.article.id}`}>Folder</label>
                  <input id={`f-${r.article.id}`} name="folder" list="folder-list" defaultValue={r.folder ?? ""} maxLength={40} placeholder="Folder name" className="min-h-10 min-w-0 flex-1 rounded-full border border-line bg-bg px-4 text-sm text-fg" />
                  <button type="submit" className="min-h-10 rounded-full border border-line px-4 text-sm text-fg hover:border-fg-2/50">Move</button>
                </form>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
