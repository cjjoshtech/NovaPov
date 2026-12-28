"use client";

import { useEffect, useState } from "react";

export const OFFLINE_KEY = "novapov-offline-list";
type Saved = { title: string; path: string };
const read = (): Saved[] => { try { return JSON.parse(localStorage.getItem(OFFLINE_KEY) ?? "[]") as Saved[]; } catch { return []; } };

/** Lets a reader keep a story to read without internet. Uses the browser's own storage on their phone. */
export function SaveOffline({ title, path }: { title: string; path: string }) {
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  useEffect(() => {
    const t = window.setTimeout(() => setSaved(read().some((s) => s.path === path)), 0);
    return () => window.clearTimeout(t);
  }, [path]);

  async function toggle() {
    if (!("caches" in window)) { setMsg("This browser can't save stories for offline."); return; }
    setBusy(true);
    setMsg("");
    try {
      const cache = await caches.open("novapov-v1");
      if (saved) {
        await cache.delete(path);
        localStorage.setItem(OFFLINE_KEY, JSON.stringify(read().filter((s) => s.path !== path)));
        setSaved(false);
      } else {
        await cache.add(path);
        localStorage.setItem(OFFLINE_KEY, JSON.stringify([{ title, path }, ...read().filter((s) => s.path !== path)].slice(0, 30)));
        setSaved(true);
      }
    } catch {
      setMsg("Couldn't save. Check your connection and try again.");
    }
    setBusy(false);
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={toggle} disabled={busy} aria-pressed={saved} className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium ${saved ? "border-cyan-400/60 text-accent-bright" : "border-line text-fg"}`}>
        {saved ? "✓ Saved for offline" : "Save for offline reading"}
      </button>
      {msg ? <p role="status" className="mt-2 text-sm text-fg-2">{msg}</p> : null}
    </div>
  );
}
