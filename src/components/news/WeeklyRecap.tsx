import { HeroSlider } from "@/components/news/HeroSlider";
import type { ArticleSummary } from "@/lib/news/types";
import { formatDate } from "@/lib/news/format";

export function WeeklyRecap({ articles }: { articles: ArticleSummary[] }) {
  const sortedDates = articles.filter(a => a.published_at).map(a => a.published_at!).sort();
  const rangeLabel = sortedDates.length >= 2 ? `${formatDate(sortedDates[0])} \u2013 ${formatDate(sortedDates[sortedDates.length - 1])}` : null;
  return (
    <section aria-labelledby="weekly-recap" className="container-np mt-12 md:mt-16">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-bright">Recap of the Week</p>
      <h2 id="weekly-recap" className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-fg md:text-3xl">The week on NovaPov.</h2>
      <p className="mt-1 text-fg-2">{rangeLabel ?? "The stories that mattered this week, in one place."}</p>
      <div className="mt-6">
        <HeroSlider articles={articles} bare label="Recap of the week" />
      </div>
    </section>
  );
}
