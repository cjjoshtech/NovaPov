"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { ArticleSummary } from "@/lib/news/types";

const INTERVAL = 7000;

export function HeroSlider({ articles, bare = false, label = "Top stories" }: { articles: ArticleSummary[]; bare?: boolean; label?: string }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const startX = useRef<number | null>(null);
  const n = articles.length;

  useEffect(() => {
    if (paused || n < 2) return;
    const id = window.setInterval(() => setI((v) => (v + 1) % n), INTERVAL);
    return () => window.clearInterval(id);
  }, [paused, n, i]);

  if (n === 0) return null;
  const go = (d: number) => setI((v) => (v + d + n) % n);

  return (
    <section aria-label={label} className={bare ? "grid gap-5" : "container-np grid gap-5 pt-6 md:pt-8"}>
      <div
        className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-line bg-card sm:aspect-[16/10]"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onTouchStart={(e) => {
          setPaused(true);
          startX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          const s = startX.current;
          startX.current = null;
          if (s !== null) {
            const dx = e.changedTouches[0].clientX - s;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
          }
          setPaused(false);
        }}
      >
        {articles.map((a, k) => (
          <Link
            key={a.id}
            href={`/news/${a.slug}`}
            aria-hidden={k !== i}
            tabIndex={k === i ? 0 : -1}
            className={`absolute inset-0 block transition-opacity duration-700 ${k === i ? "opacity-100" : "pointer-events-none opacity-0"}`}
          >
            {a.cover_image_url ? (
              <Image src={a.cover_image_url} alt={a.cover_image_alt ?? ""} fill sizes="(max-width: 1024px) 100vw, 60vw" priority={k === 0} className="object-cover" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 to-slate-900" />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 md:p-8">
              {a.category ? <span className="inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">{a.category.name}</span> : null}
              <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.02em] text-white md:text-4xl">{a.title}</h2>
              {a.summary ? <p className="mt-2 line-clamp-2 max-w-2xl text-sm text-white/80 md:text-base">{a.summary}</p> : null}
            </div>
          </Link>
        ))}
        {n > 1 ? (
          <>
            <button type="button" aria-label="Previous story" onClick={() => go(-1)} className="absolute left-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 sm:flex">
              ‹
            </button>
            <button type="button" aria-label="Next story" onClick={() => go(1)} className="absolute right-3 top-1/2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur hover:bg-black/60 sm:flex">
              ›
            </button>
            <div className="absolute right-5 top-5 z-10 flex gap-1.5">
              {articles.map((a, k) => (
                <button key={a.id} type="button" aria-label={`Go to story ${k + 1}`} onClick={() => setI(k)} className={`h-1.5 rounded-full transition-all ${k === i ? "w-6 bg-cyan-300" : "w-1.5 bg-white/50"}`} />
              ))}
            </div>
          </>
        ) : null}
      </div>

    </section>
  );
}
