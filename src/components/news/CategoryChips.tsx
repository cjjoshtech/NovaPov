import Link from "next/link";
import type { Category } from "@/lib/news/types";

export function CategoryChips({ categories, activeSlug }: { categories: Category[]; activeSlug?: string }) {
  if (categories.length === 0) return null;
  const base = "inline-flex min-h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors";
  return (
    <nav aria-label="Categories" className="mt-6">
      <ul className="flex flex-wrap gap-2">
        <li><Link href="/news" className={`${base} ${!activeSlug ? "border-accent bg-accent/10 text-fg" : "border-line text-fg-2 hover:text-fg"}`}>All</Link></li>
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={`/categories/${c.slug}`} aria-current={c.slug === activeSlug ? "page" : undefined}
              className={`${base} ${c.slug === activeSlug ? "border-accent bg-accent/10 text-fg" : "border-line text-fg-2 hover:text-fg"}`}>{c.name}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
