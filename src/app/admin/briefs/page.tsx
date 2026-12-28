import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireEditor } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { createBrief } from "@/lib/brief/workflow";

export const metadata: Metadata = { title: "Daily Briefs" };
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function BriefsAdmin({ searchParams }: Props) {
  await requireEditor();
  const q = await searchParams;
  const db = await createClient();
  const { data } = await db.from("daily_briefs").select("id,brief_date,title,status").order("brief_date", { ascending: false }).limit(60);
  const today = new Date().toISOString().slice(0, 10);
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Daily Briefs</h1>
      <p className="mt-3 text-fg-2">One brief per date, made of stories that are already published. An editor drafts and submits; a human owner or super admin publishes. (The automatic homepage Daily Brief block is managed under &ldquo;Daily Brief&rdquo;.)</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <section className={`mt-8 ${cardCls}`} aria-labelledby="nb"><h2 id="nb" className="text-xl font-semibold text-fg">New brief</h2>
        <form action={createBrief} className="mt-3 grid gap-3">
          <label className="grid gap-1 text-sm text-fg">Date<input type="date" name="brief_date" defaultValue={today} required className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Title<input name="title" required maxLength={160} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Introduction (optional)<textarea name="intro" rows={2} maxLength={600} className={inputCls} /></label>
          <div><button className={primaryBtn}>Create draft</button></div></form></section>
      <ul className="mt-8 divide-y divide-line border-t border-line">
        {(data ?? []).map((b) => <li key={b.id} className="flex items-center justify-between gap-3 py-3"><Link href={`/admin/briefs/${b.id}`} className="font-medium text-fg underline-offset-4 hover:underline">{b.brief_date} · {b.title}</Link><span className="rounded-full border border-line px-3 py-1 text-xs text-fg-2">{b.status}</span></li>)}
        {(data ?? []).length === 0 ? <li className="py-3 text-sm text-fg-2">No briefs yet.</li> : null}
      </ul>
    </div>
  );
}
