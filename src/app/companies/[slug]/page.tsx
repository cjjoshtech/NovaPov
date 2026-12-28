import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntityPage } from "@/components/entities/EntityPage";
import { getEntity, getEntityLinks, getEntityStories } from "@/lib/entities/queries";

export const revalidate = 60;
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = await getEntity("company", (await params).slug);
  return e ? { title: e.name, description: e.tagline ?? e.summary?.slice(0, 160) ?? undefined } : {};
}
export default async function Page({ params }: Props) {
  const e = await getEntity("company", (await params).slug);
  if (!e) notFound();
  const [stories, links] = await Promise.all([getEntityStories(e), getEntityLinks(e.id)]);
  return <EntityPage entity={e} stories={stories} links={links} />;
}
