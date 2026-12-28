"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Item = { kind: "story" | "topic"; label: string; slug: string };

/** Drop-down suggestions under the search box. Attaches to the existing input by id. */
export function SearchSuggest({ inputId }: { inputId: string }) {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => {
    const input = document.getElementById(inputId) as HTMLInputElement | null;
    if (!input) return;
    let timer = 0;
    let seq = 0;
    const onInput = () => {
      window.clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) { setItems([]); return; }
      timer = window.setTimeout(async () => {
        const mine = ++seq;
        try {
          const r = await fetch(`/api/search-suggest?q=${encodeURIComponent(q)}`);
          const d = (await r.json()) as { items: Item[] };
          if (mine === seq) setItems(d.items ?? []);
        } catch {}
      }, 200);
    };
    const onBlur = () => window.setTimeout(() => setItems([]), 200);
    input.addEventListener("input", onInput);
    input.addEventListener("blur", onBlur);
    return () => { window.clearTimeout(timer); input.removeEventListener("input", onInput); input.removeEventListener("blur", onBlur); };
  }, [inputId]);
  if (items.length === 0) return null;
  return (
    <ul role="listbox" aria-label="Suggestions" className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-line bg-bg-2 p-1 shadow-xl">
      {items.map((it) => (
        <li key={`${it.kind}-${it.slug}`}>
          <Link href={it.kind === "story" ? `/news/${it.slug}` : `/search?q=${encodeURIComponent(it.label)}`} className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-fg hover:bg-white/5">
            <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[0.65rem] uppercase tracking-wider text-fg-2">{it.kind === "story" ? "Story" : "Topic"}</span>
            <span className="line-clamp-1">{it.label}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
