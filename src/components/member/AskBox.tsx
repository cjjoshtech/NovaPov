"use client";

import Link from "next/link";
import { useState } from "react";

type Src = { title: string; href: string };

export function AskBox({ initialQuestion }: { initialQuestion: string }) {
  const [q, setQ] = useState(initialQuestion);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<{ answer: string; sources: Src[]; mode: string } | null>(null);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim().length < 3) return;
    setBusy(true); setErr(""); setRes(null);
    try {
      const r = await fetch("/api/ask", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ question: q }) });
      const d = await r.json();
      if (!r.ok) setErr(d.error ?? "Something went wrong. Please try again."); else setRes(d);
    } catch { setErr("Couldn't reach NovaPov. Please try again."); }
    setBusy(false);
  }

  return (
    <div>
      <form onSubmit={submit} className="flex flex-col gap-3 sm:flex-row">
        <label htmlFor="ask-q" className="sr-only">Your question</label>
        <input id="ask-q" value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="Ask about a story or topic…" className="min-h-12 flex-1 rounded-full border border-line bg-bg px-5 text-base text-fg" />
        <button type="submit" disabled={busy} className="inline-flex min-h-12 items-center justify-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2 disabled:opacity-60">{busy ? "Thinking…" : "Ask"}</button>
      </form>
      {err ? <p role="alert" className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-fg">{err}</p> : null}
      {res ? (
        <div className="mt-8" aria-live="polite">
          {res.mode === "demo" ? <p className="mb-3 inline-block rounded-full border border-line px-3 py-1 text-xs text-fg-2">Demo mode</p> : null}
          <p className="whitespace-pre-line text-base leading-7 text-fg">{res.answer}</p>
          {res.sources.length ? (
            <>
              <h2 className="mt-6 text-sm font-semibold uppercase tracking-[0.14em] text-fg-2">NovaPov stories</h2>
              <ul className="mt-3 space-y-2">
                {res.sources.map((s) => <li key={s.href}><Link href={s.href} className="text-fg underline underline-offset-4">{s.title}</Link></li>)}
              </ul>
            </>
          ) : null}
          {res.mode === "live" ? <p className="mt-6 text-xs text-fg-2">AI-generated from the NovaPov stories above. It can make mistakes, so check the stories.</p> : null}
        </div>
      ) : null}
    </div>
  );
}
