import { storyPath } from "@/lib/news/paths";
import Link from "next/link";
import { formatDate } from "@/lib/news/format";
import type { ArticleSummary, Category } from "@/lib/news/types";

const href = (a: ArticleSummary) => storyPath(a.kind, a.slug);

function Meta({ a }: { a: ArticleSummary }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-2">
      {a.category ? <span className="font-medium uppercase tracking-[0.12em] text-accent-bright">{a.category.name}</span> : null}
      {a.published_at ? <time dateTime={a.published_at}>{formatDate(a.published_at)}</time> : null}
      {a.reading_minutes ? <span>{a.reading_minutes} min read</span> : null}
    </div>
  );
}

function Heading({ id, eyebrow, title, note }: { id: string; eyebrow: string; title: string; note?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent-bright">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-fg md:text-3xl">{title}</h2>
      {note ? <p className="mt-2 text-sm text-fg-2 md:text-base">{note}</p> : null}
    </div>
  );
}

export function DailyBrief({ articles }: { articles: ArticleSummary[] }) {
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="daily-brief" className="container-np mt-12 md:mt-16">
      <Heading id="daily-brief" eyebrow="The Daily Brief" title="The stories to know today." note="The most important stories, in one place." />
      <ol className="mt-6 divide-y divide-line rounded-2xl border border-line bg-card">
        {articles.map((a, i) => (
          <li key={a.id} className="flex gap-4 p-4 md:p-6">
            <span aria-hidden="true" className="w-6 shrink-0 text-lg font-semibold tabular-nums text-muted md:w-8 md:text-2xl">{i + 1}</span>
            <div className="min-w-0">
              <Meta a={a} />
              <h3 className="mt-2 text-lg font-semibold leading-snug text-fg md:text-xl">
                <Link href={href(a)} className="transition-colors hover:text-accent-bright hover:underline underline-offset-4">{a.title}</Link>
              </h3>
              {a.summary ? <p className="mt-2 text-sm leading-6 text-fg-2 md:text-base md:leading-7">{a.summary}</p> : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

const PERSPECTIVES: Record<string, { color: string; blurb: string }> = {
  technology: { color: "#3B82F6", blurb: "Artificial intelligence, consumer technology, software, cybersecurity and emerging innovations." },
  science: { color: "#10B981", blurb: "Discoveries, space, research, the environment and health-related research." },
  culture: { color: "#F59E0B", blurb: "Entertainment, internet culture, creative industries, digital communities and cultural trends." },
  gaming: { color: "#A855F7", blurb: "Video games, gaming technology, studios, industry developments and gaming culture." },
};

export function ExploreByPerspective({ categories }: { categories: Category[] }) {
  const items = categories.filter((c) => PERSPECTIVES[c.slug]);
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="explore" className="container-np mt-12 md:mt-16">
      <Heading id="explore" eyebrow="Explore by perspective" title="Pick a lens." />
      <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((c) => (
          <li key={c.id}>
            <Link
              href={`/categories/${c.slug}`}
              style={{ borderTopColor: PERSPECTIVES[c.slug].color }}
              className="flex h-full flex-col rounded-2xl border border-line border-t-4 bg-card p-5 transition-colors hover:bg-elevated"
            >
              <span className="text-lg font-semibold text-fg">{c.name}</span>
              <span className="mt-2 text-sm leading-6 text-fg-2">{PERSPECTIVES[c.slug].blurb}</span>
              <span className="mt-4 text-sm font-medium text-accent-bright">See {c.name} stories</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function InSixty({ articles }: { articles: ArticleSummary[] }) {
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="in-60" className="container-np mt-12 md:mt-16">
      <Heading id="in-60" eyebrow="In 60 seconds" title="The short version." note="What happened, and why it matters." />
      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {articles.map((a) => (
          <li key={a.id} className="rounded-2xl border border-line bg-card p-5">
            <Meta a={a} />
            <h3 className="mt-2 text-lg font-semibold leading-snug text-fg">{a.title}</h3>
            {a.summary ? (
              <p className="mt-3 text-sm leading-6 text-fg-2"><strong className="font-semibold text-fg">What happened: </strong>{a.summary}</p>
            ) : null}
            {a.why_it_matters ? (
              <p className="mt-2 text-sm leading-6 text-fg-2"><strong className="font-semibold text-fg">Why it matters: </strong>{a.why_it_matters}</p>
            ) : null}
            <Link href={href(a)} className="mt-4 inline-flex min-h-10 items-center text-sm font-medium text-accent-bright hover:underline underline-offset-4">Read the full story</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

