import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/news/ArticleCard";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getCategories } from "@/lib/news/queries";
import { categoryIdsFor } from "@/lib/news/categories";
import { getStoriesIn } from "@/lib/member/queries";

export const metadata: Metadata = { title: "Your NovaPov Brief", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ForYouPage() {
  const user = await requireUser("/for-you");
  const db = await createClient();
  const { data } = await db.from("topic_follows").select("category_id").eq("user_id", user.id);
  const followed = new Set((data ?? []).map((r) => r.category_id as string));
  const cats = await getCategories();
  const { data: hist } = await db.from("reading_history").select("article_id, article:articles(category_id)").eq("user_id", user.id).order("read_at", { ascending: false }).limit(30);
  const readIds = new Set((hist ?? []).map((h) => h.article_id as string));
  const readCats = new Set((hist ?? []).map((h) => (h.article as unknown as { category_id: string | null } | null)?.category_id).filter((x): x is string => !!x));
  const ids = [...new Set(cats.filter((c) => followed.has(c.id) || readCats.has(c.id)).flatMap((c) => categoryIdsFor(cats, c)))];
  const all = await getStoriesIn(ids, 40);
  const stories = [...all.filter((a) => !readIds.has(a.id)), ...all.filter((a) => readIds.has(a.id))].slice(0, 24);
  return (
    <section className="container-np py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Your NovaPov Brief</h1>
      <p className="mt-3 text-fg-2">The latest stories from the topics you follow and the ones you read most. Stories you have not opened come first.</p>
      {followed.size === 0 && readCats.size === 0 ? (
        <p className="mt-10 text-fg-2">You aren&apos;t following any topics yet. <Link href="/topics" className="text-fg underline underline-offset-4">Pick some topics</Link> and your brief will fill up.</p>
      ) : stories.length === 0 ? (
        <p className="mt-10 text-fg-2">Nothing new in your topics yet. <Link href="/topics" className="text-fg underline underline-offset-4">Follow more topics</Link>.</p>
      ) : (
        <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {stories.map((a) => <li key={a.id} className="relative"><ArticleCard article={a} /></li>)}
        </ul>
      )}
      <p className="mt-10 text-sm"><Link href="/account/history" className="text-fg-2 underline underline-offset-4 hover:text-fg">Your reading history</Link> · <Link href="/account/notifications" className="text-fg-2 underline underline-offset-4 hover:text-fg">Manage topics, alerts and email</Link></p>
    </section>
  );
}
