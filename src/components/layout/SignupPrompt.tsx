"use client";
import { fetchCreatorStatus } from "@/lib/client/creator-status";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LogoMark } from "@/components/ui/Logo";
import { ROUTES } from "@/lib/site";

const KEY = "novapov-signup-dismissed";
const HIDE_MS = 3 * 24 * 60 * 60 * 1000;
const SKIP = ["/login", "/register", "/admin", "/creator", "/auth", "/forgot", "/reset"];

/** Invites visitors without an account to sign up. Never shown to signed-in people. */
export function SignupPrompt() {
  const path = usePathname() ?? "/";
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (SKIP.some((p) => path === p || path.startsWith(`${p}/`))) return;
    if (!/^\/news\/[^/]+\/?$/.test(path)) return; // only while someone is reading a story
    let dead = false;
    const t = window.setTimeout(async () => {
      try {
        const last = Number(localStorage.getItem(KEY) ?? "0");
        if (last && Date.now() - last < HIDE_MS) return;
      } catch {}
      try {
        const r = await fetchCreatorStatus();
        const d = (await r.json()) as { uid?: string };
        if (!dead && !d.uid) setOpen(true);
      } catch {}
    }, 12000);
    return () => { dead = true; window.clearTimeout(t); };
  }, [path]);

  if (!open) return null;
  const close = () => {
    try { localStorage.setItem(KEY, String(Date.now())); } catch {}
    setOpen(false);
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-4 md:items-center" onClick={close}>
      <div role="dialog" aria-modal="true" aria-labelledby="su-title" onClick={(e) => e.stopPropagation()} className="relative w-full max-w-sm rounded-3xl border border-line bg-bg-2 p-6 text-center shadow-2xl">
        <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-fg-2 hover:text-fg">✕</button>
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#0B1020] text-white"><LogoMark className="h-10 w-10" /></div>
        <p className="mt-3 text-lg font-semibold tracking-[-0.02em] text-fg">NovaPov</p>
        <h2 id="su-title" className="mt-4 text-2xl font-semibold tracking-[-0.02em] text-fg">Create your free account</h2>
        <p className="mt-2 text-sm text-fg-2">Get a For You feed, save stories, like and comment, and follow your favourite creators. It is free and takes a minute.</p>
        <Link href={ROUTES.getStarted} onClick={close} className="mt-5 flex min-h-12 items-center justify-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 text-base font-semibold text-white">Create account</Link>
        <Link href={ROUTES.login} onClick={close} className="mt-3 flex min-h-12 items-center justify-center rounded-full border border-line text-base font-medium text-fg">Sign in</Link>
        <button type="button" onClick={close} className="mt-3 min-h-10 text-sm text-fg-2 underline underline-offset-4">Not now</button>
      </div>
    </div>
  );
}
