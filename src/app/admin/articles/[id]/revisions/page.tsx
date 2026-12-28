import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { formatDate } from "@/lib/news/format";

export const metadata: Metadata = { title: "Revision history" };
type Props = { params: Promise<{ id: string }> };

export default async function Revisions({ params }: Props) {
  const { profile } = await requireStaff();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: art } = await supabase.from("articles").select("id, title, latest_revision, live_revision, lifecycle_state, legacy_published").eq("id", id).maybeSingle();
  if (!art) notFound();
  const [{ data: revs }, { data: approvals }, audit] = await Promise.all([
    supabase.from("article_revisions").select("revision_no, title, created_at, created_by_ai").eq("article_id", id).order("revision_no", { ascending: false }),
    supabase.from("article_approvals").select("revision_no, approved_at, invalidated_at, invalidated_reason").eq("article_id", id),
    profile.role === "owner" || profile.role === "super_admin"
      ? supabase.from("editorial_audit_log").select("at, action, actor_role, revision_no").eq("article_id", id).order("id", { ascending: false }).limit(100)
      : Promise.resolve({ data: [] as { at: string; action: string; actor_role: string | null; revision_no: number | null }[] }),
  ]);
  const appr = new Map((approvals ?? []).map((a) => [a.revision_no as number, a]));
  return (
    <div className="mx-auto max-w-3xl">
      <Link href={`/admin/articles/${id}`} className="text-sm text-accent-bright underline underline-offset-4">← Back to story</Link>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-fg">Revision history</h1>
      <p className="mt-2 text-fg-2">{art.title}</p>
      {art.legacy_published ? <p className="mt-3 rounded-xl border border-line bg-bg-2 px-4 py-3 text-sm text-fg-2">This story was already live before the approval system existed. It is kept as <strong>legacy published</strong>; no approval has been invented for it.</p> : null}
      <ul className="mt-6 divide-y divide-line rounded-2xl border border-line bg-card">
        {(revs ?? []).map((r) => {
          const a = appr.get(r.revision_no as number);
          return (
            <li key={r.revision_no as number} className="px-4 py-4 md:px-5">
              <p className="font-medium text-fg">Revision {r.revision_no as number}{r.revision_no === art.live_revision ? " · live" : ""}{r.revision_no === art.latest_revision ? " · latest" : ""}</p>
              <p className="mt-1 text-sm text-fg-2">{formatDate(r.created_at as string)} · {r.created_by_ai ? "prepared by AI" : "written by a person"}</p>
              <p className="mt-1 text-sm text-fg-2">
                {!a ? "No approval" : a.invalidated_at ? `Approval cancelled (${a.invalidated_reason ?? "edited"})` : `Approved ${formatDate(a.approved_at as string)}`}
              </p>
            </li>
          );
        })}
      </ul>
      {(audit.data ?? []).length > 0 ? (
        <>
          <h2 className="mt-10 text-xl font-semibold text-fg">Audit trail</h2>
          <ul className="mt-3 divide-y divide-line rounded-2xl border border-line bg-card text-sm">
            {(audit.data ?? []).map((e, i) => (
              <li key={i} className="flex flex-wrap justify-between gap-2 px-4 py-3 text-fg-2"><span className="text-fg">{e.action.replace(/_/g, " ")}{e.revision_no ? ` (rev ${e.revision_no})` : ""}</span><span>{formatDate(e.at)}{e.actor_role ? ` · ${e.actor_role}` : ""}</span></li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
