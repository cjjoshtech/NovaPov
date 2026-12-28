import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { addSource, verifySource, addEvidence, checkEvidence } from "@/lib/newsroom/actions";

export const metadata: Metadata = { title: "Sources & evidence" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function SourcesAdmin({ searchParams }: Props) {
  await requireStaff();
  const q = await searchParams;
  const db = await createClient();
  const [{ data: sources }, { data: evidence }, { data: arts }] = await Promise.all([
    db.from("sources").select("id,title,url,publisher,kind,discovered_by,verification_status").order("created_at", { ascending: false }).limit(100),
    db.from("evidence_records").select("id,claim,fact_check_status,collected_by,article:articles(title),source:sources(title)").order("created_at", { ascending: false }).limit(100),
    db.from("articles").select("id,title").order("updated_at", { ascending: false }).limit(100),
  ]);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Sources &amp; evidence</h1>
      <p className="mt-3 max-w-2xl text-fg-2">AI-found sources start unverified. Only a person can mark a source verified or a claim fact-checked.</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <section className={`mt-8 ${cardCls}`} aria-labelledby="add-src">
        <h2 id="add-src" className="text-xl font-semibold text-fg">Add a source</h2>
        <form action={addSource} className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="grid gap-1 text-sm text-fg">Title<input name="title" required className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Link (http/https)<input name="url" type="url" className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Publisher<input name="publisher" className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Type<select name="kind" className={inputCls}>{["web","document","dataset","interview","official_statement","social","other"].map((k) => <option key={k}>{k}</option>)}</select></label>
          <div><button className={primaryBtn}>Add source</button></div>
        </form>
      </section>
      <section className="mt-8" aria-labelledby="src-list">
        <h2 id="src-list" className="text-xl font-semibold text-fg">Sources ({sources?.length ?? 0})</h2>
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {(sources ?? []).map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 py-3">
              <div className="min-w-0 flex-1 basis-64">
                <p className="font-medium text-fg">{s.title}</p>
                <p className="text-xs text-fg-2">{s.publisher ?? "—"} · {s.kind} · found by {s.discovered_by}{s.url ? <> · <a className="underline" href={s.url} target="_blank" rel="noopener noreferrer">open</a></> : null}</p>
              </div>
              <span className="rounded-full border border-line px-3 py-1 text-xs text-fg-2">{s.verification_status}</span>
              <form action={verifySource} className="flex items-center gap-2"><input type="hidden" name="id" value={s.id} />
                <label className="sr-only" htmlFor={`v-${s.id}`}>Status</label>
                <select id={`v-${s.id}`} name="status" className="rounded-xl border border-line bg-bg px-2 py-2 text-sm text-fg" defaultValue={s.verification_status === "unverified" ? "in_review" : s.verification_status}>
                  {["in_review","verified","rejected","needs_followup"].map((k) => <option key={k}>{k}</option>)}</select>
                <button className={btnCls}>Set</button></form>
            </li>
          ))}
        </ul>
      </section>
      <section className={`mt-10 ${cardCls}`} aria-labelledby="add-ev">
        <h2 id="add-ev" className="text-xl font-semibold text-fg">Record evidence for a claim</h2>
        <form action={addEvidence} className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="grid gap-1 text-sm text-fg">Story<select name="article_id" required className={inputCls}>{(arts ?? []).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
          <label className="grid gap-1 text-sm text-fg">Source (optional)<select name="source_id" className={inputCls}><option value="">—</option>{(sources ?? []).map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</select></label>
          <label className="grid gap-1 text-sm text-fg md:col-span-2">Claim<input name="claim" required className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg md:col-span-2">What the source says<textarea name="evidence_text" rows={3} className={inputCls} /></label>
          <div><button className={primaryBtn}>Record</button></div>
        </form>
      </section>
      <section className="mt-8" aria-labelledby="ev-list">
        <h2 id="ev-list" className="text-xl font-semibold text-fg">Fact-check queue</h2>
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {(evidence ?? []).map((e) => {
            const art = (e.article as unknown as { title: string } | null)?.title, src = (e.source as unknown as { title: string } | null)?.title;
            return (
              <li key={e.id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1 basis-64"><p className="text-fg">{e.claim}</p><p className="text-xs text-fg-2">{art ?? "—"} · source: {src ?? "none"} · {e.collected_by}</p></div>
                <span className="rounded-full border border-line px-3 py-1 text-xs text-fg-2">{e.fact_check_status}</span>
                <form action={checkEvidence} className="flex items-center gap-2"><input type="hidden" name="id" value={e.id} />
                  <label className="sr-only" htmlFor={`e-${e.id}`}>Result</label>
                  <select id={`e-${e.id}`} name="status" className="rounded-xl border border-line bg-bg px-2 py-2 text-sm text-fg">{["supported","disputed","unsupported","corrected"].map((k) => <option key={k}>{k}</option>)}</select>
                  <button className={btnCls}>Record</button></form>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
