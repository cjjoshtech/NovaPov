"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES, SITE_NAME } from "@/lib/site";

/** NovaPov mark: an orbit around a point. Purely geometric, native to the brand. */
export function LogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="16" cy="16" r="13" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
      <path
        d="M5.2 21.5C9 12.5 19 8.2 26.8 10.5"
        stroke="var(--color-accent-bright)"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="3.2" fill="currentColor" />
    </svg>
  );
}

export function Logo({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const now = new Date();
  const xmas = now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 5);
  return (
    <Link
      href={ROUTES.home}
      scroll
      onClick={(event) => {
        // Already on the home page: Next keeps the scroll position, so go to the very top ourselves.
        if (pathname === ROUTES.home) {
          event.preventDefault();
          window.scrollTo({ top: 0, left: 0, behavior: "auto" });
          return;
        }
        window.setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }), 0);
      }}
      aria-label={`${SITE_NAME} home`}
      className={`inline-flex items-center gap-2.5 text-fg ${className}`.trim()}
    >
      <span className="relative inline-flex">
        <LogoMark />
        {xmas ? (
          <svg viewBox="0 0 24 20" aria-hidden="true" focusable="false" className="pointer-events-none absolute -right-2 -top-3 h-[18px] w-[22px] rotate-[14deg]">
            <path d="M3 17C4 8 9 2 17 3C16 6 17 10 21 13Z" fill="#e11d2e" />
            <rect x="1.5" y="14.5" width="20" height="4.5" rx="2.25" fill="#fff" />
            <circle cx="19" cy="4" r="2.6" fill="#fff" />
          </svg>
        ) : null}
      </span>
      <span className="text-[1.0625rem] font-semibold tracking-[-0.02em]">{SITE_NAME}</span>
    </Link>
  );
}
