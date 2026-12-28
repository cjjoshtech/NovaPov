import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/news/format";

export const metadata: Metadata = { title: "Activity log" };

const LABELS: Record<string, string> = {
  published: "Published", scheduled: "Scheduled", review_approve: "Approved", review_reject: "Rejected", review_request_revision: "Sent back for revision",
  revision_created: "Edited", unpublished: "Unpublished", state_pending_admin_review: "Submitted for review", state_draft_ready: "Saved as draft",
};

type Row = { id: number; at: string; actor: string | null; actor_role: string | null; action: string; article_id: string | null; revision_no: number | null };

export default async function ActivityLog() {
  await requireAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("editorial_audit_log").select("id, at, actor, actor_role, action, article_id, revision_no").order("at", { ascending: false }).limit(150);
  const rows = (data ?? []) as Row[];
  const artIds = [...new Set(rows.map((r) => r.article_id).filter((x): x is string => Boolean(x)))];
  const userIds = [...new Set(rows.map((r) => r.actor).filter((x): x is string => Boolean(x)))];
  const [{ data: arts }, { data: people }] = await Promise.all([
    artIds.length ? supabase.from("articles").select("id, title").in("id", artIds) : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    userIds.length ? supabase.from("profiles").select("id, display_name").in("id", userIds) : Promise.resolve({ data: [] as { id: string; display_name: string | null }[] }),
  ]);
  const title = new Map((arts ?? []).map((a) => [a.id as string, a.title as string]));
  const name = new Map((people ?? []).map((p) => [p.id as string, (p.display_name as string | null) ?? "Someone"]));
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Activity log</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Who edited, reviewed, published or scheduled what, and when. The last 150 actions.</p>
      {rows.length === 0 ? <p className="mt-8 text-fg-2">Nothing yet.</p> : (
        <ul className="mt-8 grid gap-2">
          {rows.map((r) => (
            <li key={r.id} className="rounded-2xl border border-line bg-card p-4">
              <p className="text-sm text-fg">
                <strong>{r.actor ? name.get(r.actor) ?? "Someone" : "System"}</strong>
                {r.actor_role ? <span className="text-fg-2"> ({r.actor_role.replace("_", " ")})</span> : null} · {LABELS[r.action] ?? r.action.replace(/_/g, " ")}
              </p>
              {r.article_id ? <p className="mt-1 text-sm"><Link className="text-accent-bright underline underline-offset-4" href={`/admin/articles/${r.article_id}`}>{title.get(r.article_id) ?? "Story"}</Link>{r.revision_no ? <span className="text-fg-2"> · revision {r.revision_no}</span> : null}</p> : null}
              <p className="mt-1 text-xs text-fg-2">{formatDate(r.at)}</p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
