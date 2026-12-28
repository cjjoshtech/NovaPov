"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/ui/Icons";
import { childrenOf, mainCategories } from "@/lib/news/categories";
import type { Category } from "@/lib/news/types";

/** The four main sections. Click one and its sub-categories drop down. */
export function SectionNav({ categories }: { categories: Category[] }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const box = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!openId) return;
    const close = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpenId(null); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenId(null); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [openId]);

  const mains = mainCategories(categories);
  if (mains.length === 0) return null;

  return (
    <ul ref={box} className="container-np flex items-center gap-1 py-1.5">
      {mains.map((m) => {
        const kids = childrenOf(categories, m.id);
        const open = openId === m.id;
        return (
          <li key={m.id} className="relative shrink-0">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpenId(open ? null : m.id)}
              className="inline-flex min-h-9 items-center gap-1 rounded-full px-3 text-[0.8125rem] font-medium text-fg-2 transition-colors hover:text-fg aria-expanded:text-fg"
            >
              {m.name} <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open ? (
              <div className="absolute left-0 top-full z-50 mt-1 w-64 max-h-[70vh] overflow-y-auto rounded-2xl border border-line bg-bg-2 p-2 shadow-2xl">
                <Link href={`/categories/${m.slug}`} onClick={() => setOpenId(null)} className="flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-fg hover:bg-elevated">
                  All {m.name}
                </Link>
                {kids.map((c) => (
                  <Link key={c.id} href={`/categories/${c.slug}`} onClick={() => setOpenId(null)} className="flex min-h-10 items-center rounded-lg px-3 text-sm text-fg-2 hover:bg-elevated hover:text-fg">
                    {c.name}
                  </Link>
                ))}
              </div>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
