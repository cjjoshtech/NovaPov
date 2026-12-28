"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { BellIcon } from "@/components/ui/Icons";
import { PushButton } from "@/components/pwa/PushButton";

type Item = { title: string; url: string | null; at: string };
const KEY = "novapov-bell-seen";

function readSeen(): number {
  try {
    return Number(localStorage.getItem(KEY) ?? "0") || 0;
  } catch {
    return 0;
  }
}

export function NotificationBell() {
  const [items, setItems] = useState<Item[]>([]);
  const [seen, setSeen] = useState(0);
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/notifications", { cache: "no-store" });
      const d = (await r.json()) as { items: Item[] };
      setItems(d.items ?? []);
      setSeen(readSeen());
    } catch {
      /* keep what we have */
    }
  }, []);

  // Load now, then keep fresh: live updates, a 30-second check, and when the app comes back to the front.
  useEffect(() => {
    const first = window.setTimeout(load, 0);
    const timer = window.setInterval(load, 30_000);
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    document.addEventListener("visibilitychange", onVisible);

    let cleanup = () => {};
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    if (url && key) {
      try {
        const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
        const channel = supabase
          .channel("bell-alerts")
          .on("postgres_changes", { event: "*", schema: "public", table: "bell_alerts" }, () => load())
          .subscribe();
        cleanup = () => { supabase.removeChannel(channel); };
      } catch {
        /* the 30-second check still works */
      }
    }
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      cleanup();
    };
  }, [load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | TouchEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
    };
  }, [open]);

  const fresh = items.filter((i) => new Date(i.at).getTime() > seen).length;

  function markSeen() {
    const t = items[0] ? new Date(items[0].at).getTime() : Date.now();
    try { localStorage.setItem(KEY, String(t)); } catch {}
    setSeen(t);
  }
  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) load();
    else if (items[0]) markSeen();
  }
  function close() {
    setOpen(false);
    if (items[0]) markSeen();
  }

  return (
    // On phones the panel is positioned against the header (full width); from sm up it hangs under the bell.
    <div ref={box} className="sm:relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={fresh ? `${fresh} new alerts` : "Notifications"}
        aria-expanded={open}
        className="relative inline-flex min-h-10 min-w-10 items-center justify-center rounded-full text-fg-2 transition-colors hover:text-fg"
      >
        <BellIcon className="h-5 w-5" />
        {fresh > 0 ? (
          <span className="absolute right-0.5 top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[0.6875rem] font-semibold leading-none text-white">
            {fresh > 9 ? "9+" : fresh}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute inset-x-0 top-full z-50 max-h-[70vh] overflow-y-auto border-b border-line bg-bg-2 p-3 shadow-xl sm:inset-x-auto sm:right-0 sm:mt-2 sm:w-80 sm:rounded-2xl sm:border">
          <div className="flex items-center justify-between px-3 py-2">
            <p className="text-sm font-semibold text-fg">New on NovaPov</p>
            <button type="button" onClick={close} className="min-h-9 rounded-full px-3 text-sm text-fg-2 hover:text-fg">Close</button>
          </div>
          <div className="mx-3 mb-2 rounded-xl border border-line bg-card p-3"><PushButton vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY} /></div>
          {items.length === 0 ? <p className="px-3 pb-3 text-sm text-fg-2">Nothing new right now.</p> : (
            <ul>
              {items.map((i, n) => {
                const dot = new Date(i.at).getTime() > seen ? <span className="mr-2 inline-block h-2 w-2 rounded-full bg-accent align-middle" /> : null;
                const cls = "block rounded-xl px-3 py-3 text-base leading-snug text-fg sm:py-2 sm:text-sm";
                return (
                  <li key={`${n}-${i.at}`}>
                    {i.url ? (
                      <Link href={i.url} onClick={close} className={`${cls} hover:bg-card`}>{dot}{i.title}</Link>
                    ) : (
                      <p className={cls}>{dot}{i.title}</p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
