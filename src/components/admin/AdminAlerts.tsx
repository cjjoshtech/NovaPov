"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type Item = { id: string; message: string; link: string | null; created_at: string };
const KEY = "novapov-admin-alerts-seen";

function readSeen(): number {
  try {
    return Number(localStorage.getItem(KEY) ?? "0") || 0;
  } catch {
    return 0;
  }
}

/** Shows a banner to owners and super admins when something needs them. Does nothing for everyone else. */
export function AdminAlerts() {
  const [items, setItems] = useState<Item[]>([]);
  const [seen, setSeen] = useState(0);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/admin/alerts", { cache: "no-store" });
      const d = (await r.json()) as { admin: boolean; items?: Item[] };
      if (!d.admin) return false;
      setItems(d.items ?? []);
      setSeen(readSeen());
      return true;
    } catch {
      return true;
    }
  }, []);

  useEffect(() => {
    let timer = 0;
    let stopped = false;
    const run = async () => {
      const ok = await load();
      if (!ok) stopped = true;
    };
    const first = window.setTimeout(run, 0);
    timer = window.setInterval(() => { if (!stopped && document.visibilityState === "visible") run(); }, 20_000);
    const onVisible = () => { if (!stopped && document.visibilityState === "visible") run(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const fresh = items.filter((i) => new Date(i.created_at).getTime() > seen);
  if (fresh.length === 0) return null;

  const markSeen = () => {
    const t = new Date(items[0].created_at).getTime();
    try { localStorage.setItem(KEY, String(t)); } catch {}
    setSeen(t);
  };

  return (
    <div role="status" className="fixed inset-x-3 top-3 z-[80] md:left-auto md:right-4 md:w-96">
      <div className="rounded-2xl border border-cyan-400/50 bg-bg-2/95 p-4 shadow-[0_10px_40px_-10px_rgba(0,217,255,.5)] backdrop-blur">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-bright">Needs you · {fresh.length}</p>
          <button type="button" onClick={markSeen} className="min-h-9 rounded-full px-3 text-sm text-fg-2 hover:text-fg">Dismiss</button>
        </div>
        <ul className="mt-2 space-y-1">
          {fresh.slice(0, 3).map((i) => (
            <li key={i.id}>
              {i.link ? <Link href={i.link} onClick={markSeen} className="block rounded-xl px-2 py-2 text-sm text-fg hover:bg-white/5">{i.message}</Link> : <p className="px-2 py-2 text-sm text-fg">{i.message}</p>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
