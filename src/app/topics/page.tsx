import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/news/queries";
import { childrenOf, mainCategories } from "@/lib/news/categories";

export const metadata: Metadata = { title: "Topics", description: "Follow a topic and see how its story develops." };
export const revalidate = 300;

export default async function TopicsPage() {
  const cats = await getCategories();
  return (
    <section className="container-np py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Topics</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Pick a topic to see all of its stories. Sign in to follow topics and get your own brief.</p>
      <details className="group relative mt-8 w-full max-w-xs">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between rounded-xl border border-line bg-card px-4 text-sm font-medium text-fg">
          Choose a topic
          <span aria-hidden className="transition-transform group-open:rotate-180">▾</span>
        </summary>
        <ul className="absolute left-0 right-0 z-20 mt-2 max-h-80 overflow-y-auto rounded-xl border border-line bg-bg-2 p-1 shadow-lg">
          {mainCategories(cats).map((m) => (
            <li key={m.id}>
              <Link href={`/topics/${m.slug}`} className="flex min-h-10 items-center rounded-lg px-3 text-sm font-semibold text-fg hover:bg-elevated/60">{m.name}</Link>
              <ul>
                {childrenOf(cats, m.id).map((c) => <li key={c.id}><Link href={`/topics/${c.slug}`} className="flex min-h-10 items-center rounded-lg pl-7 pr-3 text-sm text-fg-2 hover:bg-elevated/60 hover:text-fg">{c.name}</Link></li>)}
              </ul>
            </li>
          ))}
        </ul>
      </details>
    </section>
  );
}
