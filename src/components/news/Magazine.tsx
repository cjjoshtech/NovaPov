import Image from "next/image";
import Link from "next/link";
import { formatDate, timeAgo } from "@/lib/news/format";
import { BreakingBadge } from "@/components/news/ArticleCard";
import type { ArticleSummary } from "@/lib/news/types";

function BylineLine({ article }: { article: ArticleSummary }) {
  if (!article.author_name) return null;
  return (
    <p className="mt-2 text-xs text-fg-2">
      By {article.author_name}{article.author_role ? ` · ${article.author_role}` : ""}
    </p>
  );
}

export function BreakingBanner({ articles }: { articles: ArticleSummary[] }) {
  if (articles.length === 0) return null;
  const top = articles[0];
  return (
    <div className="border-b border-red-600/30 bg-red-600/10">
      <div className="container-np flex items-center gap-3 py-2.5">
        <BreakingBadge />
        <Link href={`/news/${top.slug}`} className="truncate text-sm font-medium text-fg hover:underline">
          {top.title}
        </Link>
      </div>
    </div>
  );
}

export function TopStoryBlock({ top, secondary }: { top: ArticleSummary | null; secondary: ArticleSummary[] }) {
  if (!top) return null;
  return (
    <section aria-label="Top stories" className="container-np grid gap-6 pt-8 md:pt-10 lg:grid-cols-[1.6fr_1fr]">
      <Link href={`/news/${top.slug}`} className="group relative block overflow-hidden rounded-2xl border border-line bg-card">
        {top.cover_image_url ? (
          <div className="relative aspect-[16/9] w-full">
            <Image
              src={top.cover_image_url}
              alt={top.cover_image_alt ?? ""}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              priority
              className="object-cover"
            />
          </div>
        ) : null}
        <div className="p-5 md:p-7">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-2">
            {top.is_breaking ? <BreakingBadge /> : null}
            {top.category ? <span className="font-medium uppercase tracking-[0.12em] text-accent-bright">{top.category.name}</span> : null}
            {top.published_at ? <time dateTime={top.published_at}>{timeAgo(top.published_at)}</time> : null}
          </div>
          <h2 className="mt-3 text-2xl font-semibold leading-tight tracking-[-0.02em] text-fg group-hover:underline underline-offset-4 md:text-4xl">
            {top.title}
          </h2>
          {top.summary ? <p className="mt-3 text-base leading-7 text-fg-2 md:text-lg md:leading-8">{top.summary}</p> : null}
          <BylineLine article={top} />
        </div>
      </Link>
      <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line bg-card">
        {secondary.map((a) => (
          <li key={a.id} className="relative flex gap-4 p-4">
            {a.cover_image_url ? (
              <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-line">
                <Image src={a.cover_image_url} alt={a.cover_image_alt ?? ""} fill sizes="112px" loading="lazy" className="object-cover" />
              </div>
            ) : null}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[0.6875rem] uppercase tracking-[0.1em] text-fg-2">
                {a.is_breaking ? <BreakingBadge /> : null}
                {a.category ? <span className="font-medium text-accent-bright">{a.category.name}</span> : null}
              </div>
              <h3 className="mt-1.5 font-semibold leading-snug text-fg">
                <Link href={`/news/${a.slug}`} className="after:absolute after:inset-0">
                  <span className="hover:underline underline-offset-4">{a.title}</span>
                </Link>
              </h3>
              {a.published_at ? <p className="mt-1 text-xs text-fg-2">{timeAgo(a.published_at)}</p> : null}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function LatestList({ articles }: { articles: ArticleSummary[] }) {
  if (articles.length === 0) return null;
  return (
    <section aria-labelledby="latest" className="container-np mt-12 md:mt-16">
      <div className="flex items-end justify-between gap-4 border-b-2 border-fg pb-3">
        <h2 id="latest" className="text-xl font-semibold tracking-[-0.01em] text-fg md:text-2xl">Latest news</h2>
        <Link href="/news" className="shrink-0 text-sm font-medium text-accent-bright hover:underline">All news</Link>
      </div>
      <ul className="mt-2 divide-y divide-line">
        {articles.map((a) => (
          <li key={a.id} className="relative flex items-center gap-4 py-4">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-2">
                {a.is_breaking ? <BreakingBadge /> : null}
                {a.category ? <span className="font-medium uppercase tracking-[0.12em] text-accent-bright">{a.category.name}</span> : null}
                {a.published_at ? <time dateTime={a.published_at}>{timeAgo(a.published_at)}</time> : null}
              </div>
              <h3 className="mt-1.5 text-lg font-semibold leading-snug text-fg md:text-xl">
                <Link href={`/news/${a.slug}`} className="after:absolute after:inset-0">
                  <span className="hover:underline underline-offset-4">{a.title}</span>
                </Link>
              </h3>
              {a.author_name ? <p className="mt-1 text-xs text-fg-2">By {a.author_name}</p> : null}
            </div>
            {a.cover_image_url ? (
              <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-line sm:h-20 sm:w-32">
                <Image src={a.cover_image_url} alt={a.cover_image_alt ?? ""} fill sizes="128px" loading="lazy" className="object-cover" />
              </div>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CategoryRow({ title, href, articles }: { title: string; href: string; articles: ArticleSummary[] }) {
  if (articles.length === 0) return null;
  return (
    <section aria-label={title} className="container-np mt-12 md:mt-16">
      <div className="flex items-end justify-between gap-4 border-b-2 border-fg pb-3">
        <h2 className="text-xl font-semibold tracking-[-0.01em] text-fg md:text-2xl">{title}</h2>
        <Link href={href} className="shrink-0 text-sm font-medium text-accent-bright hover:underline">More in {title}</Link>
      </div>
      <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {articles.slice(0, 4).map((a) => (
          <li key={a.id} className="relative">
            {a.cover_image_url ? (
              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-line">
                <Image src={a.cover_image_url} alt={a.cover_image_alt ?? ""} fill sizes="(max-width: 1024px) 50vw, 25vw" loading="lazy" className="object-cover" />
              </div>
            ) : null}
            <p className="mt-3 text-xs text-fg-2">
              {a.category ? <span className="font-medium uppercase tracking-[0.12em] text-accent-bright">{a.category.name} · </span> : null}
              {a.published_at ? <time dateTime={a.published_at}>{timeAgo(a.published_at)}</time> : null}
            </p>
            <h3 className="mt-1.5 font-semibold leading-snug text-fg">
              <Link href={`/news/${a.slug}`} className="after:absolute after:inset-0">
                <span className="hover:underline underline-offset-4">{a.title}</span>
              </Link>
            </h3>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MostRead({ articles }: { articles: ArticleSummary[] }) {
  if (articles.length === 0) return null;
  return (
    <aside aria-labelledby="most-read" className="rounded-2xl border border-line bg-card p-5 md:p-6">
      <h2 id="most-read" className="text-lg font-semibold text-fg">Most read</h2>
      <ol className="mt-4 flex flex-col divide-y divide-line">
        {articles.map((a, i) => (
          <li key={a.id} className="relative flex gap-4 py-3 first:pt-0 last:pb-0">
            <span aria-hidden="true" className="text-2xl font-semibold text-accent-bright">{i + 1}</span>
            <div className="min-w-0">
              <h3 className="text-[0.9375rem] font-medium leading-snug text-fg">
                <Link href={`/news/${a.slug}`} className="after:absolute after:inset-0">
                  <span className="hover:underline underline-offset-4">{a.title}</span>
                </Link>
              </h3>
              {a.published_at ? (
                <p className="mt-1 text-xs text-fg-2">{formatDate(a.published_at)}</p>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
