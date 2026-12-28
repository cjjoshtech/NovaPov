import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { aiIsLive } from "@/lib/ai/provider";
import { runAiJob, runNewsScan, handleAiOutput } from "@/lib/newsroom/actions";

export const metadata: Metadata = { title: "AI assistant" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
export const maxDuration = 60;
const KINDS = ["news_draft","research","source_discovery","draft","summary","image_prompt","social_copy","quality_check"];

export default async function AiAdmin({ searchParams }: Props) {
  await requireStaff();
  const q = await searchParams;
  const db = await createClient();
  const [{ data: jobs }, { data: outs }, { data: arts }] = await Promise.all([
    db.from("ai_jobs").select("id,kind,provider,status,prompt_summary,tokens_in,tokens_out,cost_usd,created_at").order("created_at", { ascending: false }).limit(50),
    db.from("ai_outputs").select("id,job_id,content,label,handoff_status").order("created_at", { ascending: false }).limit(30),
    db.from("articles").select("id,title").order("updated_at", { ascending: false }).limit(100),
  ]);
  const spent = (jobs ?? []).reduce((n, j) => n + Number(j.cost_usd ?? 0), 0);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">AI assistant</h1>
      <p className="mt-3 max-w-2xl text-fg-2">The AI can research and draft for you. It can never approve, publish or schedule. Everything it makes waits here for a person. {aiIsLive() ? <>Provider: <strong>live AI</strong>. Everything it writes must be checked. Daily limit: 30 jobs.</> : <>Provider: <strong>mock</strong> (placeholder text only). To turn on the real AI, the owner adds <code>GEMINI_API_KEY</code> in Vercel, then redeploys.</>} Recorded spend: ${spent.toFixed(2)}.</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <section className={`mt-8 ${cardCls}`} aria-labelledby="scan">
        <h2 id="scan" className="text-xl font-semibold text-fg">Scan today&apos;s news</h2>
        <p className="mt-2 text-sm text-fg-2">One tap: the AI searches the web for the top story in Technology, Science, Culture, Gaming and Big Tech, and writes a draft for each, with its sources. Drafts wait below for a person. It takes about a minute and uses 5 of the daily 30 jobs.</p>
        <form action={runNewsScan} className="mt-3"><button className={primaryBtn}>Scan now</button></form>
      </section>
      <section className={`mt-8 ${cardCls}`} aria-labelledby="run">
        <h2 id="run" className="text-xl font-semibold text-fg">Start a job</h2>
        <form action={runAiJob} className="mt-3 grid gap-3 md:grid-cols-3">
          <label className="grid gap-1 text-sm text-fg">Task<select name="kind" className={inputCls}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
          <label className="grid gap-1 text-sm text-fg md:col-span-2">Topic<input name="topic" required minLength={3} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg md:col-span-3">Notes for the AI (optional): what angle, what to include or avoid<textarea name="notes" rows={3} maxLength={2000} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg md:col-span-2">Related story (optional)<select name="article_id" className={inputCls}><option value="">—</option>{(arts ?? []).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
          <div className="self-end"><button className={primaryBtn}>Run</button></div>
        </form>
      </section>
      <section className="mt-8" aria-labelledby="outs">
        <h2 id="outs" className="text-xl font-semibold text-fg">Outputs awaiting a person</h2>
        <ul className="mt-3 grid gap-3">
          {(outs ?? []).map((o) => (
            <li key={o.id} className={cardCls}>
              <p className="text-xs font-medium uppercase tracking-wide text-accent-bright">{o.label} · {o.handoff_status}</p>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap text-sm text-fg-2">{JSON.stringify(o.content, null, 2)}</pre>
              {o.handoff_status === "pending_human" ? (
                <div className="mt-3 flex gap-2">
                  {["accepted_by_human","discarded_by_human"].map((st) => (
                    <form key={st} action={handleAiOutput}><input type="hidden" name="id" value={o.id} /><input type="hidden" name="status" value={st} /><button className={btnCls}>{st === "accepted_by_human" ? "Accept: make a draft story" : "Discard"}</button></form>
                  ))}
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="mt-8" aria-labelledby="jobs">
        <h2 id="jobs" className="text-xl font-semibold text-fg">Job history</h2>
        <ul className="mt-3 divide-y divide-line border-t border-line">
          {(jobs ?? []).map((j) => <li key={j.id} className="py-2 text-sm text-fg-2"><span className="text-fg">{j.kind}</span> · {j.status} · {j.provider} · {j.tokens_in}/{j.tokens_out} tokens · ${Number(j.cost_usd).toFixed(4)} · {j.prompt_summary}</li>)}
        </ul>
      </section>
    </>
  );
}
