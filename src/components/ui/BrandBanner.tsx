"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ROUTES, SITE_NAME } from "@/lib/site";

/** The NovaPov banner. Tap it to go to the home page. "slim" is the small version for the menu bar. */
export function BrandBanner({ variant = "full", className = "" }: { variant?: "full" | "slim"; className?: string }) {
  const pathname = usePathname();
  const go = (e: React.MouseEvent) => {
    if (pathname === ROUTES.home) {
      e.preventDefault();
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      return;
    }
    window.setTimeout(() => window.scrollTo({ top: 0, left: 0, behavior: "auto" }), 0);
  };
  const box = variant === "slim" ? "h-10 w-28 rounded-lg" : "w-full rounded-2xl";
  return (
    <Link
      href={ROUTES.home}
      onClick={go}
      aria-label={`${SITE_NAME} home`}
      className={`block overflow-hidden border border-line/60 transition-opacity hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00D9FF] ${box} ${className}`.trim()}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/newsletter-banner" alt={`${SITE_NAME}. Understand the world. Faster.`} width={1500} height={500} className={variant === "slim" ? "h-full w-full scale-[1.9] object-cover" : "h-auto w-full"} />
    </Link>
  );
}
