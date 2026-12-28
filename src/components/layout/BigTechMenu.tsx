"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDownIcon } from "@/components/ui/Icons";

export type Company = { slug: string; name: string };

/** "Big Tech" in the top menu. Click it and the big technology companies drop down. */
export function BigTechMenu({ companies, className }: { companies: Company[]; className: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <li ref={box} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className={`${className} gap-1`}>
        Big Tech
        <ChevronDownIcon className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? (
        <div className="absolute left-0 top-full z-50 mt-2 w-[26rem] max-w-[90vw] rounded-2xl border border-line bg-bg-2 p-3 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.8)]">
          <Link href="/big-tech" onClick={() => setOpen(false)} className="flex min-h-10 items-center rounded-lg border border-accent/60 px-3 text-sm font-semibold text-fg">
            All Big Tech news
          </Link>
          <ul className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3">
            {companies.map((c) => (
              <li key={c.slug}>
                <Link href={`/categories/${c.slug}`} onClick={() => setOpen(false)} className="flex min-h-9 items-center rounded-lg px-3 text-sm text-fg-2 hover:bg-elevated/60 hover:text-fg">
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}
