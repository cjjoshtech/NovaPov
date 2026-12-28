import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireEditor, ADMIN_ROLES } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { saveBrief, addBriefStory, removeBriefStory, briefStep } from "@/lib/brief/workflow";

export const metadata: Metadata = { title: "Edit brief" };
export const dynamic = "force-dynamic";
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BriefEdit({ params, searchParams }: Props) {
  const { profile } = await requireEditor();
  const { id } = await params; const q = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = await createClient();
  const { data: b } = await db.from("daily_briefs").select("id,brief_date,title,intro,status,approved_at").eq("id", id).maybeSingle();
  if (!b) notFound();
  const [{ data: items }, { data: pubs }] = await Promise.all([
    db.from("daily_brief_items").select("article_id,position,note,article:articles(title)").eq("brief_id", id).order("position"),
    db.from("articles").select("id,title").eq("status", "published").order("published_at", { ascending: false }).limit(60),
  ]);
  const used = new Set((items ?? []).map((i) => i.article_id));
  const locked = b.status === "published"; const isAdmin = ADMIN_ROLES.includes(profile.role);
  const step = (name: string, label: string, cls = btnCls) => <form action={briefStep}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="step" value={name} /><button className={cls}>{label}</button></form>;
  return (
    <div className="mx-auto max-w-2xl">
      <Link href="/admin/briefs" className="text-sm text-accent-bright underline underline-offset-4">All briefs</Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] text-fg">{b.brief_date} · {b.status}</h1>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <section className={`mt-6 ${cardCls}`} aria-label="Brief details">
        <form action={saveBrief} className="grid gap-3"><input type="hidden" name="id" value={b.id} />
          <label className="grid gap-1 text-sm text-fg">Title<input name="title" defaultValue={b.title} disabled={locked} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Introduction<textarea name="intro" rows={2} defaultValue={b.intro ?? ""} disabled={locked} className={inputCls} /></label>
          {locked ? null : <div><button className={primaryBtn}>Save</button></div>}</form></section>
      <section className="mt-6" aria-labelledby="st"><h2 id="st" className="text-xl font-semibold text-fg">Stories</h2>
        <ol className="mt-3 divide-y divide-line border-t border-line">
          {(items ?? []).map((i) => <li key={i.article_id} className="flex items-center justify-between gap-3 py-3"><span className="text-fg">{i.position}. {(i.article as unknown as { title: string } | null)?.title}</span>
            {locked ? null : <form action={removeBriefStory}><input type="hidden" name="id" value={b.id} /><input type="hidden" name="article_id" value={i.article_id} /><button className={btnCls}>Remove</button></form>}</li>)}
          {(items ?? []).length === 0 ? <li className="py-3 text-sm text-fg-2">No stories yet.</li> : null}
        </ol>
        {locked ? null : <form action={addBriefStory} className="mt-4 flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={b.id} />
          <label className="grid min-w-0 flex-1 gap-1 text-sm text-fg">Add a published story<select name="article_id" className={inputCls}>{(pubs ?? []).filter((p) => !used.has(p.id)).map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select></label>
          <button className={primaryBtn}>Add</button></form>}</section>
      <section className="mt-8 flex flex-wrap gap-2" aria-label="Workflow">
        {b.status === "draft" ? step("submit", "Submit for review", primaryBtn) : null}
        {b.status === "in_review" && isAdmin ? step("publish", "Approve and publish", primaryBtn) : null}
        {b.status === "in_review" && !isAdmin ? <p className="text-sm text-fg-2">Waiting for an owner or super admin to publish.</p> : null}
        {b.status === "published" && isAdmin ? step("unpublish", "Unpublish (back to draft)") : null}
      </section>
    </div>
  );
}
