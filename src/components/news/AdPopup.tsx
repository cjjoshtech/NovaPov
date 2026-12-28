"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AdMedia } from "@/components/news/AdMedia";

type Ad = { id: string; headline: string; body: string | null; target_url: string; sponsored_label: string; media_type: "none" | "image" | "video"; media_url: string | null; show_every_minutes: number; max_per_visit: number };

const NO_POPUP = ["/admin", "/login", "/register", "/forgot-password", "/reset-password", "/auth"];
const SECS_KEY = "novapov-ad-secs";
const COUNT_KEY = "novapov-ad-count";
const read = (k: string) => { try { return Number(sessionStorage.getItem(k) ?? 0) || 0; } catch { return 0; } };
const write = (k: string, v: number) => { try { sessionStorage.setItem(k, String(v)); } catch { /* ignore */ } };
const send = (id: string, kind: "impression" | "click") => { void fetch("/api/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, kind }), keepalive: true }).catch(() => {}); };
const fetchAd = async (): Promise<Ad | null> => { try { const r = await fetch("/api/ads?placement=popup", { cache: "no-store" }); return ((await r.json()) as { ad: Ad | null }).ad; } catch { return null; } };

/**
 * Pop-up ad: a small labelled card in the corner. It appears after the ad's chosen number of minutes of real browsing
 * (counting only while the tab is visible), then again that many minutes after it closes, up to the ad's limit per visit.
 * It never covers the page, never takes focus, and always has a Close button (Esc works too).
 */
export function AdPopup() {
  const pathname = usePathname();
  const blocked = NO_POPUP.some((p) => pathname.startsWith(p));
  const [ad, setAd] = useState<Ad | null>(null);
  const intervalMin = useRef(5);
  const maxPer = useRef(5);
  const showing = useRef(false);
  const busy = useRef(false);

  const close = useCallback(() => { showing.current = false; write(SECS_KEY, 0); setAd(null); }, []);

  useEffect(() => {
    if (blocked) { if (showing.current) close(); return; }
    let alive = true;
    // Learn this ad's timing, and re-check now and then so a new or paused ad takes effect.
    const refresh = async () => { const a = await fetchAd(); if (alive && a) { intervalMin.current = a.show_every_minutes; maxPer.current = a.max_per_visit; } return a; };
    void refresh();
    const tick = window.setInterval(async () => {
      if (document.visibilityState !== "visible" || showing.current || busy.current) return;
      const secs = read(SECS_KEY) + 1;
      write(SECS_KEY, secs);
      if (secs >= intervalMin.current * 60 && read(COUNT_KEY) < maxPer.current) {
        busy.current = true;
        const a = await fetchAd();
        busy.current = false;
        if (!alive) return;
        if (!a) { write(SECS_KEY, 0); return; }
        intervalMin.current = a.show_every_minutes; maxPer.current = a.max_per_visit;
        if (read(COUNT_KEY) >= a.max_per_visit) return;
        write(COUNT_KEY, read(COUNT_KEY) + 1);
        showing.current = true;
        setAd(a);
        send(a.id, "impression");
      }
    }, 1000);
    return () => { alive = false; window.clearInterval(tick); };
  }, [blocked, close]);

  // Close with Esc, and close by itself: a picture after 20 seconds, a video 3 seconds after it ends (or at 90 seconds).
  useEffect(() => {
    if (!ad) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    window.addEventListener("keydown", onKey);
    const t = window.setTimeout(close, ad.media_type === "video" ? 90000 : 20000);
    return () => { window.removeEventListener("keydown", onKey); window.clearTimeout(t); };
  }, [ad, close]);

  if (!ad || blocked) return null;
  return (
    <aside role="dialog" aria-label="Sponsored message" className="fixed inset-x-3 bottom-3 z-50 sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96">
      <div className="rounded-2xl border border-line bg-card p-3 shadow-2xl">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-wide text-fg-2">{ad.sponsored_label}</span>
          <button type="button" onClick={close} aria-label="Close this ad" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-line text-lg text-fg hover:bg-elevated">×</button>
        </div>
        {ad.media_type !== "none" && ad.media_url ? (
          <AdMedia type={ad.media_type} url={ad.media_url} alt={ad.headline} onEnded={() => window.setTimeout(close, 3000)} />
        ) : null}
        <a href={ad.target_url} target="_blank" rel="sponsored noopener noreferrer" onClick={() => send(ad.id, "click")} className="mt-3 block">
          <p className="font-semibold text-fg hover:underline">{ad.headline}</p>
          {ad.body ? <p className="mt-1 text-sm text-fg-2">{ad.body}</p> : null}
        </a>
      </div>
    </aside>
  );
}
