import type { Metadata } from "next";
import { ArticleCard } from "@/components/news/ArticleCard";
import { Pagination } from "@/components/news/Pagination";
import { SearchForm } from "@/components/news/SearchForm";
import { CategoryChips } from "@/components/news/CategoryChips";
import { getCategories, getPublishedArticles } from "@/lib/news/queries";
import { mainCategories } from "@/lib/news/categories";
import { firstParam } from "@/lib/auth/redirect";

export const revalidate = 60;
export const metadata: Metadata = {
  title: "News",
  description: "The latest stories on NovaPov.",
  alternates: { canonical: "/news" },
};

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewsPage({ searchParams }: Props) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(firstParam(params.page) ?? "1", 10) || 1);
  const [{ articles, total, available }, categories] = await Promise.all([getPublishedArticles({ page }), getCategories()]);

  return (
    <section aria-labelledby="news-title" className="container-np py-12 md:py-16">
      <h1 id="news-title" className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Latest news</h1>
      <div className="mt-6 max-w-xl"><SearchForm /></div>
      <CategoryChips categories={mainCategories(categories)} />
      {!available ? (
        <p className="mt-10 text-fg-2">News isn&apos;t available right now. Please check back soon.</p>
      ) : articles.length === 0 ? (
        <p className="mt-10 text-fg-2">{page > 1 ? "No more stories." : "No stories have been published yet."}</p>
      ) : (
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {articles.map((article, i) => (
            <li key={article.id} className="relative"><ArticleCard article={article} priority={i < 3} /></li>
          ))}
        </ul>
      )}
      <Pagination basePath="/news" page={page} total={total} />
    </section>
  );
}
