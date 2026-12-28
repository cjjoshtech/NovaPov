"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";

const KEY = "novapov-recent-searches";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("nv-recent", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("nv-recent", cb);
  };
}
function snapshot() {
  try {
    return localStorage.getItem(KEY) ?? "[]";
  } catch {
    return "[]";
  }
}
function parse(raw: string): string[] {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 6) : [];
  } catch {
    return [];
  }
}

export function RecentSearches({ q, topics }: { q: string; topics: { name: string; slug: string }[] }) {
  const raw = useSyncExternalStore(subscribe, snapshot, () => "[]");
  const [dismissed, setDismissed] = useState<string | null>(null);
  const recent = raw === dismissed ? [] : parse(raw);

  useEffect(() => {
    if (!q) return;
    try {
      const list = parse(localStorage.getItem(KEY) ?? "[]").filter((x) => x.toLowerCase() !== q.toLowerCase());
      list.unshift(q);
      localStorage.setItem(KEY, JSON.stringify(list.slice(0, 6)));
      window.dispatchEvent(new Event("nv-recent"));
    } catch {}
  }, [q]);

  const clear = () => {
    setDismissed(raw);
    try {
      localStorage.removeItem(KEY);
      window.dispatchEvent(new Event("nv-recent"));
    } catch {}
  };

  return (
    <div className="mt-8 space-y-6">
      {recent.length > 0 ? (
        <div>
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-fg-2">Recent searches</h2>
            <button type="button" onClick={clear} className="text-sm text-fg-2 underline underline-offset-4 hover:text-fg">Clear</button>
          </div>
          <ul className="mt-3 flex flex-wrap gap-2">
            {recent.map((r) => (
              <li key={r}>
                <Link href={`/search?q=${encodeURIComponent(r)}`} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm text-fg transition-colors hover:border-cyan-400">
                  {r}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-[0.14em] text-fg-2">Browse topics</h2>
        <ul className="mt-3 flex flex-wrap gap-2">
          {topics.map((t) => (
            <li key={t.slug}>
              <Link href={`/categories/${t.slug}`} className="inline-flex min-h-10 items-center rounded-full bg-gradient-to-r from-cyan-400/15 to-indigo-500/15 px-4 text-sm font-medium text-fg transition-colors hover:from-cyan-400/30 hover:to-indigo-500/30">
                {t.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
