import type { Metadata } from "next";
import Link from "next/link";
import { getBrief, getBriefDates } from "@/lib/brief/public";
import { BriefView } from "@/components/news/BriefView";
import { DailyBrief } from "@/components/news/HomeBlocks";
import { getDailyBrief } from "@/lib/news/queries";

export const revalidate = 60;
export const metadata: Metadata = { title: "Your NovaPov Brief", description: "The day's key stories, checked and approved by a person.", alternates: { canonical: "/brief" } };

export default async function BriefPage() {
  const [brief, dates] = await Promise.all([getBrief(), getBriefDates(15)]);
  const auto = brief ? [] : await getDailyBrief(5);
  return (
    <section className="container-np py-10 md:py-14"><div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-5xl">Your NovaPov Brief</h1>
      <p className="mt-3 text-fg-2">One or two minutes. The stories that matter today, checked by a person.</p>
      {brief ? <BriefView brief={brief} /> : <p className="mt-8 rounded-2xl border border-line bg-card p-5 text-fg-2">An editor-checked brief has not been published for today yet. Here are the newest stories meanwhile.</p>}
      {!brief && auto.length > 0 ? <div className="-mx-4 md:mx-0"><DailyBrief articles={auto} /></div> : null}
      {dates.length > 1 ? (
        <nav aria-labelledby="prev" className="mt-12 border-t border-line pt-6"><h2 id="prev" className="text-lg font-semibold text-fg">Previous briefs</h2>
          <ul className="mt-3 space-y-2">{dates.slice(1).map((d) => <li key={d.brief_date}><Link href={`/brief/${d.brief_date}`} className="text-fg-2 underline-offset-4 hover:text-fg hover:underline">{d.brief_date} · {d.title}</Link></li>)}</ul></nav>
      ) : null}
    </div></section>
  );
}
