import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getBrief } from "@/lib/brief/public";
import { BriefView } from "@/components/news/BriefView";

export const revalidate = 60;
type Props = { params: Promise<{ date: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { date } = await params; return { title: `Daily Brief ${date}`, alternates: { canonical: `/brief/${date}` } }; }

export default async function BriefByDate({ params }: Props) {
  const { date } = await params;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) notFound();
  const brief = await getBrief(date); if (!brief) notFound();
  return <section className="container-np py-10 md:py-14"><div className="mx-auto max-w-2xl"><Link href="/brief" className="text-sm text-accent-bright underline underline-offset-4">Latest brief</Link><BriefView brief={brief} /></div></section>;
}
