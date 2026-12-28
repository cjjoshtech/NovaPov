"use client";

import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { CloseIcon, MenuIcon } from "@/components/ui/Icons";
import { PRIMARY_NAV, ROUTES, SOCIAL_LINKS } from "@/lib/site";
import { SocialIcon } from "@/components/layout/SocialIcon";
import { childrenOf, mainCategories } from "@/lib/news/categories";
import { signOut } from "@/lib/auth/actions";
import type { Category } from "@/lib/news/types";
import { ChevronDownIcon } from "@/components/ui/Icons";

export function MobileMenu({ signedIn, isStaff, categories = [] }: { signedIn: boolean; isStaff: boolean; categories?: Category[] }) {
  const [open, setOpen] = useState(false);
  const mounted = useSyncExternalStore(() => () => {}, () => true, () => false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback((returnFocus = false) => {
    setOpen(false);
    if (returnFocus) buttonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    // Close if the viewport grows into the desktop layout.
    const media = window.matchMedia("(min-width: 1024px)");
    const onMedia = () => media.matches && close();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("[data-drawer-close]")?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !panelRef.current) return;
      const f = Array.from(panelRef.current.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),summary"));
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", trap);
    document.addEventListener("keydown", onKeyDown);
    media.addEventListener("change", onMedia);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", trap);
      document.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", onMedia);
    };
  }, [open, close]);

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Open menu"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-elevated/60 text-fg transition-colors hover:border-fg-2/50 xl:hidden"
      >
        <MenuIcon className="h-5 w-5" />
      </button>

      {mounted
        ? createPortal(
            <div className={`fixed inset-0 z-[100] xl:hidden ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
              <div
                data-testid="drawer-backdrop"
                onClick={() => close(true)}
                className={`absolute inset-0 bg-black/55 transition-opacity duration-300 ${open ? "opacity-100" : "opacity-0"}`}
              />
              <div
                ref={panelRef}
                id={panelId}
                role="dialog"
                aria-modal="true"
                aria-label="Menu"
                inert={!open}
                data-open={open}
                className={`absolute inset-y-0 right-0 flex w-[min(88vw,380px)] flex-col overflow-y-auto border-l border-line bg-bg-2 shadow-[-24px_0_48px_-24px_rgba(0,0,0,0.8)] transition-transform duration-300 ease-out ${open ? "translate-x-0" : "translate-x-full"}`}
              >
                <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-5">
                  <span className="text-sm font-semibold uppercase tracking-wide text-fg-2">Menu</span>
                  <button type="button" data-drawer-close aria-label="Close menu" onClick={() => close(true)} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-fg hover:border-fg-2/50">
                    <CloseIcon className="h-5 w-5" />
                  </button>
                </div>
        <nav aria-label="Mobile" className="px-5 py-4">
          <ul className="flex flex-col">
            {PRIMARY_NAV.map((item) => (
              <li key={item.label} className="border-b border-line/70 last:border-b-0">
                <Link
                  href={item.href}
                  onClick={() => close()}
                  className="flex min-h-12 items-center justify-between text-lg font-medium text-fg"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          {mainCategories(categories).map((m) => (
            <details key={m.id} className="group border-b border-line/70">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between text-lg font-medium text-fg [&::-webkit-details-marker]:hidden">
                {m.name} <ChevronDownIcon className="h-5 w-5 transition-transform group-open:rotate-180" />
              </summary>
              <ul className="mb-3 grid grid-cols-2 gap-2">
                <li className="col-span-2">
                  <Link href={`/categories/${m.slug}`} onClick={() => close()} className="flex min-h-10 items-center rounded-lg border border-accent/60 px-3 text-sm font-semibold text-fg">
                    All {m.name}
                  </Link>
                </li>
                {childrenOf(categories, m.id).map((c) => (
                  <li key={c.id}>
                    <Link href={`/categories/${c.slug}`} onClick={() => close()} className="flex min-h-10 items-center rounded-lg border border-line px-3 text-sm text-fg">
                      {c.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          ))}
          {signedIn ? (
            <ul className="mt-5 flex flex-col border-t border-line pt-2">
              <li>
                <Link href="/account/bookmarks" onClick={() => close()} className="flex min-h-12 items-center text-lg font-medium text-fg">
                  Saved stories
                </Link>
              </li>
              <li>
                <Link href="/account" onClick={() => close()} className="flex min-h-12 items-center text-lg font-medium text-fg">
                  Account
                </Link>
              </li>
              {isStaff ? (
                <li>
                  <Link href="/admin" onClick={() => close()} className="flex min-h-12 items-center text-lg font-medium text-fg">
                    Admin
                  </Link>
                </li>
              ) : null}
              <li className="mt-3">
                <form action={signOut} onSubmit={() => window.setTimeout(() => window.dispatchEvent(new Event("novapov-auth")), 1200)}>
                  <button type="submit" className="inline-flex min-h-12 w-full items-center justify-center rounded-full border border-line px-5 text-lg font-medium text-fg">
                    Log out
                  </button>
                </form>
              </li>
            </ul>
          ) : (
            <>
              <Link
                href={ROUTES.login}
                onClick={() => close()}
                className="mt-5 flex min-h-12 items-center justify-center rounded-full border border-line px-5 text-lg font-medium text-fg"
              >
                Log in
              </Link>
              <Link
                href={ROUTES.getStarted}
                onClick={() => close()}
                className="mt-3 flex min-h-12 items-center justify-center rounded-full bg-accent px-5 text-lg font-medium text-white hover:bg-accent-2"
              >
                Sign up
              </Link>
            </>
          )}
          <section aria-labelledby="follow-novapov" className="mt-6 border-t border-line pt-4">
            <h2 id="follow-novapov" className="text-sm font-semibold uppercase tracking-wide text-fg-2">Follow NovaPov</h2>
            <ul className="mt-3 flex flex-wrap gap-3">
              {SOCIAL_LINKS.map((sl) => (
                <li key={sl.label}>
                  <a href={sl.href} target="_blank" rel="noopener noreferrer" aria-label={`NovaPov on ${sl.label} (opens in a new tab)`} className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-fg-2 transition-colors hover:border-accent hover:text-fg active:scale-95">
                    <SocialIcon name={sl.label} className="h-5 w-5" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </nav>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}
