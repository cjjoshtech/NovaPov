import type { Metadata } from "next";
import Link from "next/link";
import { createPublicClient } from "@/lib/supabase/public";
import { formatDate } from "@/lib/news/format";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Corrections",
  description: "How NovaPov corrects mistakes, and the corrections we have published.",
  alternates: { canonical: "/corrections" },
};

type Row = { slug: string; title: string; kind: "news" | "article"; correction_note: string; corrected_at: string | null };

async function getCorrections(): Promise<Row[]> {
  try {
    const db = createPublicClient();
    if (!db) return [];
    const { data } = await db
      .from("articles")
      .select("slug, title, kind, correction_note, corrected_at")
      .eq("status", "published")
      .not("correction_note", "is", null)
      .order("corrected_at", { ascending: false })
      .limit(100);
    return ((data ?? []) as Row[]).filter((r) => r.correction_note && r.correction_note.trim());
  } catch {
    return [];
  }
}

export default async function CorrectionsPage() {
  const rows = await getCorrections();
  return (
    <article aria-labelledby="page-title" className="container-np py-14 md:py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-medium uppercase tracking-[0.18em] text-accent-bright">Corrections</p>
        <h1 id="page-title" className="mt-3 text-h2 font-semibold text-fg text-balance">When we get something wrong.</h1>
        <p className="mt-5 text-base leading-7 text-fg-2 md:text-lg md:leading-8">
          We aim to be accurate, and we will sometimes make mistakes. When that happens, we fix the story and say what changed.
        </p>

        <section className="mt-10">
          <h2 className="text-xl font-semibold text-fg">How corrections work</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 leading-7 text-fg-2">
            <li>The story is corrected, and a note at the top says what was changed and when.</li>
            <li>The correction is also listed on this page.</li>
            <li>We do not quietly change a fact without saying so.</li>
          </ul>
        </section>

        <section className="mt-10">
          <h2 className="text-xl font-semibold text-fg">Found a mistake?</h2>
          <p className="mt-3 leading-7 text-fg-2">
            Please tell us the story and what you think is wrong. You can use <Link href="/report" className="text-accent-bright underline underline-offset-4">Report a problem</Link> (you can attach a screenshot) or the <Link href="/contact" className="text-accent-bright underline underline-offset-4">Contact page</Link>.
          </p>
        </section>

        <section className="mt-10" aria-labelledby="list">
          <h2 id="list" className="text-xl font-semibold text-fg">Published corrections</h2>
          {rows.length === 0 ? (
            <p className="mt-3 leading-7 text-fg-2">No corrections have been published yet.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {rows.map((r) => (
                <li key={r.slug} className="rounded-2xl border border-line bg-card p-4">
                  <p className="font-medium text-fg">
                    <Link href={`/${r.kind === "article" ? "articles" : "news"}/${r.slug}`} className="underline-offset-4 hover:underline">{r.title}</Link>
                  </p>
                  {r.corrected_at ? <p className="mt-1 text-xs text-fg-2">{formatDate(r.corrected_at)}</p> : null}
                  <p className="mt-2 text-sm leading-6 text-fg-2">{r.correction_note}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </article>
  );
}
