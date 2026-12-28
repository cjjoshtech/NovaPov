"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Popup = { id: string; title: string; message: string; button_label: string; button_url: string; interval_minutes: number };

const SKIP = ["/join", "/admin", "/login", "/register", "/forgot-password", "/reset-password"];

/** A small card that comes back every few minutes, as set in Admin > Pop-ups. */
export function PopupHost() {
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  const [popup, setPopup] = useState<Popup | null>(null);
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(0);

  useEffect(() => {
    pathRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    let alive = true;
    fetch("/api/popup", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { popup: Popup | null }) => {
        if (alive) setPopup(d.popup);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!popup) return;
    const key = `novapov-popup-${popup.id}`;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const readNext = () => {
      try {
        return Number(localStorage.getItem(key)) || 0;
      } catch {
        return 0;
      }
    };
    const applied = () => {
      try {
        return localStorage.getItem("novapov-applied") === "1";
      } catch {
        return false;
      }
    };
    function schedule(ms: number) {
      timer = setTimeout(tick, ms);
    }
    function tick() {
      if (popup && popup.button_url.startsWith("/join") && applied()) return;
      const wait = readNext() - Date.now();
      if (wait > 0) return schedule(wait);
      if (SKIP.some((s) => pathRef.current.startsWith(s))) return schedule(30000);
      setOpen(true);
    }
    const first = readNext() - Date.now();
    schedule(first > 0 ? first : 60000);
    return () => clearTimeout(timer);
  }, [popup, round]);

  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  });

  function done() {
    try {
      if (popup) localStorage.setItem(`novapov-popup-${popup.id}`, String(Date.now() + 3650 * 86400000));
    } catch {
      /* ignore */
    }
    setOpen(false);
  }

  function dismiss() {
    if (popup) {
      try {
        localStorage.setItem(`novapov-popup-${popup.id}`, String(Date.now() + popup.interval_minutes * 60000));
      } catch {
        /* ignore */
      }
    }
    setOpen(false);
    setRound((n) => n + 1);
  }

  if (!popup || !open) return null;
  return (
    <div
      role="dialog"
      aria-label={popup.title}
      className="fixed inset-x-3 bottom-3 z-[55] rounded-2xl border border-line bg-bg-2 p-5 shadow-2xl sm:left-auto sm:right-4 sm:max-w-sm"
    >
      <button type="button" onClick={dismiss} aria-label="Close" className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full text-xl text-fg-2 hover:text-fg">
        ×
      </button>
      <p className="pr-8 text-lg font-semibold text-fg">{popup.title}</p>
      <p className="mt-2 text-sm leading-6 text-fg-2">{popup.message}</p>
      <div className="mt-4 flex items-center gap-3">
        {popup.button_label && popup.button_url ? (
          popup.button_url.startsWith("/") ? (
            <Link href={popup.button_url} onClick={done} className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2">
              {popup.button_label}
            </Link>
          ) : (
            <a href={popup.button_url} target="_blank" rel="noopener noreferrer" onClick={done} className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2">
              {popup.button_label}
            </a>
          )
        ) : null}
        <button type="button" onClick={dismiss} className="min-h-11 text-sm text-fg-2 underline underline-offset-4 hover:text-fg">
          Not now
        </button>
      </div>
    </div>
  );
}
