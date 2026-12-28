import type { Metadata } from "next";
import Link from "next/link";
import { WeeklyRecap } from "@/components/news/WeeklyRecap";
import { getWeeklyRecap } from "@/lib/news/queries";
import { formatDate } from "@/lib/news/format";

export const revalidate = 60;
export const metadata: Metadata = { title: "Recap of the Week", description: "The stories that mattered on NovaPov this week." };

export default async function RecapPage() {
  const items = await getWeeklyRecap(10);
  if (items.length === 0) {
    return <section className="container-np py-16"><h1 className="text-3xl font-semibold text-fg">Recap of the Week</h1><p className="mt-4 text-fg-2">No stories this week yet.</p></section>;
  }
  return (
    <>
      <WeeklyRecap articles={items} />
      <section className="container-np mt-10 pb-16">
        <ul className="divide-y divide-line rounded-2xl border border-line bg-card">
          {items.map((a) => (
            <li key={a.id} className="p-4">
              <Link href={`/news/${a.slug}`} className="font-semibold text-fg hover:underline">{a.title}</Link>
              <p className="mt-1 text-xs text-fg-2">{a.published_at ? formatDate(a.published_at) : ""}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
