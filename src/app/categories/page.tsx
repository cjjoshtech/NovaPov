import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/news/queries";
import { childrenOf, mainCategories } from "@/lib/news/categories";

export const metadata: Metadata = { title: "Categories" };
export const revalidate = 300;

const GRADS = [
  "from-cyan-400/40 to-blue-600/40",
  "from-emerald-400/40 to-teal-600/40",
  "from-fuchsia-400/40 to-purple-600/40",
  "from-indigo-400/40 to-violet-700/40",
  "from-amber-400/40 to-orange-600/40",
];

export default async function CategoriesPage() {
  const categories = await getCategories();
  const mains = mainCategories(categories);
  return (
    <section className="container-np py-10 md:py-14">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Categories</h1>
      <p className="mt-3 max-w-xl text-fg-2">Pick a section, or jump straight to a topic inside it.</p>
      <ul className="mt-8 grid gap-4 sm:grid-cols-2">
        {mains.map((m, k) => {
          const kids = childrenOf(categories, m.id);
          return (
            <li key={m.id} className="overflow-hidden rounded-3xl border border-line bg-card transition-colors hover:border-cyan-400/50">
              <Link href={`/categories/${m.slug}`} className={`flex items-center gap-4 bg-gradient-to-br ${GRADS[k % GRADS.length]} p-5`}>
                <span aria-hidden className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 text-2xl font-bold text-white">{m.name.slice(0, 1)}</span>
                <span>
                  <span className="block text-xl font-semibold text-fg">{m.name}</span>
                  <span className="block text-sm text-fg-2">{kids.length} {kids.length === 1 ? "topic" : "topics"}</span>
                </span>
              </Link>
              {kids.length > 0 ? (
                <ul className="flex flex-wrap gap-2 p-4">
                  {kids.slice(0, 10).map((c) => (
                    <li key={c.id}>
                      <Link href={`/categories/${c.slug}`} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-fg-2 transition-colors hover:border-cyan-400 hover:text-fg">{c.name}</Link>
                    </li>
                  ))}
                  {kids.length > 10 ? (
                    <li>
                      <Link href={`/categories/${m.slug}`} className="inline-flex min-h-9 items-center rounded-full px-3 text-sm font-medium text-accent-bright">+{kids.length - 10} more</Link>
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
