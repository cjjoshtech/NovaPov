import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { legacyCategoryTarget } from "@/lib/news/legacy-categories";
import { CategoryChips } from "@/components/news/CategoryChips";
import { Pagination } from "@/components/news/Pagination";
import { BreakingBadge } from "@/components/news/ArticleCard";
import { getCategories, getCategoryBySlug, getCategoryLead, getPublishedArticles } from "@/lib/news/queries";
import { timeAgo } from "@/lib/news/format";
import { firstParam } from "@/lib/auth/redirect";
import { categoryIdsFor, childrenOf, mainCategories, mainOf } from "@/lib/news/categories";

export const revalidate = 60;

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return {};
  return { title: category.name, description: `Latest ${category.name} stories on NovaPov.`, alternates: { canonical: `/categories/${slug}` } };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  // Old V2 category URLs always forward to their V3 home (legacy categories are kept in the DB only for history).
  const legacyTarget = legacyCategoryTarget(slug);
  if (legacyTarget) permanentRedirect(`/categories/${legacyTarget}`);
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();
  const page = Math.max(1, parseInt(firstParam(query.page) ?? "1", 10) || 1);
  const categories = await getCategories();
  const ids = categoryIdsFor(categories, category);
  const main = mainOf(categories, category);
  const chips = (
    <>
      <CategoryChips categories={mainCategories(categories)} activeSlug={main.slug} />
      {childrenOf(categories, main.id).length > 0 ? (
        <details className="group relative mt-3 w-full max-w-xs">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl border border-line bg-card px-4 text-sm font-medium text-fg">
            {slug === main.slug ? `All ${main.name}` : category.name}
            <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
          </summary>
          <ul className="absolute left-0 right-0 z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border border-line bg-bg-2 p-1 shadow-lg">
            <li>
              <Link href={`/categories/${main.slug}`} className="flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-fg hover:bg-elevated/60">All {main.name}</Link>
            </li>
            {childrenOf(categories, main.id).map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.slug}`} aria-current={c.slug === slug ? "page" : undefined} className={`flex min-h-10 items-center rounded-lg px-3 text-sm hover:bg-elevated/60 hover:text-fg ${c.slug === slug ? "text-fg" : "text-fg-2"}`}>{c.name}</Link>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </>
  );

  if (page === 1) {
    const [{ lead, rest }, { articles, total }] = await Promise.all([
      getCategoryLead(ids),
      getPublishedArticles({ page: 1, categoryId: ids }),
    ]);
    void rest;
    return (
      <div className="container-np py-10 md:py-14">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">{category.name}</h1>
        {chips}
        {lead ? (
          <Link href={`/news/${lead.slug}`} className="group mt-8 grid gap-6 overflow-hidden rounded-2xl border border-line bg-card md:grid-cols-2">
            {lead.cover_image_url ? (
              <div className="relative aspect-video w-full">
                <Image src={lead.cover_image_url} alt={lead.cover_image_alt ?? ""} fill sizes="(max-width: 768px) 100vw, 50vw" priority className="object-cover" />
              </div>
            ) : null}
            <div className="p-5 md:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-fg-2">
                {lead.is_breaking ? <BreakingBadge /> : null}
                <span className="font-medium uppercase tracking-[0.12em] text-accent-bright">{category.name}</span>
                {lead.published_at ? <time dateTime={lead.published_at}>{timeAgo(lead.published_at)}</time> : null}
              </div>
              <h2 className="mt-3 text-2xl font-semibold leading-tight text-fg group-hover:underline md:text-3xl">{lead.title}</h2>
              {lead.summary ? <p className="mt-3 leading-7 text-fg-2">{lead.summary}</p> : null}
            </div>
          </Link>
        ) : null}
        {articles.length === 0 && !lead ? (
          <p className="mt-10 text-fg-2">No {category.name} stories have been published yet.</p>
        ) : (
          <ul className="mt-8 divide-y divide-line border-t border-line">
            {articles.filter((a) => a.id !== lead?.id).map((a) => (
              <li key={a.id} className="relative flex items-center gap-4 py-4">
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-semibold leading-snug text-fg">
                    <Link href={`/news/${a.slug}`} className="after:absolute after:inset-0">
                      <span className="hover:underline underline-offset-4">{a.title}</span>
                    </Link>
                  </h3>
                  {a.published_at ? <p className="mt-1 text-xs text-fg-2">{timeAgo(a.published_at)}</p> : null}
                </div>
                {a.cover_image_url ? (
                  <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-line sm:h-20 sm:w-32">
                    <Image src={a.cover_image_url} alt={a.cover_image_alt ?? ""} fill sizes="128px" loading="lazy" className="object-cover" />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <Pagination basePath={`/categories/${slug}`} page={page} total={total} />
      </div>
    );
  }

  const [{ articles, total }] = await Promise.all([getPublishedArticles({ page, categoryId: ids })]);
  return (
    <section aria-labelledby="cat-title" className="container-np py-10 md:py-14">
      <h1 id="cat-title" className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">{category.name}</h1>
      {chips}
      {articles.length === 0 ? (
        <p className="mt-10 text-fg-2">No more {category.name} stories.</p>
      ) : (
        <ul className="mt-8 divide-y divide-line border-t border-line">
          {articles.map((a) => (
            <li key={a.id} className="relative flex items-center gap-4 py-4">
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-semibold leading-snug text-fg">
                  <Link href={`/news/${a.slug}`} className="after:absolute after:inset-0">
                    <span className="hover:underline underline-offset-4">{a.title}</span>
                  </Link>
                </h3>
                {a.published_at ? <p className="mt-1 text-xs text-fg-2">{timeAgo(a.published_at)}</p> : null}
              </div>
              {a.cover_image_url ? (
                <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-line sm:h-20 sm:w-32">
                  <Image src={a.cover_image_url} alt={a.cover_image_alt ?? ""} fill sizes="128px" loading="lazy" className="object-cover" />
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <Pagination basePath={`/categories/${slug}`} page={page} total={total} />
    </section>
  );
}
