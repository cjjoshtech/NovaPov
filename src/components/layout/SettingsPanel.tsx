"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SIZES, TEXT_SIZE_KEY } from "@/components/layout/PrefsApplier";

const row = "flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 text-fg hover:border-cyan-400";

export function SettingsPanel() {
  const [size, setSize] = useState("default");
  useEffect(() => {
    const t = window.setTimeout(() => {
      try { setSize(localStorage.getItem(TEXT_SIZE_KEY) ?? "default"); } catch {}
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  const pick = (k: string) => {
    setSize(k);
    try { localStorage.setItem(TEXT_SIZE_KEY, k); } catch {}
    document.documentElement.style.fontSize = SIZES[k] ?? "100%";
  };
  return (
    <div className="mt-8 space-y-6">
      <section className="rounded-3xl border border-line bg-card p-5">
        <h2 className="text-lg font-semibold text-fg">Text size</h2>
        <p className="mt-1 text-sm text-fg-2">Saved on this phone.</p>
        <div className="mt-4 grid grid-cols-3 gap-2" role="group" aria-label="Text size">
          {[["small", "Small"], ["default", "Normal"], ["large", "Large"]].map(([k, label]) => (
            <button key={k} type="button" aria-pressed={size === k} onClick={() => pick(k)} className={`min-h-12 rounded-full border text-sm font-medium ${size === k ? "border-transparent bg-gradient-to-r from-cyan-400 to-indigo-500 text-white" : "border-line text-fg"}`}>{label}</button>
          ))}
        </div>
      </section>
      <section className="space-y-3">
        <Link href="/topics" className={row}>Your topics <span aria-hidden>→</span></Link>
        <Link href="/account/notifications" className={row}>Notifications <span aria-hidden>→</span></Link>
        <Link href="/account" className={row}>Account and profile <span aria-hidden>→</span></Link>
        <button type="button" onClick={() => window.dispatchEvent(new Event("novapov-guide"))} className={`${row} w-full text-left`}>Show the app guide again <span aria-hidden>→</span></button>
        <Link href="/saved-offline" className={row}>Saved for offline <span aria-hidden>→</span></Link>
        <Link href="/report" className={row}>Send feedback or report a problem <span aria-hidden>→</span></Link>
        <Link href="/help" className={row}>Help Center <span aria-hidden>→</span></Link>
      </section>
    </div>
  );
}
