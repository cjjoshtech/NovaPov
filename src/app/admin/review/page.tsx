import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { ADMIN_ROLES, requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { formatDate } from "@/lib/news/format";
import { LIFECYCLE_LABELS, type LifecycleState } from "@/lib/news/types";
import { approveArticle, rejectArticle, sendBackArticle, unpublishStory } from "@/lib/admin/actions";
import { PublishControls } from "@/components/admin/PublishControls";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = { title: "Review queue" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

type Row = {
  id: string; title: string; kind: string; status: string; lifecycle_state: LifecycleState; current_revision: number; latest_revision: number; live_revision: number | null;
  updated_at: string; author_name: string | null; author_role: string | null; scheduled_for: string | null; review_note: string | null; legacy_published: boolean;
};

const NOTICES: Record<string, string> = {
  approved: "Revision approved. It is not live yet: publish or schedule it below.",
  published: "Published.", scheduled: "Scheduled. The scheduler will re-check the approval at the chosen time.",
  rejected: "Rejected.", "revision-requested": "Sent back for revision.", unpublished: "Unpublished.",
};

export default async function ReviewQueue({ searchParams }: Props) {
  const { profile } = await requireStaff();
  const isAdmin = ADMIN_ROLES.includes(profile.role);
  const q = await searchParams;
  const supabase = await createClient();
  const me = (await supabase.auth.getUser()).data.user?.id ?? "";
  const { data } = await supabase
    .from("articles")
    .select("id, title, kind, status, lifecycle_state, current_revision, latest_revision, live_revision, updated_at, author_name, author_role, scheduled_for, review_note, legacy_published, author_id")
    .or("lifecycle_state.in.(pending_admin_review,approved,scheduled_by_admin,revision_requested),has_pending_revision.eq.true")
    .order("updated_at", { ascending: true })
    .limit(100);
  // Your own stories never wait for your own review (the owner publishes directly; a super admin's stories go to the owner).
  const rows = ((data ?? []) as (Row & { author_id: string | null })[]);
  const ids = rows.map((r) => r.id);
  const { data: approvals } = ids.length
    ? await supabase.from("article_approvals").select("article_id, revision_no, approved_at").in("article_id", ids).is("invalidated_at", null)
    : { data: [] as { article_id: string; revision_no: number; approved_at: string }[] };
  const approved = new Set((approvals ?? []).map((a) => `${a.article_id}:${a.revision_no}`));

  const { data: pendingAi } = await supabase.from("ai_outputs").select("id, created_at, content").eq("handoff_status", "pending_human").order("created_at", { ascending: true }).limit(20);
  const { data: briefsWaiting } = await supabase.from("daily_briefs").select("id, brief_date, title").eq("status", "in_review").order("brief_date", { ascending: false }).limit(20);
  const notice = NOTICES[firstParam(q.notice) ?? ""];
  const error = firstParam(q.error);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Review queue</h1>
      <p className="mt-3 max-w-2xl text-fg-2">AI prepares. Humans review. Authorised humans publish. Approving a revision and publishing it are two separate steps, and editing a story after approval cancels the approval.</p>
      {notice ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">{notice}</p> : null}
      {error ? <p role="alert" className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-fg">{error}</p> : null}
      {(pendingAi ?? []).length > 0 ? (
        <section className="mt-6 rounded-2xl border border-line bg-card p-4" aria-labelledby="ai-wait">
          <h2 id="ai-wait" className="text-lg font-semibold text-fg">AI output waiting for a person ({pendingAi?.length})</h2>
          <p className="mt-1 text-sm text-fg-2">These are notes from the AI helper. Accepting one creates a draft story for you to edit. Nothing here is a story yet.</p>
          <ul className="mt-3 list-disc pl-5 text-sm text-fg-2">
            {(pendingAi ?? []).map((o) => <li key={o.id}>{String((o.content as { topic?: string } | null)?.topic ?? "AI output")} · {formatDate(o.created_at)}</li>)}
          </ul>
          <p className="mt-3 text-sm"><Link className="text-accent-bright underline underline-offset-4" href="/admin/ai">Open AI helper to accept or discard</Link></p>
        </section>
      ) : null}
      {(briefsWaiting ?? []).length > 0 ? (
        <section className="mt-6 rounded-2xl border border-line bg-card p-4" aria-labelledby="brief-wait">
          <h2 id="brief-wait" className="text-lg font-semibold text-fg">Briefs waiting to be published ({briefsWaiting?.length})</h2>
          <p className="mt-1 text-sm text-fg-2">Open a brief and tap “Approve and publish” to put it on Your NovaPov Brief.</p>
          <ul className="mt-3 grid gap-2">
            {(briefsWaiting ?? []).map((b) => <li key={b.id}><Link className="text-accent-bright underline underline-offset-4" href={`/admin/briefs/${b.id}`}>{b.brief_date} · {b.title}</Link></li>)}
          </ul>
        </section>
      ) : null}
      {rows.length === 0 ? <p className="mt-8 text-fg-2">Nothing is waiting for review.</p> : (
        <ul className="mt-8 grid gap-4">
          {rows.map((r) => {
            const live = r.status === "published";
            const hasApproval = approved.has(`${r.id}:${r.latest_revision}`);
            const mine = r.author_id === me;
            const needsDecision = !mine && (r.lifecycle_state === "pending_admin_review" || (live && !hasApproval));
            return (
              <li key={r.id} className="rounded-2xl border border-line bg-card p-4 md:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/admin/articles/${r.id}`} className="text-lg font-semibold text-fg hover:underline">{r.title}</Link>
                    <p className="mt-1 text-sm text-fg-2">
                      {r.author_name ? `${r.author_name}${r.author_role ? ` · ${r.author_role}` : ""} · ` : ""}Updated {formatDate(r.updated_at)} · {r.kind === "article" ? "Article" : r.kind === "explainer" ? "Explainer" : "News"}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Badge tone={live ? "success" : "accent"}>{live ? "Live · new revision pending" : LIFECYCLE_LABELS[r.lifecycle_state]}</Badge>
                    <Badge tone="neutral">Revision {r.latest_revision}</Badge>
                    {hasApproval ? <Badge tone="success">Approved</Badge> : <Badge tone="neutral">Not approved</Badge>}
                  </div>
                </div>
                {r.review_note ? <p className="mt-3 text-sm text-fg-2"><strong>Note:</strong> {r.review_note}</p> : null}
                {r.scheduled_for ? <p className="mt-2 text-sm text-fg-2">Scheduled for {formatDate(r.scheduled_for)}</p> : null}
                <p className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm"><Link className="font-medium text-accent-bright underline underline-offset-4" href={`/preview/${r.id}`} target="_blank">Preview on the site</Link><Link className="text-accent-bright underline underline-offset-4" href={`/admin/articles/${r.id}/revisions`}>Revision history &amp; audit trail</Link></p>
                {mine ? (
                  <p className="mt-4 rounded-xl border border-line bg-bg px-4 py-3 text-sm text-fg-2">
                    This is your own story. {profile.role === "owner" ? "You can publish it yourself: " : "It waits for the owner to approve it. "}
                    {profile.role === "owner" ? <Link className="font-medium text-accent-bright underline underline-offset-4" href={`/admin/articles/${r.id}`}>open it and tap Publish now or Schedule</Link> : null}
                  </p>
                ) : null}
                {isAdmin && !mine ? (
                  <div className="mt-4 grid gap-4 border-t border-line pt-4">
                    {needsDecision ? (
                      <div className="grid gap-3 md:grid-cols-2">
                        <form action={approveArticle} className="flex items-end">
                          <input type="hidden" name="id" value={r.id} />
                          <button className="min-h-11 rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2">Approve revision {r.latest_revision}</button>
                        </form>
                        <form action={sendBackArticle} className="grid gap-2">
                          <input type="hidden" name="id" value={r.id} />
                          <label htmlFor={`n-${r.id}`} className="text-sm font-medium text-fg">Note to the writer</label>
                          <textarea id={`n-${r.id}`} name="note" rows={2} maxLength={1000} className="w-full rounded-2xl border border-line bg-bg px-4 py-2 text-base text-fg" />
                          <div className="flex flex-wrap gap-2">
                            <button className="min-h-11 rounded-full border border-line px-5 text-sm font-medium text-fg">Request revision</button>
                            <button formAction={rejectArticle} className="min-h-11 rounded-full border border-red-400/40 px-5 text-sm font-medium text-red-300">Reject</button>
                          </div>
                        </form>
                      </div>
                    ) : null}
                    {hasApproval && r.lifecycle_state !== "scheduled_by_admin" ? <PublishControls id={r.id} /> : null}
                    {live ? (
                      <form action={unpublishStory} className="flex flex-wrap items-end gap-2">
                        <input type="hidden" name="id" value={r.id} />
                        <label className="grid gap-1 text-sm text-fg">Reason to unpublish<input name="reason" minLength={3} maxLength={1000} className="rounded-2xl border border-line bg-bg px-4 py-2 text-base" /></label>
                        <button className="min-h-11 rounded-full border border-line px-5 text-sm text-fg">Unpublish</button>
                      </form>
                    ) : null}
                  </div>
                ) : !mine ? <p className="mt-4 text-sm text-fg-2">Only the owner or a super admin can approve and publish.</p> : null}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
