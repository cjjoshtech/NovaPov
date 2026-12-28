"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { OFFLINE_KEY } from "@/components/news/SaveOffline";

export function SavedOfflineList() {
  const [items, setItems] = useState<{ title: string; path: string }[] | null>(null);
  useEffect(() => {
    const t = window.setTimeout(() => {
      try { setItems(JSON.parse(localStorage.getItem(OFFLINE_KEY) ?? "[]")); } catch { setItems([]); }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);
  if (items === null) return null;
  if (items.length === 0) return <p className="mt-8 text-fg-2">Nothing saved yet. Open a story and tap &ldquo;Save for offline reading&rdquo;.</p>;
  return (
    <ul className="mt-8 space-y-3">
      {items.map((s) => (
        <li key={s.path}><Link href={s.path} className="block rounded-2xl border border-line bg-card p-4 font-medium text-fg hover:border-cyan-400">{s.title}</Link></li>
      ))}
    </ul>
  );
}
