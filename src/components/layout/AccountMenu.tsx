"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/lib/auth/actions";
import { ROUTES } from "@/lib/site";
import type { AppRole } from "@/lib/auth/session";

const STAFF_ROLES: readonly AppRole[] = ["editor", "content_manager", "analyst", "automation_manager", "super_admin", "owner"];

export function AccountMenu({
  displayName,
  email,
  role,
  avatarUrl = null,
}: {
  displayName: string | null;
  email: string | null;
  role: AppRole;
  avatarUrl?: string | null;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const initial = (displayName ?? email ?? "A").trim().charAt(0).toUpperCase() || "A";
  const isStaff = STAFF_ROLES.includes(role);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (e: PointerEvent) => {
      const t = e.target as Node;
      if (panelRef.current?.contains(t) || buttonRef.current?.contains(t)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-11 min-w-11 items-center gap-2 rounded-full border border-line bg-elevated/60 px-2.5 text-sm font-medium text-fg transition-colors hover:border-fg-2/50"
      >
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" aria-hidden="true" width={28} height={28} className="h-7 w-7 rounded-full object-cover" />
        ) : (
          <span aria-hidden="true" className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
            {initial}
          </span>
        )}
        <span className="hidden max-w-28 truncate sm:inline">{displayName ?? "Account"}</span>
      </button>
      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        className="absolute right-0 top-full z-50 mt-2 w-60 rounded-2xl border border-line bg-bg-2 p-2 shadow-[0_24px_48px_-24px_rgba(0,0,0,0.8)]"
      >
        <p className="truncate px-3 pb-1 pt-2 text-sm font-medium text-fg">{displayName ?? "Your account"}</p>
        {email ? <p className="truncate px-3 pb-2 text-xs text-fg-2">{email}</p> : null}
        <nav aria-label="Account">
          <ul className="flex flex-col">
            <li>
              <Link href={ROUTES.saved} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm text-fg hover:bg-elevated/60">
                Saved stories
              </Link>
            </li>
            <li>
              <Link href={ROUTES.account} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm text-fg hover:bg-elevated/60">
                Account
              </Link>
            </li>
            {isStaff ? (
              <li>
                <Link href={ROUTES.admin} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-xl px-3 text-sm text-fg hover:bg-elevated/60">
                  Admin
                </Link>
              </li>
            ) : null}
          </ul>
        </nav>
        <form action={signOut} onSubmit={() => window.setTimeout(() => window.dispatchEvent(new Event("novapov-auth")), 1200)} className="mt-1 border-t border-line pt-1">
          <button type="submit" className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm text-fg hover:bg-elevated/60">
            Log out
          </button>
        </form>
      </div>
    </div>
  );
}
