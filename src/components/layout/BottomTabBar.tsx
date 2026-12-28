"use client";
import { fetchCreatorStatus } from "@/lib/client/creator-status";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Tab = { href: string; label: string; d: string; match?: string[]; guide?: boolean };

const BASE: Tab[] = [
  { href: "/", label: "Home", d: "M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" },
  { href: "/categories", label: "Sections", d: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { href: "/search", label: "Search", d: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm9 16-4-4" },
  { href: "/for-you", label: "For You", d: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.9 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z" },
];
const CREATOR_D = "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z";
const REST: Tab[] = [
  { href: "/brief", label: "Brief", d: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6" },
  { href: "/account", label: "Profile", d: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0" },
];

const HINT_KEY = "novapov-tabs-hint";

export function BottomTabBar() {
  const pathname = usePathname() ?? "/";
  const [creator, setCreator] = useState<"none" | "applied" | "creator">("none");
  const [hint, setHint] = useState(false);
  const [staff, setStaff] = useState(false);
  const [edge, setEdge] = useState({ left: false, right: true });
  // Highlight the tapped tab immediately instead of waiting for the next page to load.
  const [tapped, setTapped] = useState<{ href: string; from: string } | null>(null);
  const strip = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setTapped(null), 4000);
    return () => window.clearTimeout(t);
  }, [tapped]);

  // Where the Creator tab leads depends on whether this person has applied.
  useEffect(() => {
    const t = window.setTimeout(async () => {
      try {
        const r = await fetchCreatorStatus();
        const d = (await r.json()) as { state?: "none" | "applied" | "creator"; staff?: boolean };
        if (d.state) setCreator(d.state);
        setStaff(Boolean(d.staff));
      } catch {}
    }, 0);
    return () => window.clearTimeout(t);
  }, [pathname]);

  // First visit only: show "Swipe to see more" and nudge the bar sideways.
  useEffect(() => {
    let seen = true;
    try { seen = Boolean(localStorage.getItem(HINT_KEY)); } catch {}
    if (seen) return;
    const a = window.setTimeout(() => setHint(true), 1200);
    const b = window.setTimeout(() => strip.current?.scrollTo({ left: 90, behavior: "smooth" }), 1800);
    const c = window.setTimeout(() => strip.current?.scrollTo({ left: 0, behavior: "smooth" }), 2800);
    const d = window.setTimeout(() => { setHint(false); try { localStorage.setItem(HINT_KEY, "1"); } catch {} }, 7500);
    return () => [a, b, c, d].forEach((x) => window.clearTimeout(x));
  }, []);

  // Keep the current tab in view.
  useEffect(() => {
    const el = strip.current?.querySelector<HTMLElement>('[aria-current="page"]');
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [pathname]);

  if (pathname.startsWith("/admin")) return null;

  const creatorHref = creator === "creator" ? "/creator" : creator === "applied" ? "/creators/apply" : "/creators";
  const tabs: Tab[] = [
    ...BASE,
    { href: creatorHref, label: creator === "creator" ? "My panel" : "Creators", d: CREATOR_D, match: ["/creator", "/creators"] },
    ...REST,
    ...(staff ? [{ href: "/admin", label: "Admin", d: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z" } as Tab] : []),
  ];
  const shown = tapped && tapped.from === pathname ? tapped.href : null;

  const dismissHint = () => {
    if (!hint) return;
    setHint(false);
    try { localStorage.setItem(HINT_KEY, "1"); } catch {}
  };
  const onScroll = () => {
    const el = strip.current;
    if (!el) return;
    setEdge({ left: el.scrollLeft > 8, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 8 });
    dismissHint();
  };
  const mask = `linear-gradient(to right, ${edge.left ? "transparent, #000 22px" : "#000, #000"}, ${edge.right ? "#000 calc(100% - 30px), transparent" : "#000, #000"})`;

  return (
    <>
      <style>{`.tb-strip{scrollbar-width:none}.tb-strip::-webkit-scrollbar{display:none}`}</style>
      {hint ? (
        <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-[5.4rem] z-40 flex justify-center md:hidden">
          <span className="rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_8px_30px_-8px_rgba(0,217,255,.8)]">Swipe to see more →</span>
        </div>
      ) : null}
      <nav aria-label="App" className="fixed inset-x-3 bottom-3 z-40 md:hidden">
        <ul
          ref={strip}
          onScroll={onScroll}
          onTouchStart={dismissHint}
          style={{ WebkitMaskImage: mask, maskImage: mask }}
          className="tb-strip flex snap-x snap-proximity overflow-x-auto rounded-full border border-line bg-bg/85 p-1.5 shadow-[0_10px_40px_-10px_rgba(0,0,0,.6)] backdrop-blur-xl"
        >
          {tabs.map((t) => {
            const real = t.match
              ? t.match.some((m) => pathname === m || pathname.startsWith(m + "/") || pathname.startsWith(m))
              : t.href === "/" ? pathname === "/" : pathname === t.href || pathname.startsWith(t.href + "/");
            const active = shown ? shown === t.href : real;
            return (
              <li key={t.label} className="w-[4.6rem] shrink-0 snap-start">
                <Link
                  href={t.href}
                  prefetch
                  onClick={(e) => { if (t.guide) { e.preventDefault(); window.dispatchEvent(new Event("novapov-guide")); } else setTapped({ href: t.href, from: pathname }); }}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-[0.625rem] font-medium transition-all ${active ? "bg-gradient-to-r from-cyan-400 to-indigo-500 text-white shadow-[0_0_18px_-4px_rgba(0,217,255,.8)]" : "text-fg-2 hover:text-fg"}`}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
                    <path d={t.d} />
                  </svg>
                  {t.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
