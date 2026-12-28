import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ARTICLE_STATUS_LABELS, type ArticleStatus } from "@/lib/news/types";
import { formatDate } from "@/lib/news/format";
import { firstParam } from "@/lib/auth/redirect";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Card = {
  id: string;
  title: string;
  status: ArticleStatus;
  updated_at: string;
  author_name: string | null;
  categories: { name: string } | { name: string }[] | null;
};

const COLUMNS: { key: string; label: string; statuses: ArticleStatus[]; stage: number; glow: string }[] = [
  { key: "draft", label: "Drafts", statuses: ["draft"], stage: 1, glow: "from-rose-500/15" },
  { key: "review", label: "In review", statuses: ["in_review"], stage: 2, glow: "from-amber-500/15" },
  { key: "ready", label: "Approved and scheduled", statuses: ["scheduled", "published"], stage: 3, glow: "from-cyan-500/15" },
];
const STAGES = ["Writer", "Editor", "Live"];

function catName(c: Card["categories"]) {
  if (!c) return "Story";
  return Array.isArray(c) ? (c[0]?.name ?? "Story") : c.name;
}

export default async function AdminHome({ searchParams }: Props) {
  const params = await searchParams;
  const supabase = await createClient();
  const statuses = Object.keys(ARTICLE_STATUS_LABELS) as ArticleStatus[];
  const counts = await Promise.all(
    statuses.map(async (status) => {
      const { count } = await supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", status);
      return [status, count ?? 0] as const;
    }),
  );
  const total = counts.reduce((n, [, c]) => n + c, 0);
  const cols = await Promise.all(
    COLUMNS.map(async (col) => {
      const { data } = await supabase
        .from("articles")
        .select("id, title, status, updated_at, author_name, categories!articles_category_id_fkey(name)")
        .in("status", col.statuses)
        .order("updated_at", { ascending: false })
        .limit(5);
      return { ...col, rows: (data ?? []) as unknown as Card[] };
    }),
  );
  const notice = firstParam(params.notice);
  const hour = new Date().getUTCHours() + 1;
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <>
      <div className="np-hero relative overflow-hidden rounded-3xl border border-line bg-card p-6 md:p-8">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-400/15 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-20 left-10 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="np-chip"><i className="np-dot" />Newsroom control · live</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-[-0.02em] text-fg">{greet}</h1>
            <p className="mt-2 max-w-xl text-fg-2">Write, check and publish. Nothing goes live until a person approves it in the Review queue.</p>
          </div>
          <details className="group relative">
            <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2 [&::-webkit-details-marker]:hidden">
              Newsroom actions <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
            </summary>
            <div className="absolute right-0 z-10 mt-2 flex w-64 flex-col gap-1 rounded-2xl border border-line bg-card p-2 shadow-xl">
              <Link href="/admin/articles/new" className="flex min-h-11 items-center rounded-xl px-4 text-sm font-medium text-fg hover:bg-elevated/40">+ Write a story</Link>
              <Link href="/admin/review" className="flex min-h-11 items-center rounded-xl px-4 text-sm font-medium text-fg hover:bg-elevated/40">Review queue</Link>
            </div>
          </details>
        </div>
      </div>

      {notice === "published" ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Story published.</p> : null}
      {notice === "sent-back" ? <p role="status" className="mt-5 rounded-xl border border-line bg-bg-2 px-4 py-3 text-sm text-fg">Story sent back to draft with a note.</p> : null}

      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        {counts.map(([status, count]) => (
          <div key={status} className="np-tile rounded-2xl border border-line bg-card p-4">
            <dt className="text-xs uppercase tracking-wide text-fg-2">{ARTICLE_STATUS_LABELS[status]}</dt>
            <dd className="np-num mt-1 text-4xl font-semibold tabular-nums">{count}</dd>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line/60">
              <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500" style={{ width: `${total ? Math.max(4, Math.round((count / total) * 100)) : 0}%` }} />
            </div>
          </div>
        ))}
      </dl>

      <section aria-label="Editorial workflow" className="mt-8">
        <h2 className="flex items-center gap-3 text-xl font-semibold text-fg">Editorial workflow <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-cyan-400/40 to-transparent" /></h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {cols.map((col) => (
            <div key={col.key} className={`rounded-3xl border border-line bg-gradient-to-b ${col.glow} to-transparent p-3`}>
              <div className="flex items-center justify-between px-2 py-2">
                <h3 className="font-semibold text-fg">{col.label}</h3>
                <span className="rounded-full bg-line/60 px-2.5 py-0.5 text-xs text-fg-2">{col.rows.length}</span>
              </div>
              <ul className="space-y-3">
                {col.rows.length === 0 ? <li className="px-2 pb-3 text-sm text-fg-2">Nothing here.</li> : null}
                {col.rows.map((row) => (
                  <li key={row.id}>
                    <Link href={`/admin/articles/${row.id}`} className="block rounded-2xl border border-line bg-card p-4 transition-colors hover:border-cyan-400/50">
                      <div className="flex items-center justify-between gap-2 text-xs text-fg-2">
                        <span className="rounded-full bg-line/50 px-2.5 py-0.5">{catName(row.categories)}</span>
                        <span>{formatDate(row.updated_at)}</span>
                      </div>
                      <p className="mt-2 font-medium leading-snug text-fg">{row.title}</p>
                      <p className="mt-1 text-xs text-fg-2">{row.author_name ?? "NovaPov"}</p>
                      <div className="mt-3 grid grid-cols-3 gap-1.5" aria-label={`Stage ${col.stage} of 3`}>
                        {STAGES.map((s, i) => (
                          <div key={s}>
                            <div className={`h-1.5 rounded-full ${i < col.stage ? "bg-cyan-400" : "bg-line/70"}`} />
                            <span className="mt-1 block text-[10px] text-fg-2">{s}</span>
                          </div>
                        ))}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
