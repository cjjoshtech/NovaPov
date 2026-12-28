import type { Metadata } from "next";
import { ArticleCard } from "@/components/news/ArticleCard";
import { SearchForm } from "@/components/news/SearchForm";
import { RecentSearches } from "@/components/news/RecentSearches";
import { getCategories, searchArticles } from "@/lib/news/queries";
import { categoryIdsFor, childrenOf, mainCategories } from "@/lib/news/categories";
import { firstParam } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Search", robots: { index: false, follow: true } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const sel = "min-h-12 w-full min-w-0 max-w-full rounded-full border border-line bg-bg px-4 text-base text-fg sm:w-auto";

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const q = (firstParam(params.q) ?? "").trim().slice(0, 100);
  const section = (firstParam(params.section) ?? "").slice(0, 60);
  const tp = firstParam(params.type);
  const type = tp === "article" || tp === "news" || tp === "explainer" ? tp : "";
  const rg = firstParam(params.range);
  const days = rg === "day" ? 1 : rg === "week" ? 7 : rg === "month" ? 30 : 0;
  const since = days ? new Date(Date.now() - days * 86400000).toISOString() : undefined;
  const categories = await getCategories();
  const topics = mainCategories(categories)
    .flatMap((m) => [m, ...childrenOf(categories, m.id).slice(0, 3)])
    .map((c) => ({ name: c.name, slug: c.slug }));
  const picked = section ? categories.find((c) => c.slug === section) : undefined;
  const result = q
    ? await searchArticles(q, { categoryIds: picked ? categoryIdsFor(categories, picked) : undefined, kind: type || undefined, since })
    : null;

  return (
    <section aria-labelledby="search-title" className="container-np py-12 md:py-16">
      <h1 id="search-title" className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Search</h1>
      <div className="mt-6 max-w-3xl">
        <SearchForm defaultValue={q} autoFocus={!q}>
          <div className="flex basis-full flex-wrap gap-3">
            <label className="sr-only" htmlFor="section">Section</label>
            <select id="section" name="section" defaultValue={picked?.slug ?? ""} className={sel}>
              <option value="">All sections</option>
              {mainCategories(categories).map((m) => (
                <optgroup key={m.id} label={m.name}>
                  <option value={m.slug}>All {m.name}</option>
                  {childrenOf(categories, m.id).map((c) => (
                    <option key={c.id} value={c.slug}>{c.name}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            <label className="sr-only" htmlFor="type">Type</label>
            <select id="type" name="type" defaultValue={type} className={sel}>
              <option value="">All stories</option>
              <option value="news">News only</option>
            </select>
            <label className="sr-only" htmlFor="range">Date</label>
            <select id="range" name="range" defaultValue={rg ?? ""} className={sel}>
              <option value="">Any time</option>
              <option value="day">Past 24 hours</option>
              <option value="week">Past week</option>
              <option value="month">Past month</option>
            </select>
          </div>
        </SearchForm>
        <RecentSearches q={q} topics={topics} />
      </div>
      <div aria-live="polite" className="mt-10">
        {!result ? (
          <p className="text-fg-2">Type a topic to search published stories. You can narrow it to a section.</p>
        ) : !result.available ? (
          <p className="text-fg-2">Search isn&apos;t available right now.</p>
        ) : result.articles.length === 0 ? (
          <p className="text-fg-2">No stories matched &ldquo;{q}&rdquo;{picked ? <> in {picked.name}</> : null}. Try a different word, a wider date range or all sections.</p>
        ) : (
          <>
            {result.fuzzy ? <p className="mb-2 text-sm text-accent-bright">No exact match, so here are the closest stories.</p> : null}
            <p className="mb-6 text-sm text-fg-2">{result.articles.length} {result.articles.length === 1 ? "story" : "stories"} found{picked ? <> in {picked.name}</> : null}</p>
            <ul className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {result.articles.map((a) => <li key={a.id} className="relative"><ArticleCard article={a} /></li>)}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
