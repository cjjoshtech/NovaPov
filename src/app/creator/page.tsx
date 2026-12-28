import Link from "next/link";
import { requireCreator } from "@/lib/creators/guard";
import { createClient } from "@/lib/supabase/server";
import { deleteStory } from "@/lib/creators/panel-actions";
import { timeAgo } from "@/lib/news/format";
import { firstParam } from "@/lib/auth/redirect";

type Row = { id: string; title: string; slug: string; status: string; lifecycle_state: string; review_note: string | null; updated_at: string };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

function label(r: Row) {
  if (r.status === "published") return { t: "Published", c: "bg-emerald-500/15 text-emerald-400" };
  if (r.status === "scheduled" || r.lifecycle_state === "approved" || r.lifecycle_state === "scheduled_by_admin") return { t: "Approved", c: "bg-cyan-500/15 text-cyan-300" };
  if (r.lifecycle_state === "pending_admin_review") return { t: "In review", c: "bg-amber-500/15 text-amber-300" };
  if (r.lifecycle_state === "rejected") return { t: "Not accepted", c: "bg-rose-500/15 text-rose-400" };
  if (r.lifecycle_state === "revision_requested") return { t: "Changes requested", c: "bg-orange-500/15 text-orange-300" };
  return { t: "Draft", c: "bg-white/10 text-fg-2" };
}
const editable = (r: Row) => r.status !== "published" && !["approved", "scheduled_by_admin"].includes(r.lifecycle_state) && r.status !== "scheduled";
const deletable = (r: Row) => r.status === "draft" && ["draft_ready", "rejected", "revision_requested"].includes(r.lifecycle_state);

export default async function CreatorDashboard({ searchParams }: Props) {
  const { user, creator } = await requireCreator();
  const q = await searchParams;
  const supabase = await createClient();
  const [{ data }, { data: me }, { data: stats }] = await Promise.all([
    supabase.from("articles").select("id, title, slug, status, lifecycle_state, review_note, updated_at").eq("created_by", user.id).order("updated_at", { ascending: false }).limit(50),
    supabase.rpc("get_creator", { p_handle: creator.handle }),
    supabase.rpc("creator_story_stats"),
  ]);
  const st = ((stats ?? []) as { likes: number; comments: number }[])[0];
  const rows = (data ?? []) as Row[];
  const info = ((me ?? []) as { articles: number; followers: number }[])[0];
  const count = (f: (r: Row) => boolean) => rows.filter(f).length;
  const tiles = [
    { k: "Drafts", v: count((r) => label(r).t === "Draft" || label(r).t === "Changes requested") },
    { k: "In review", v: count((r) => label(r).t === "In review") },
    { k: "Published", v: info?.articles ?? count((r) => r.status === "published") },
    { k: "Followers", v: info?.followers ?? 0 },
    { k: "Likes", v: Number(st?.likes ?? 0) },
    { k: "Comments", v: Number(st?.comments ?? 0) },
  ];

  return (
    <div>
      {firstParam(q.sent) ? <p role="status" className="mb-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-fg">Sent. The team will review your story. You will see the result here.</p> : null}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map((t) => (
          <div key={t.k} className="np-tile relative overflow-hidden rounded-2xl border border-line bg-card p-4">
            <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-cyan-400 to-indigo-500" />
            <p className="text-xs uppercase tracking-wider text-fg-2">{t.k}</p>
            <p className="np-num mt-1 text-4xl font-semibold tabular-nums">{t.v}</p>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-fg">Your stories</h2>
        <Link href="/creator/new" className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-5 text-sm font-semibold text-white">New story</Link>
      </div>
      {rows.length === 0 ? <p className="mt-4 text-fg-2">You have not written anything yet. Start with a new story.</p> : (
        <ul className="mt-4 space-y-3">
          {rows.map((r) => {
            const l = label(r);
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-card p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${l.c}`}>{l.t}</span>
                  <span className="text-xs text-fg-2">{timeAgo(r.updated_at)}</span>
                </div>
                <p className="mt-2 font-semibold text-fg">{r.title}</p>
                {r.review_note && ["rejected", "revision_requested"].includes(r.lifecycle_state) ? <p className="mt-2 rounded-xl bg-white/5 p-3 text-sm text-fg-2"><span className="font-medium text-fg">Note from the team:</span> {r.review_note}</p> : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  {editable(r) ? <Link href={`/creator/${r.id}`} className="rounded-full border border-line px-4 py-2 text-sm text-fg hover:border-cyan-400">Edit</Link> : null}
                  {r.status === "published" ? <Link href={`/news/${r.slug}`} className="rounded-full border border-line px-4 py-2 text-sm text-fg hover:border-cyan-400">View</Link> : null}
                  {deletable(r) ? (
                    <form action={deleteStory}>
                      <input type="hidden" name="id" value={r.id} />
                      <button type="submit" className="rounded-full border border-red-400/40 px-4 py-2 text-sm text-red-300">Delete draft</button>
                    </form>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
