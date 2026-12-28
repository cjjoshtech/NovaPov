"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { AccountMenu } from "@/components/layout/AccountMenu";
import { MobileMenu } from "@/components/layout/MobileMenu";
import { ROUTES } from "@/lib/site";
import type { AppRole } from "@/lib/auth/session";
import type { Category } from "@/lib/news/types";

type Me = { signedIn: boolean; displayName: string | null; email: string | null; role: AppRole; avatarUrl: string | null };

// The last known account is remembered in the browser so the menu shows instantly, then refreshed in the background.
const KEY = "novapov-me";
const subscribeMe = (cb: () => void) => {
  window.addEventListener("novapov-me", cb);
  return () => window.removeEventListener("novapov-me", cb);
};
const readMe = () => {
  try { return localStorage.getItem(KEY); } catch { return null; }
};
const readNothing = () => null;
function remember(me: Me) {
  try {
    if (me.signedIn) localStorage.setItem(KEY, JSON.stringify(me));
    else localStorage.removeItem(KEY);
  } catch { /* storage can be unavailable */ }
  window.dispatchEvent(new Event("novapov-me"));
}

/** Login buttons or account menu. Loaded after the page so the page itself can be cached. */
export function HeaderAuth({ categories = [] }: { categories?: Category[] }) {
  const pathname = usePathname();
  const cached = useSyncExternalStore(subscribeMe, readMe, readNothing);
  const me = useMemo<Me | null>(() => { try { return cached ? (JSON.parse(cached) as Me) : null; } catch { return null; } }, [cached]);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const bump = () => setTick((n) => n + 1);
    window.addEventListener("novapov-auth", bump);
    window.addEventListener("focus", bump);
    return () => {
      window.removeEventListener("novapov-auth", bump);
      window.removeEventListener("focus", bump);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: Me) => {
        if (alive) remember(data);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [pathname, tick]);

  const signedIn = !!me?.signedIn;
  return (
    <>
      {signedIn && me ? (
        <AccountMenu displayName={me.displayName} email={me.email} role={me.role} avatarUrl={me.avatarUrl} />
      ) : (
        <>
          <Link
            href={ROUTES.login}
            className="hidden min-h-10 items-center rounded-full px-4 text-sm font-medium text-fg-2 transition-colors hover:text-fg sm:inline-flex"
          >
            Log in
          </Link>
          <Link
            href={ROUTES.getStarted}
            className="hidden min-h-10 items-center rounded-full bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-2 sm:inline-flex"
          >
            Sign up
          </Link>
        </>
      )}
      <MobileMenu categories={categories} signedIn={signedIn} isStaff={signedIn && !!me && me.role !== "user"} />
    </>
  );
}
