"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** A floating "Ask NovaPov" button on every public page. */
export function AskLauncher() {
  const p = usePathname();
  if (p.startsWith("/admin") || p.startsWith("/ask")) return null;
  return (
    <Link href="/ask" aria-label="Ask NovaPov" className="fixed bottom-4 left-4 z-[54] inline-flex min-h-12 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-white shadow-lg hover:bg-accent-2">
      <span aria-hidden>✦</span> Ask NovaPov
    </Link>
  );
}
