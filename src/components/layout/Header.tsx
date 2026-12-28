import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { HeaderAuth } from "@/components/layout/HeaderAuth";
import { SectionNav } from "@/components/layout/SectionNav";
import { NotificationBell } from "@/components/layout/NotificationBell";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { XIcon } from "@/components/ui/Icons";
import { BigTechMenu } from "@/components/layout/BigTechMenu";
import { getBigTechCompanies, getCategories } from "@/lib/news/queries";
import { getNavSize } from "@/lib/settings";
import { PRIMARY_NAV, SOCIAL_LINKS } from "@/lib/site";

export async function Header() {
  const [categories, companies, navSize] = await Promise.all([getCategories(), getBigTechCompanies(), getNavSize()]);
  const textCls = navSize === "large" ? "text-sm" : navSize === "medium" ? "text-[0.8125rem]" : "text-xs";
  const itemCls = `relative inline-flex min-h-10 items-center rounded-full px-3 ${textCls} font-medium text-fg-2 transition-colors hover:text-fg after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded-full after:bg-gradient-to-r after:from-cyan-400 after:to-indigo-500 after:transition-transform hover:after:scale-x-100`;
  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-bg/85 shadow-[0_8px_30px_-18px_rgba(0,217,255,.35)] backdrop-blur-xl supports-[backdrop-filter]:bg-bg/70">
      <div aria-hidden className="h-0.5 bg-gradient-to-r from-cyan-400 via-indigo-500 to-fuchsia-500" />
      <div className="container-np flex h-16 items-center justify-between gap-3">
        <Logo />

        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {PRIMARY_NAV.slice(0, 6).map((item) =>
              item.label === "Big Tech" ? (
                <BigTechMenu key={item.label} companies={companies} className={itemCls} />
              ) : (
                <li key={item.label}>
                  <Link href={item.href} className={itemCls}>
                    {item.label}
                  </Link>
                </li>
              ),
            )}
            <li className="relative">
              <details className="group">
                <summary className={`${itemCls} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}>More</summary>
                <ul className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-line bg-bg p-2 shadow-xl">
                  {PRIMARY_NAV.slice(6).map((item) => (
                    <li key={item.label}>
                      <Link href={item.href} className="block rounded-xl px-3 py-2 text-sm font-medium text-fg-2 transition-all hover:translate-x-0.5 hover:bg-line/40 hover:text-fg">
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <NotificationBell />
          <ThemeToggle />
          <a
            href={SOCIAL_LINKS[0].href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="NovaPov on X"
            className="hidden min-h-10 items-center rounded-full px-3 text-sm font-medium text-fg-2 transition-colors hover:text-fg sm:inline-flex"
          >
            <XIcon className="h-4 w-4" />
          </a>
          <HeaderAuth categories={categories} />
        </div>
      </div>
      <nav aria-label="Sections" className="hidden border-t border-line/60 md:block">
        <SectionNav categories={categories} />
      </nav>
    </header>
  );
}
