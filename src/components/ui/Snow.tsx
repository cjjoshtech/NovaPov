"use client";

import { useEffect, useRef, useState } from "react";

/** Christmas snow. Only shows from 1 December to 5 January, never blocks taps, stops for people who asked their phone for less motion, and can be switched off. */
export function Snow() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [season, setSeason] = useState(false);
  const [on, setOn] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      const d = new Date();
      setSeason(d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 5));
      try { if (localStorage.getItem("novapov-snow") === "off") setOn(false); } catch { /* ignore */ }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    if (!season || !on) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let w = 0, h = 0, raf = 0, last = performance.now();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = () => {
      w = window.innerWidth; h = window.innerHeight;
      c.width = w * dpr; c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const n = w < 640 ? 45 : 90;
    const flakes = Array.from({ length: n }, () => ({ x: Math.random() * w, y: Math.random() * h, r: 1 + Math.random() * 2.4, v: 25 + Math.random() * 45, p: Math.random() * 6.28, a: 0.5 + Math.random() * 0.45 }));
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!document.hidden) {
        ctx.clearRect(0, 0, w, h);
        ctx.shadowColor = "rgba(120,160,255,0.7)";
        ctx.shadowBlur = 3;
        for (const f of flakes) {
          f.y += f.v * dt;
          f.p += dt;
          f.x += Math.sin(f.p) * 12 * dt;
          if (f.y > h + 6) { f.y = -6; f.x = Math.random() * w; }
          ctx.globalAlpha = f.a;
          ctx.fillStyle = "#fff";
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r, 0, 6.2832);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    window.addEventListener("resize", size);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", size); };
  }, [season, on]);

  if (!season) return null;
  return (
    <>
      {on ? <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 h-full w-full" /> : null}
      <button
        type="button"
        aria-pressed={on}
        aria-label={on ? "Turn the snow off" : "Turn the snow on"}
        onClick={() => { const v = !on; setOn(v); try { localStorage.setItem("novapov-snow", v ? "on" : "off"); } catch { /* ignore */ } }}
        className="fixed bottom-[5.5rem] left-3 z-[45] md:bottom-3 inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-bg-2/90 text-lg text-fg backdrop-blur"
      >
        <span aria-hidden>{on ? "❄" : "·"}</span>
      </button>
    </>
  );
}
