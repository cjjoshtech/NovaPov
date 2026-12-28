import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { BrandBanner } from "@/components/ui/BrandBanner";
import { InstallSection } from "@/components/pwa/InstallPrompt";
import { ROUTES, SITE_NAME, SOCIAL_LINKS } from "@/lib/site";
import { SocialIcon } from "@/components/layout/SocialIcon";
import { NewsletterForm } from "@/components/sections/NewsletterForm";

export function Footer() {
  const columns = [
    {
      heading: "Sections",
      links: [
        { label: "Technology", href: "/categories/technology" },
        { label: "Science", href: "/categories/science" },
        { label: "Culture", href: "/categories/culture" },
        { label: "Gaming", href: "/categories/gaming" },
      ],
    },
    {
      heading: "Explore",
      links: [
        { label: "Your NovaPov Brief", href: "/brief" },
        { label: "Companies", href: "/companies" },
        { label: "People", href: "/people" },
        { label: "Creators", href: "/creators" },
        { label: "Recap of the Week", href: "/recap" },
        { label: "Videos", href: "/videos" },
      ],
    },
    {
      heading: "NovaPov",
      links: [
        { label: "About", href: ROUTES.about },
        { label: "Editorial Standards", href: ROUTES.editorialStandards },
        { label: "How we report", href: "/how-we-report" },
        { label: "Corrections", href: "/corrections" },
        { label: "Help Center", href: "/help" },
        { label: "Settings", href: "/settings" },
        { label: "Report a problem", href: "/report" },
        { label: "Contact", href: ROUTES.contact },
        { label: "Join NovaPov", href: "/join" },
        { label: "Links", href: "/links" },
      ],
    },
    {
      heading: "Account & legal",
      links: [
        { label: "Account", href: ROUTES.account },
        { label: "Saved stories", href: ROUTES.saved },
        { label: "Privacy", href: ROUTES.privacy },
        { label: "Terms", href: ROUTES.terms },
      ],
    },
  ] as const;

  const year = new Date().getFullYear();
  return (
    <footer className="relative border-t border-line bg-bg-2">
      <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent" />
      <InstallSection />
      <div className="container-np py-14 md:py-16">
        <div className="relative mb-12 overflow-hidden rounded-3xl border border-line bg-card p-6 md:p-8">
          <div aria-hidden className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-cyan-400/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-20 left-10 h-52 w-52 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-2xl font-semibold tracking-[-0.02em] text-fg md:text-3xl">Understand the world. Faster.</p>
              <p className="mt-1 text-sm text-fg-2">Short, checked stories on technology, science, culture and gaming.</p>
            </div>
            <Link href="/join" className="inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-6 text-sm font-semibold text-white transition-transform hover:scale-[1.03]">
              Join NovaPov
            </Link>
          </div>
        </div>

        <div id="newsletter" className="mb-12 rounded-3xl border border-line bg-card p-6 md:p-8">
          <h2 className="text-xl font-semibold text-fg md:text-2xl">Get NovaPov by email</h2>
          <p className="mt-1 text-sm text-fg-2">Short updates when new stories are published. We send a confirmation link first, and you can unsubscribe at any time.</p>
          <div className="mt-5 max-w-xl"><NewsletterForm /></div>
          <p className="mt-4 text-sm text-fg-2">Signed up but no confirmation email arrived? Enter your email again and we&apos;ll send a new link.</p>
        </div>

        <div className="grid gap-12 lg:grid-cols-[1fr_2.4fr] lg:gap-16">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-5 text-sm leading-6 text-fg-2">
              {SITE_NAME} brings you news on technology, science, culture and gaming,
              written to help you understand what matters.
            </p>
            <ul className="mt-5 flex flex-wrap gap-2">
              {SOCIAL_LINKS.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.label === "WhatsApp" ? "Join the NovaPov WhatsApp channel" : `Follow NovaPov on ${s.label}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line text-fg-2 transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:text-fg hover:shadow-[0_0_20px_-4px_rgba(0,217,255,.6)]"
                  >
                    <SocialIcon name={s.label} className="h-5 w-5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            {columns.map((column) => (
              <div key={column.heading}>
                <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-cyan-300">
                  {column.heading}
                </h2>
                <ul className="mt-4 space-y-1">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      <Link
                        href={link.href}
                        className="inline-flex min-h-9 items-center text-sm text-fg-2 transition-all hover:translate-x-1 hover:text-fg"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-line pt-6 text-sm text-fg-2 sm:flex-row sm:items-center sm:justify-between">
          <p>
            &copy; {year} {SITE_NAME}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a href="#main" className="inline-flex min-h-9 items-center rounded-full border border-line px-4 text-xs font-medium text-fg hover:border-cyan-400">
              Back to top ↑
            </a>
          </div>
        </div>
      </div>
      <div className="container-np pb-8">
        <BrandBanner />
      </div>
    </footer>
  );
}
