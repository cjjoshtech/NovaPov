import type { Metadata } from "next";
import { saveBriefStory } from "@/lib/brief/actions";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Daily Brief" };
export const dynamic = "force-dynamic";

type Row = { id: string; title: string; kind: string; brief_pinned: boolean; why_it_matters: string | null };

export default async function BriefAdmin() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase
    .from("articles")
    .select("id, title, kind, brief_pinned, why_it_matters")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(40);
  const rows = (data ?? []) as Row[];
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Daily Brief and In 60 Seconds</h1>
      <p className="mt-3 text-fg-2">
        Tick &ldquo;Pin&rdquo; to keep a story in the Daily Brief (up to 5 show; the newest news fills any gaps). A story appears in &ldquo;In 60 seconds&rdquo; once it has a &ldquo;Why it matters&rdquo; line. Write it only from facts already in the story.
      </p>
      <ul className="mt-8 space-y-4">
        {rows.map((r) => (
          <li key={r.id} className="rounded-2xl border border-line bg-card p-4">
            <p className="text-sm text-fg-2">{r.kind === "article" ? "Article" : "News"}</p>
            <p className="mt-1 font-medium text-fg">{r.title}</p>
            <form action={saveBriefStory} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={r.id} />
              <label className="flex items-center gap-3 text-sm text-fg">
                <input type="checkbox" name="pinned" defaultChecked={r.brief_pinned} className="h-5 w-5" /> Pin to the Daily Brief
              </label>
              <label className="block text-sm font-medium text-fg">Why it matters (max 400 characters)
                <textarea name="why_it_matters" rows={2} maxLength={400} defaultValue={r.why_it_matters ?? ""} className="mt-1 w-full rounded-2xl border border-line bg-bg px-4 py-3 text-base text-fg" />
              </label>
              <button type="submit" className="min-h-10 rounded-full border border-line px-5 text-sm text-fg">Save</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
