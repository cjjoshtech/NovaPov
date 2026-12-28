import type { Metadata } from "next";
import Link from "next/link";
import { JOIN_CATEGORIES } from "@/lib/join/roles";
import { SITE_PROMISE } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Join NovaPov",
  description: "Apply to contribute to NovaPov. Writers, designers, developers, community builders and presenters are welcome.",
  alternates: { canonical: "/join" },
};

async function getTopRoles(): Promise<string[]> {
  try {
    const db = createPublicClient();
    if (!db) return [];
    const { data } = await db.from("site_settings").select("value").eq("key", "join_top_roles").maybeSingle();
    return typeof data?.value === "string" ? data.value.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 5) : [];
  } catch {
    return [];
  }
}

const ACCENTS = ["from-cyan-400 to-blue-500", "from-fuchsia-400 to-purple-500", "from-emerald-400 to-teal-500", "from-amber-400 to-orange-500", "from-indigo-400 to-violet-500"];

export default async function JoinPage() {
  const top = await getTopRoles();
  return (
    <div className="container-np py-10 md:py-16">
      <section className="relative overflow-hidden rounded-3xl border border-line bg-card p-6 md:p-12">
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-bright">Join NovaPov</p>
          <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-fg text-balance md:text-5xl">{SITE_PROMISE}</h1>
          <p className="mt-5 text-base leading-7 text-fg-2 md:text-lg md:leading-8">
            NovaPov covers technology, science, culture and gaming. If you have skills that could help us do that well, tell us about yourself and the role you would like.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/join/apply" className="inline-flex min-h-12 items-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-7 text-sm font-semibold text-white shadow-[0_0_28px_-6px_rgba(0,217,255,.7)]">Apply to contribute</Link>
            <Link href="/creators/apply" className="inline-flex min-h-12 items-center rounded-full border border-line px-7 text-sm font-medium text-fg hover:border-cyan-400">Become a creator</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="read-first" className="mt-8 max-w-2xl rounded-3xl border border-cyan-400/40 bg-card p-5 md:p-6">
        <h2 id="read-first" className="text-lg font-semibold text-fg">Please read first</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-fg-2">
          <li>NovaPov is an early-stage project. It does not currently have a guaranteed salary budget.</li>
          <li>Applying does not guarantee selection, paid work, future pay, equity, shares, ownership or any other financial benefit.</li>
          <li>Contributors are not employees. Any future paid work or ownership would need a separate conversation and a clear written agreement.</li>
          <li>You must be 18 or older to apply.</li>
        </ul>
      </section>

      {top.length > 0 ? (
        <section aria-labelledby="looking" className="mt-10 max-w-2xl">
          <h2 id="looking" className="text-lg font-semibold text-fg">We&rsquo;re looking for</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {top.map((r) => (
              <li key={r} className="rounded-full bg-gradient-to-r from-cyan-400/15 to-indigo-500/15 px-4 py-2 text-sm font-medium text-fg">{r}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="areas" className="mt-12">
        <h2 id="areas" className="text-2xl font-semibold text-fg">Where you could help</h2>
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {JOIN_CATEGORIES.map((c, i) => (
            <li key={c.id} className="group relative flex flex-col overflow-hidden rounded-3xl border border-line bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-400/50">
              <span aria-hidden className={`absolute inset-x-0 top-0 h-1 bg-gradient-to-r ${ACCENTS[i % ACCENTS.length]}`} />
              <h3 className="text-lg font-semibold text-fg">{c.name}</h3>
              <p className="mt-2 text-sm leading-6 text-fg-2">{c.purpose}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {c.roles.map((r) => <li key={r} className="rounded-full border border-line px-3 py-1 text-xs text-fg-2">{r}</li>)}
              </ul>
              <Link href={`/join/apply?category=${c.id}`} className="mt-5 inline-flex min-h-11 items-center justify-center self-start rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2">
                Apply in this area
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how" className="mt-12 max-w-3xl">
        <h2 id="how" className="text-2xl font-semibold text-fg">How it works</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-3">
          {["Pick an area and fill in the short form. You do not need a CV.", "We read every application.", "If we would like to talk, we contact you the way you chose."].map((t, i) => (
            <li key={t} className="rounded-2xl border border-line bg-card p-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-sm font-bold text-white">{i + 1}</span>
              <p className="mt-3 text-sm leading-6 text-fg-2">{t}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="privacy" className="mt-12 max-w-2xl">
        <h2 id="privacy" className="text-2xl font-semibold text-fg">Your information</h2>
        <p className="mt-3 leading-7 text-fg-2">
          We collect only what we need to review your application. Only NovaPov administrators can see it, and it is never published. Applications that are not taken forward are deleted after about 6 months, and you can ask us to delete yours sooner through the <Link href="/contact" className="text-accent-bright underline underline-offset-4">Contact page</Link>. See our <Link href="/privacy" className="text-accent-bright underline underline-offset-4">Privacy page</Link> too.
        </p>
      </section>
    </div>
  );
}
