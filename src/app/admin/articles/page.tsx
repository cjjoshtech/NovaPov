import type { Metadata } from "next";
import Link from "next/link";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/news/format";
import { firstParam } from "@/lib/auth/redirect";
import type { ArticleStatus } from "@/lib/news/types";

export const metadata: Metadata = { title: "Stories" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ArticlesAdmin({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const q = (firstParam(params.q) ?? "").replace(/[^\p{L}\p{N}@._+\- ]/gu, "").trim().slice(0, 80);
  const STATUSES = ["draft", "in_review", "scheduled", "published", "archived"];
  const statusParam = firstParam(params.status) ?? "";
  const status = STATUSES.includes(statusParam) ? statusParam : "";
  let query = supabase
    .from("articles")
    .select("id, title, status, updated_at, created_at, author_name, author_role, is_breaking, kind, created_by, updated_by, category:categories!articles_category_id_fkey(name)")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (q) query = query.or(`title.ilike.%${q}%,author_name.ilike.%${q}%`);
  if (status) query = query.eq("status", status);
  const { data } = await query;
  const rows = (data ?? []) as unknown as {
    id: string; title: string; status: ArticleStatus; updated_at: string; created_at: string;
    author_name: string | null; author_role: string | null; is_breaking: boolean; kind: string;
    category: { name: string } | null;
  }[];

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Stories</h1>
        <div className="flex gap-2">
          <Link href="/admin/articles/new" className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-medium text-white hover:bg-accent-2">New story</Link>
          <Link href="/admin/articles/new?kind=article" className="inline-flex min-h-11 items-center rounded-full border border-line px-5 font-medium text-fg hover:border-fg-2/50">New article</Link>
        </div>
      </div>
      {firstParam(params.notice) === "deleted" ? (
        <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Story deleted.</p>
      ) : null}
      <form method="get" className="mt-6 flex gap-2">
        {status ? <input type="hidden" name="status" value={status} /> : null}
        <label className="sr-only" htmlFor="story-q">Search stories</label>
        <input id="story-q" name="q" type="search" defaultValue={q} placeholder="Search stories by title or author" className="min-h-11 flex-1 rounded-full border border-line bg-bg px-5 text-base text-fg" />
        <button type="submit" className="min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2">Search</button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {[["", "All"], ["draft", "Drafts"], ["in_review", "In review"], ["scheduled", "Scheduled"], ["published", "Published"], ["archived", "Archived"]].map(([value, label]) => (
          <Link key={value || "all"} href={`/admin/articles?${new URLSearchParams({ ...(q ? { q } : {}), ...(value ? { status: value } : {}) }).toString()}`} className={`inline-flex min-h-9 items-center rounded-full border px-4 text-sm transition-colors ${status === value ? "border-transparent bg-gradient-to-r from-cyan-400 to-indigo-500 text-white" : "border-line text-fg-2 hover:border-cyan-400 hover:text-fg"}`}>{label}</Link>
        ))}
      </div>
      <p className="mt-3 text-sm text-fg-2">{rows.length} {rows.length === 1 ? "story" : "stories"}{q ? ` matching “${q}”` : ""}</p>
      {rows.length === 0 ? (
        <p className="mt-8 text-fg-2">{q || status ? "No stories match. Try a different word or filter." : "No stories yet. Write the first one."}</p>
      ) : (
        <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-card">
          {rows.map((row) => (
            <li key={row.id}>
              <Link href={`/admin/articles/${row.id}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 hover:bg-elevated/40 md:px-5">
                <span className="min-w-0 flex-1 basis-64">
                  <span className="flex flex-wrap items-center gap-2 font-medium text-fg">
                    {row.title}
                    {row.kind === "explainer" ? <span className="rounded-full border border-line px-2 py-0.5 text-[0.6875rem] font-semibold uppercase text-fg-2">Explainer</span> : row.kind === "article" ? <span className="rounded-full border border-line px-2 py-0.5 text-[0.6875rem] font-semibold uppercase text-fg-2">Article</span> : null}
                    {row.is_breaking ? <span className="rounded-full bg-red-600 px-2 py-0.5 text-[0.6875rem] font-semibold uppercase text-white">Breaking</span> : null}
                  </span>
                  <span className="mt-1 block text-sm text-fg-2">
                    {row.author_name ? `By ${row.author_name}${row.author_role ? ` (${row.author_role})` : ""} · ` : ""}
                    {row.category?.name ?? "No category"} · Updated {formatDate(row.updated_at)}
                  </span>
                </span>
                <StatusBadge status={row.status} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
