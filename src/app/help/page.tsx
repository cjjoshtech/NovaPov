import type { ReactNode } from "react";
import Link from "next/link";

export const metadata = { title: "Help Center", description: "Answers to common questions about using NovaPov." };

const LINK = "text-accent-bright underline underline-offset-4";
const FAQ: { q: string; a: ReactNode }[] = [
  { q: "Do I need an account?", a: <>You can read stories without one. An account lets you like and save stories, comment, follow topics and creators, and get your own For You page. <Link href="/signup" className={LINK}>Create an account</Link>.</> },
  { q: "How do I comment on a story?", a: "Log in, open a story that has comments turned on, and write in the comment box. You can also reply to other comments and like them. Comments that break our rules, such as insults or bad words, are blocked." },
  { q: "How do I follow a creator?", a: <>Open <Link href="/creators" className={LINK}>Creators</Link>, choose a creator and tap Follow. Their new stories appear in the section &ldquo;From creators you follow&rdquo;.</> },
  { q: "How do I become a creator?", a: <>Go to <Link href="/creators/apply" className={LINK}>Apply to become a creator</Link> and fill in the short form. The NovaPov team reviews every application. Every story a creator writes is also reviewed before it is published.</> },
  { q: "How do I change my topics?", a: <>Open <Link href="/topics" className={LINK}>Topics</Link> or go to <Link href="/settings" className={LINK}>Settings</Link>.</> },
  { q: "How do I get the NovaPov app on my phone?", a: "On Android, open the site in Chrome, tap the three dots and choose Install app. On iPhone, open it in Safari, tap Share, then Add to Home Screen. The steps are also at the bottom of the home page." },
  { q: "I saw a mistake in a story. What should I do?", a: <>Please tell us on the <Link href="/report" className={LINK}>Report a problem</Link> page. See also our <Link href="/corrections" className={LINK}>Corrections</Link> page.</> },
  { q: "How can I see the app guide again?", a: <>Tap Guide in the bottom bar, or open <Link href="/settings" className={LINK}>Settings</Link> and choose &ldquo;Show the app guide again&rdquo;.</> },
  { q: "How do I contact NovaPov?", a: <>Use the <Link href="/contact" className={LINK}>Contact</Link> page.</> },
];

export default function HelpPage() {
  return (
    <section className="container-np max-w-2xl py-10 md:py-14">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Help Center</h1>
      <p className="mt-2 text-fg-2">Quick answers. Tap a question to open it.</p>
      <div className="mt-8 space-y-3">
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-2xl border border-line bg-card px-4 py-1">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 font-medium text-fg">
              {f.q}
              <span aria-hidden className="text-fg-2 group-open:rotate-180">▾</span>
            </summary>
            <p className="pb-4 leading-7 text-fg-2">{f.a}</p>
          </details>
        ))}
      </div>
      <p className="mt-8 text-sm text-fg-2">Still stuck? <Link href="/report" className={LINK}>Send us feedback</Link>.</p>
    </section>
  );
}
