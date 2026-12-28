import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/news/ArticleCard";
import { getBigTechCompanies } from "@/lib/news/queries";
import { getStoriesIn } from "@/lib/member/queries";
import { getCompanyTaggedStories } from "@/lib/entities/queries";

export const metadata: Metadata = { title: "Big Tech", description: "News about Apple, Google, Microsoft, Amazon, Meta, Nvidia and the other biggest technology companies." };
export const revalidate = 60;

export default async function BigTechPage() {
  const companies = await getBigTechCompanies();
  const [inCats, tagged] = await Promise.all([getStoriesIn(companies.map((c) => c.id), 30), getCompanyTaggedStories(30)]);
  const seen = new Set<string>();
  const stories = [...inCats, ...tagged].filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true))).sort((a, b) => new Date(b.published_at ?? 0).getTime() - new Date(a.published_at ?? 0).getTime()).slice(0, 30);
  return (
    <section className="container-np py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Big Tech</h1>
      <p className="mt-3 max-w-2xl text-fg-2">The latest news about the biggest technology companies.</p>
      <p className="mt-3 text-sm"><Link href="/companies" className="font-medium text-accent-bright hover:underline">Company profiles →</Link> <span className="text-fg-2">·</span> <Link href="/people" className="font-medium text-accent-bright hover:underline">People →</Link></p>
      <details className="group relative mt-6 w-full max-w-xs">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl border border-line bg-card px-4 text-sm font-medium text-fg">
          Choose a company
          <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
        </summary>
        <ul className="absolute left-0 right-0 z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border border-line bg-bg-2 p-1 shadow-lg">
          {companies.map((c) => <li key={c.id}><Link href={`/categories/${c.slug}`} className="flex min-h-10 items-center rounded-lg px-3 text-sm text-fg-2 hover:bg-elevated/60 hover:text-fg">{c.name}</Link></li>)}
        </ul>
      </details>
      {stories.length === 0 ? (
        <p className="mt-10 text-fg-2">No Big Tech stories yet. They appear here when a story is tagged with a company.</p>
      ) : (
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stories.map((a) => <li key={a.id} className="relative"><ArticleCard article={a} /></li>)}
        </ul>
      )}
    </section>
  );
}
