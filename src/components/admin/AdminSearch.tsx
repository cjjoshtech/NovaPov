"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

type Item = { href: string; label: string };

/** Control Center search: a magnifier icon that opens a box and finds any admin page by name. */
export function AdminSearch({ links }: { links: Item[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const term = query.trim().toLowerCase();
  const matches = term
    ? links.filter((l) => l.label.toLowerCase().includes(term) || l.href.toLowerCase().includes(term)).slice(0, 8)
    : [];

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search pages"
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-fg-2 transition-colors hover:border-cyan-400 hover:text-fg"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>
    );
  }

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <input
          id={inputId}
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search pages…"
          aria-label="Search the Control Center"
          autoComplete="off"
          className="min-h-10 w-full rounded-full border border-line bg-bg px-4 text-sm text-fg placeholder:text-fg-2/70 focus-visible:border-accent-bright"
        />
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setQuery("");
          }}
          className="inline-flex h-10 shrink-0 items-center rounded-full border border-line px-3 text-sm text-fg-2 hover:text-fg"
        >
          Close
        </button>
      </div>
      {term ? (
        <ul className="mt-2 space-y-1 rounded-2xl border border-line bg-card p-2">
          {matches.length === 0 ? (
            <li className="px-3 py-2 text-sm text-fg-2">No page matches “{query.trim()}”.</li>
          ) : (
            matches.map((l) => (
              <li key={l.href}>
                <Link href={l.href} onClick={() => setQuery("")} className="flex min-h-10 items-center rounded-xl px-3 text-sm text-fg-2 hover:bg-white/5 hover:text-fg">
                  {l.label}
                </Link>
              </li>
            ))
          )}
        </ul>
      ) : null}
    </div>
  );
}
