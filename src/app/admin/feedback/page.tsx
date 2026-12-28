import type { Metadata } from "next";
import { deleteReport, updateReport } from "@/lib/report/actions";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/news/format";

export const metadata: Metadata = { title: "Feedback" };
export const dynamic = "force-dynamic";

type Row = { id: string; topic: string; message: string; email: string; page_path: string; images: string[]; status: string; admin_notes: string; created_at: string };

const TOPICS: Record<string, string> = {
  story_error: "Mistake in a story",
  site_problem: "Site problem",
  suggestion: "Suggestion",
  other: "Other",
};
const STATUSES = ["New", "Looking into it", "Fixed", "Closed"];

export default async function FeedbackAdmin() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("problem_reports").select("*").order("created_at", { ascending: false }).limit(200);
  const rows = (data ?? []) as Row[];
  const withUrls = await Promise.all(
    rows.map(async (r) => {
      const paths = Array.isArray(r.images) ? r.images.filter((p) => typeof p === "string") : [];
      const urls = paths.length
        ? ((await supabase.storage.from("problem-reports").createSignedUrls(paths, 600)).data ?? []).map((s) => s.signedUrl).filter((u): u is string => !!u)
        : [];
      return { r, urls };
    }),
  );
  const open = rows.filter((r) => r.status === "New").length;
  const sel = "min-h-10 rounded-full border border-line bg-bg px-4 text-sm text-fg";

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Feedback</h1>
      <p className="mt-3 text-fg-2">Reports from the Report a problem page. {open} new. Screenshots are private and the links expire after 10 minutes.</p>
      {rows.length === 0 ? <p className="mt-8 text-fg-2">No reports yet.</p> : (
        <ul className="mt-8 space-y-4">
          {withUrls.map(({ r, urls }) => (
            <li key={r.id} className={`rounded-2xl border p-4 md:p-5 ${r.status === "New" ? "border-accent/50 bg-card" : "border-line bg-card"}`}>
              <p className="text-sm text-fg-2">
                <span className="font-medium text-fg">{TOPICS[r.topic] ?? r.topic}</span> · {timeAgo(r.created_at)}
                <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs text-fg">{r.status}</span>
              </p>
              {r.page_path ? <p className="mt-2 break-all text-sm text-fg-2">Page: <a href={r.page_path} className="text-accent-bright underline underline-offset-4">{r.page_path}</a></p> : null}
              <p className="mt-2 whitespace-pre-line break-words leading-7 text-fg-2">{r.message}</p>
              {r.email ? <p className="mt-2 text-sm text-fg-2">Reply to: <a href={`mailto:${r.email}`} className="break-all text-accent-bright underline underline-offset-4">{r.email}</a></p> : null}
              {urls.length > 0 ? (
                <ul className="mt-3 flex flex-wrap gap-3">
                  {urls.map((u) => (
                    <li key={u}>
                      <a href={u} target="_blank" rel="noopener noreferrer">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={u} alt="Screenshot from the reader" className="h-28 w-auto rounded-lg border border-line" />
                      </a>
                    </li>
                  ))}
                </ul>
              ) : null}
              <form action={updateReport} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={r.id} />
                <select name="status" defaultValue={r.status} className={sel}>
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <textarea name="admin_notes" rows={3} maxLength={5000} defaultValue={r.admin_notes} placeholder="Private notes" className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg" />
                <button type="submit" className="min-h-10 rounded-full border border-line px-5 text-sm text-fg">Save</button>
              </form>
              <form action={deleteReport} className="mt-2">
                <input type="hidden" name="id" value={r.id} />
                <button type="submit" className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm text-red-300">Delete report and screenshots</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
