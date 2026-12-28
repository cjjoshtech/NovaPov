import type { Metadata } from "next";
import Link from "next/link";
import { ArticleCard } from "@/components/news/ArticleCard";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { clearHistory } from "@/lib/member/actions";
import type { ArticleSummary } from "@/lib/news/types";

export const metadata: Metadata = { title: "Reading history", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const user = await requireUser("/account/history");
  const db = await createClient();
  const { data } = await db
    .from("reading_history")
    .select("read_at, article:articles(id, slug, title, summary, cover_image_url, cover_image_alt, published_at, kind, status, category:categories!articles_category_id_fkey(slug, name))")
    .eq("user_id", user.id)
    .order("read_at", { ascending: false })
    .limit(60);
  const rows = ((data ?? []) as unknown as { read_at: string; article: (ArticleSummary & { status: string }) | null }[]).filter((r) => r.article && r.article.status === "published");
  return (
    <section className="container-np py-12 md:py-16">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Reading history</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Stories you opened while signed in. Only you can see this. It helps shape your For You page.</p>
      {rows.length === 0 ? (
        <p className="mt-10 text-fg-2">Nothing here yet. Stories you read will appear here. <Link href="/news" className="text-fg underline underline-offset-4">Browse the news</Link>.</p>
      ) : (
        <>
          <form action={clearHistory} className="mt-6"><button className="min-h-11 rounded-full border border-line px-5 text-sm font-medium text-fg hover:border-fg-2/50">Clear my history</button></form>
          <ul className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {rows.map((r) => <li key={r.article!.id} className="relative"><ArticleCard article={r.article!} /></li>)}
          </ul>
        </>
      )}
    </section>
  );
}
