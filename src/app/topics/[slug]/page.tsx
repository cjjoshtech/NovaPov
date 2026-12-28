import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/news/ArticleCard";
import { FollowButton } from "@/components/member/FollowButton";
import { getCategories } from "@/lib/news/queries";
import { categoryIdsFor, childrenOf } from "@/lib/news/categories";
import { getStoriesIn } from "@/lib/member/queries";
import { getUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = (await getCategories()).find((x) => x.slug === slug);
  return { title: c ? `${c.name} — topic` : "Topic" };
}

const monthLabel = (iso: string) => (iso ? new Date(iso) : new Date()).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "Africa/Lagos" });

export default async function TopicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const cats = await getCategories();
  const topic = cats.find((c) => c.slug === slug);
  if (!topic) notFound();
  const ids = categoryIdsFor(cats, topic);
  const stories = await getStoriesIn(ids, 60);
  const user = await getUser();
  let following = false;
  if (user) {
    const db = await createClient();
    const { data } = await db.from("topic_follows").select("category_id").eq("user_id", user.id).eq("category_id", topic.id).maybeSingle();
    following = Boolean(data);
  }
  const groups = new Map<string, typeof stories>();
  for (const s of stories) { const k = monthLabel(s.published_at ?? ""); groups.set(k, [...(groups.get(k) ?? []), s]); }
  const subs = childrenOf(cats, topic.id);

  return (
    <section className="container-np py-12 md:py-16">
      <p className="text-sm uppercase tracking-[0.16em] text-fg-2"><Link href="/topics" className="hover:text-fg">Topics</Link></p>
      <h1 className="mt-2 text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">{topic.name}</h1>
      <p className="mt-3 text-fg-2">{stories.length} {stories.length === 1 ? "story" : "stories"} on NovaPov{stories.length ? `, latest on ${new Date(stories[0].published_at ?? "").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" })}` : ""}.</p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <FollowButton categoryId={topic.id} initial={following} signedIn={Boolean(user)} next={`/topics/${slug}`} />
      </div>
      {subs.length ? (
        <ul className="mt-6 flex flex-wrap gap-2">
          {subs.map((c) => <li key={c.id}><Link href={`/topics/${c.slug}`} className="inline-flex min-h-10 items-center rounded-full border border-line px-4 text-sm text-fg-2 hover:text-fg">{c.name}</Link></li>)}
        </ul>
      ) : null}
      {stories.length === 0 ? <p className="mt-10 text-fg-2">No stories in this topic yet.</p> : null}
      <div className="mt-10 space-y-12">
        {[...groups.entries()].map(([month, list]) => (
          <div key={month}>
            <h2 className="text-lg font-semibold text-fg">{month}</h2>
            <ul className="mt-5 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {list.map((a) => <li key={a.id} className="relative"><ArticleCard article={a} /></li>)}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
