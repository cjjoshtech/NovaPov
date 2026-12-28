"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { AppRole } from "@/lib/auth/session";
import { PanelBrand } from "@/components/layout/PanelBrand";
import { AdminSearch } from "@/components/admin/AdminSearch";

type L = { href: string; label: string };

export function AdminNav({ role }: { role: AppRole }) {
  const pathname = usePathname() ?? "";
  const isAdmin = role === "owner" || role === "super_admin";
  const groups: { title: string; links: L[] }[] = [
    {
      title: "Newsroom",
      links: [
        { href: "/admin", label: "Dashboard" },
        { href: "/admin/review", label: "Review queue" },
        { href: "/admin/articles", label: "Stories" },
        { href: "/admin/articles/new", label: "New story" },
        { href: "/admin/video-maker", label: "Video maker" },
        { href: "/admin/comments", label: "Comments" },
        { href: "/admin/briefs", label: "Briefs" },
        { href: "/admin/entities", label: "Companies & people" },
        ...(isAdmin ? [{ href: "/admin/categories", label: "Categories" }] : []),
      ],
    },
    {
      title: "Tools",
      links: [
        { href: "/admin/sources", label: "Sources" },
        { href: "/admin/ai", label: "AI assistant" },
        { href: "/admin/media", label: "Media" },
        { href: "/admin/library", label: "Video library" },
        { href: "/admin/distribution", label: "Distribution" },
      ],
    },
    ...(isAdmin
      ? [
          {
            title: "Audience",
            links: [
              { href: "/admin/analytics", label: "Analytics" },
              { href: "/admin/reactions", label: "Likes" },
              { href: "/admin/feedback", label: "Feedback" },
              { href: "/admin/messages", label: "Messages" },
              { href: "/admin/applications", label: "Applications" },
              { href: "/admin/newsletter", label: "Newsletter" },
              { href: "/admin/push", label: "Alerts" },
              { href: "/admin/users", label: "People" },
              { href: "/admin/creators", label: "Creators" },
              { href: "/admin/creator-applications", label: "Creator applications" },
            ],
          },
          {
            title: "Site",
            links: [
              { href: "/admin/ads", label: "Ads" },
              { href: "/admin/popups", label: "Pop-ups" },
              { href: "/admin/links", label: "Link page" },
              { href: "/admin/api-access", label: "API access" },
              { href: "/admin/system", label: "System health" },
              { href: "/admin/activity", label: "Activity log" },
              { href: "/admin/settings", label: "Settings" },
            ],
          },
        ]
      : []),
    { title: "", links: [{ href: "/news", label: "View site" }] },
  ];
  const all = groups.flatMap((g) => g.links);
  const active = all
    .filter((l) => pathname === l.href || (l.href !== "/news" && pathname.startsWith(l.href + "/")))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const roleLabel = String(role).replace(/_/g, " ");

  return (
    <>
      <nav aria-label="Admin" className="mb-6 overflow-x-auto rounded-3xl border border-line bg-card lg:hidden">
        <div className="flex items-center justify-between gap-3 px-4 pt-3">
          <PanelBrand title="NovaPov" sub="Control Center" />
          <span className="np-chip"><i className="np-dot" />{roleLabel}</span>
        </div>
        <div className="px-3 pt-3"><AdminSearch links={all} /></div>
        <details className="group px-3 pb-3 pt-3">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-full border border-line px-4 text-sm font-medium text-fg [&::-webkit-details-marker]:hidden">
            <span>{all.find((l) => l.href === active)?.label ?? "Pages"}</span>
            <span aria-hidden className="text-fg-2 transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto overscroll-contain rounded-2xl border border-line bg-card p-2">
          {all.map((l) => (
            <li key={l.href} className="shrink-0">
              <Link href={l.href} aria-current={active === l.href ? "page" : undefined} className={`inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium ${active === l.href ? "border-transparent bg-gradient-to-r from-cyan-400 to-indigo-500 text-white shadow-[0_0_18px_-6px_rgba(0,217,255,.9)]" : "border-line text-fg-2 hover:text-fg"}`}>
                {l.label}
              </Link>
            </li>
          ))}
          </ul>
        </details>
      </nav>
      <aside aria-label="Admin" className="sticky top-24 hidden max-h-[calc(100vh-7rem)] self-start overflow-y-auto rounded-3xl border border-line bg-card p-3 lg:block">
        <div className="px-2 pb-3 pt-2">
          <PanelBrand title="NovaPov" sub="Control Center" />
          <p className="mt-3"><span className="np-chip"><i className="np-dot" />{roleLabel}</span></p>
        </div>
        <div className="mx-2 mb-2 h-px bg-gradient-to-r from-cyan-400/50 via-indigo-400/30 to-transparent" />
        <div className="mx-2 mb-4"><AdminSearch links={all} /></div>
        {groups.map((g, gi) => (
          <div key={g.title || gi} className={gi > 0 ? "mt-4" : ""}>
            {g.title ? <p className="px-3 pb-1 text-[0.6875rem] font-semibold uppercase tracking-[0.16em] text-fg-2/70">{g.title}</p> : null}
            <ul className="space-y-0.5">
              {g.links.map((l) => {
                const on = active === l.href;
                return (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      aria-current={on ? "page" : undefined}
                      className={`flex min-h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium ${on ? "bg-gradient-to-r from-cyan-400/20 to-indigo-500/15 text-fg shadow-[inset_2px_0_0_#00D9FF,0_0_24px_-12px_rgba(0,217,255,.8)]" : "text-fg-2 hover:bg-white/5 hover:text-fg"}`}
                    >
                      <i aria-hidden className={`h-1.5 w-1.5 shrink-0 rounded-full ${on ? "bg-cyan-300 shadow-[0_0_8px_2px_rgba(0,217,255,.7)]" : "bg-fg-2/40"}`} />
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </aside>
    </>
  );
}
