"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ChevronDownIcon } from "@/components/ui/Icons";
import type { Category } from "@/lib/news/types";

export function CategoriesMenu({ categories }: { categories: Category[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (e: Event) => {
      if (ref.current?.open && !ref.current.contains(e.target as Node)) ref.current.open = false;
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, []);
  if (categories.length === 0) return null;
  return (
    <details ref={ref} className="group relative hidden lg:block">
      <summary className="inline-flex min-h-10 cursor-pointer list-none items-center gap-1 rounded-full px-4 text-sm font-medium text-fg-2 transition-colors hover:text-fg [&::-webkit-details-marker]:hidden">
        Categories <ChevronDownIcon className="h-4 w-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="absolute left-0 top-full z-50 mt-2 max-h-[70vh] w-[min(36rem,90vw)] overflow-y-auto rounded-2xl border border-line bg-bg-2 p-3 shadow-2xl">
        <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id}>
              <Link href={`/categories/${c.slug}`} onClick={() => { if (ref.current) ref.current.open = false; }} className="flex min-h-10 items-center rounded-lg px-3 text-sm text-fg hover:bg-elevated">
                {c.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </details>
  );
}
