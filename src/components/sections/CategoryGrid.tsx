import Link from "next/link";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { CATEGORIES } from "@/lib/site";
import { slugify } from "@/lib/news/format";

export function CategoryGrid() {
  return (
    <section id="categories" aria-labelledby="categories-title" className="section-np border-t border-line">
      <div className="container-np">
        <SectionHeading
          eyebrow="Categories"
          id="categories-title"
          title="Broad by design."
          description="The subject areas NovaPov covers. Choose one to see its latest stories."
        />

        <ul className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3 md:mt-16 lg:grid-cols-4">
          {CATEGORIES.map((name, index) => (
            <li key={name} className="bg-card transition-colors hover:bg-elevated"><Link href={`/categories/${slugify(name)}`} className="flex h-full min-h-24 flex-col justify-between p-4 sm:min-h-28 sm:p-5">
              <span aria-hidden="true" className="text-xs font-medium tabular-nums text-muted">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className="mt-6 text-base font-semibold leading-snug text-fg sm:text-lg">
                {name}
              </span>
            </Link></li>
          ))}
        </ul>
      </div>
    </section>
  );
}
