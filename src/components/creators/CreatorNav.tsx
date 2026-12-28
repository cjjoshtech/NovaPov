"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Item = { href: string; label: string; d: string; exact?: boolean };

export function CreatorNav({ handle }: { handle: string }) {
  const path = usePathname() ?? "";
  const items: Item[] = [
    { href: "/creator", label: "Dashboard", d: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z", exact: true },
    { href: "/creator/new", label: "New story", d: "M12 5v14M5 12h14" },
    { href: "/creator/profile", label: "Profile & links", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" },
    { href: `/creators/${handle}`, label: "My public page", d: "M9 15l6-6M10 6h8v8M18 14v5H5V6h5", exact: true },
  ];
  return (
    <nav aria-label="Creator" className="flex gap-2 overflow-x-auto md:flex-col md:overflow-visible">
      {items.map((i) => {
        const active = i.exact ? path === i.href : path === i.href || path.startsWith(i.href + "/");
        return (
          <Link key={i.href} href={i.href} aria-current={active ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl border px-4 text-sm font-medium transition-colors ${active ? "border-transparent bg-gradient-to-r from-cyan-400 to-indigo-500 text-white shadow-[0_0_18px_-6px_rgba(0,217,255,.8)]" : "border-line bg-card text-fg hover:border-cyan-400"}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4" aria-hidden><path d={i.d} /></svg>
            {i.label}
          </Link>
        );
      })}
    </nav>
  );
}
