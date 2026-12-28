import type { Metadata } from "next";
import Link from "next/link";
import { ProfileForm } from "@/components/auth/ProfileForm";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { AvatarUpload } from "@/components/auth/AvatarUpload";
import { createClient } from "@/lib/supabase/server";
import { PushButton } from "@/components/pwa/PushButton";
import { getProfile, requireUser } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";

export const metadata: Metadata = {
  title: "Your account",
  robots: { index: false, follow: false },
};

// Depends on who is signed in, so it must never be pre-built or cached.
export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const ROLE_LABELS: Record<string, string> = {
  editor: "Editor",
  content_manager: "Content manager",
  analyst: "Analyst",
  automation_manager: "Automation manager",
  super_admin: "Super admin",
  owner: "Owner",
};

const MEMBER_TILES = [
  { href: "/for-you", title: "Your NovaPov Brief", note: "Stories picked for you" },
  { href: "/account/bookmarks", title: "Saved stories", note: "Read them later" },
  { href: "/account/history", title: "Reading history", note: "What you read recently" },
  { href: "/account/notifications", title: "Topics and alerts", note: "Choose what you follow" },
];

const STAFF_TILES = [
  { href: "/admin", title: "Newsroom dashboard", note: "Workflow board and stats" },
  { href: "/admin/review", title: "Review queue", note: "Approve and publish" },
  { href: "/admin/articles/new", title: "Write a story", note: "Start a new draft" },
  { href: "/admin/analytics", title: "Analytics", note: "How the site is doing" },
];

export default async function AccountPage({ searchParams }: Props) {
  const user = await requireUser("/account");
  const profile = await getProfile();
  const params = await searchParams;
  const supabase = await createClient();
  const { data: avatarRow } = await supabase.from("profiles").select("avatar_url").eq("id", user.id).maybeSingle();
  const roleLabel = profile ? ROLE_LABELS[profile.role] : undefined;
  const staff = Boolean(roleLabel);
  const name = profile?.displayName || user.email || "Member";

  return (
    <section className="container-np max-w-3xl py-10 md:py-14">
      {firstParam(params.notice) === "password-updated" ? (
        <p role="status" className="mb-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm leading-6 text-fg">
          Your password has been updated.
        </p>
      ) : null}

      <div className={staff ? "rounded-[1.75rem] bg-gradient-to-br from-cyan-400/60 via-indigo-500/50 to-fuchsia-500/50 p-px" : "rounded-[1.75rem] border border-line"}>
        <div className="relative overflow-hidden rounded-[1.7rem] bg-card p-6 md:p-8">
          {staff ? (
            <>
              <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
              <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
            </>
          ) : null}
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              {staff ? (
                <span className="rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">{roleLabel}</span>
              ) : (
                <span className="rounded-full border border-line px-3 py-1 text-xs font-medium text-fg-2">Member</span>
              )}
              {staff ? <span className="text-xs text-cyan-300">Newsroom access</span> : null}
            </div>
            <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-fg">{name}</h1>
            <p className="mt-1 break-all text-sm text-fg-2">{user.email}</p>
            <div className="mt-6">
              <AvatarUpload initialUrl={(avatarRow?.avatar_url as string | null) ?? null} name={profile?.displayName ?? user.email ?? "N"} />
            </div>
          </div>
        </div>
      </div>

      {staff ? (
        <>
          <h2 className="mt-8 text-sm font-semibold uppercase tracking-[0.14em] text-cyan-300">Newsroom</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {STAFF_TILES.map((t) => (
              <li key={t.href}>
                <Link href={t.href} className="block rounded-2xl border border-cyan-400/25 bg-gradient-to-br from-cyan-400/10 to-indigo-500/10 p-4 transition-colors hover:border-cyan-300/60">
                  <span className="block font-medium text-fg">{t.title}</span>
                  <span className="mt-1 block text-sm text-fg-2">{t.note}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <h2 className="mt-8 text-sm font-semibold uppercase tracking-[0.14em] text-fg-2">Your reading</h2>
      <ul className="mt-3 grid gap-3 sm:grid-cols-2">
        {MEMBER_TILES.map((t) => (
          <li key={t.href}>
            <Link href={t.href} className="block rounded-2xl border border-line bg-card p-4 transition-colors hover:border-accent/60">
              <span className="block font-medium text-fg">{t.title}</span>
              <span className="mt-1 block text-sm text-fg-2">{t.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-8 rounded-2xl border border-line bg-card p-4">
        <PushButton vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY} />
      </div>

      <div className="mt-6 rounded-2xl border border-line bg-card p-5">
        <h2 className="mb-4 text-lg font-semibold text-fg">Profile</h2>
        <ProfileForm displayName={profile?.displayName ?? ""} />
      </div>

      <div className="mt-6 border-t border-line pt-6">
        <SignOutButton />
      </div>
    </section>
  );
}
