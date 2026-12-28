import type { Metadata } from "next";
import { BreakingBanner, CategoryRow, LatestList, MostRead, TopStoryBlock } from "@/components/news/Magazine";
import { WeeklyRecap } from "@/components/news/WeeklyRecap";
import { isRecapWindow } from "@/lib/news/recap";
import { NewsletterBox } from "@/components/news/NewsletterBox";
import { AdSlot } from "@/components/news/AdSlot";
import { ExploreByPerspective, InSixty } from "@/components/news/HomeBlocks";
import { getCategories, getFrontPage, getInSixty, getMostRead, getPublishedArticles, getWeeklyRecap } from "@/lib/news/queries";
import { SITE_DESCRIPTION } from "@/lib/site";
import { categoryIdsFor, mainCategories } from "@/lib/news/categories";

import { unstable_cache } from "next/cache";

export const revalidate = 60;

// Public front-page data is kept for 3 minutes, so a new story can take up to 3 minutes to appear.
const cachedFront = unstable_cache(() => getFrontPage(), ["home-front-page"], { revalidate: 180 });
const cachedMostRead = unstable_cache(() => getMostRead(5), ["home-most-read"], { revalidate: 180 });
const cachedCategories = unstable_cache(() => getCategories(), ["home-categories"], { revalidate: 180 });
const cachedSixty = unstable_cache(() => getInSixty(4), ["home-in-sixty"], { revalidate: 180 });

export const metadata: Metadata = {
  title: "NovaPov — Understand the world. Faster.",
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

export default async function HomePage() {
  const [front, mostRead, categories, sixty] = await Promise.all([
    cachedFront(),
    cachedMostRead(),
    cachedCategories(),
    cachedSixty(),
  ]);

  // Top stories: the newest story, then the newest from each of the other sections, then more of the latest.
  const mainSlugOf = (slug: string | undefined) => {
    const cat = categories.find((c) => c.slug === slug);
    if (!cat) return "";
    return (cat.parent_id ? categories.find((c) => c.id === cat.parent_id)?.slug : cat.slug) ?? "";
  };
  const pool = [front.top, ...front.pool].filter((a, i, all): a is NonNullable<typeof a> => !!a && all.findIndex((b) => b?.id === a.id) === i);
  const topStory = front.top;
  const seen = new Set<string>([mainSlugOf(topStory?.category?.slug)]);
  const mixed: typeof pool = [];
  for (const a of pool) {
    if (a.id === topStory?.id) continue;
    const m = mainSlugOf(a.category?.slug);
    if (!seen.has(m)) {
      seen.add(m);
      mixed.push(a);
    }
  }
  for (const a of pool) {
    if (mixed.length >= 4) break;
    if (a.id !== topStory?.id && !mixed.some((b) => b.id === a.id)) mixed.push(a);
  }
  const secondary = mixed.slice(0, 4);

  const recapOn = isRecapWindow(new Date());
  const recap = recapOn ? await getWeeklyRecap(8) : [];

  const { latest, breaking, available } = front;
  if (!available) {
    return (
      <section className="container-np py-16">
        <h1 className="text-3xl font-semibold text-fg">NovaPov — Understand the world. Faster.</h1>
        <p className="mt-4 text-fg-2">News isn&apos;t available right now. Please check back soon.</p>
      </section>
    );
  }

  // Per-category blocks for the first 3 sections that have stories.
  const sectionBlocks = await Promise.all(
    mainCategories(categories).map(async (c) => {
      const result = await getPublishedArticles({ categoryId: categoryIdsFor(categories, c) });
      return { category: c, articles: result.articles.slice(0, 4) };
    }),
  );

  return (
    <>
      <BreakingBanner articles={breaking} />
      <TopStoryBlock top={topStory} secondary={secondary} />
      {recapOn && recap.length > 0 ? <WeeklyRecap articles={recap} /> : null}
      <ExploreByPerspective categories={mainCategories(categories)} />
      <InSixty articles={sixty} />
      <LatestList articles={latest} />
      <div className="container-np mt-12 grid gap-6 md:mt-16 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0">
          {sectionBlocks
            .filter((b) => b.articles.length > 0)
            .slice(0, 4)
            .map((b) => (
              <div key={b.category.id} className="mt-12 first:mt-0 md:mt-16">
                <CategoryRow title={b.category.name} href={`/categories/${b.category.slug}`} articles={b.articles} />
              </div>
            ))}
        </div>
        <div className="flex flex-col gap-6">
          <MostRead articles={mostRead} />
          <NewsletterBox />
        </div>
      </div>
      <AdSlot placement="home-banner" />
      <div className="container-np pb-16" />
    </>
  );
}
