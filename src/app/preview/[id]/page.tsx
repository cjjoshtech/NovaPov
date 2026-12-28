import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { ArticleView } from "@/components/news/ArticleView";
import { ARTICLE_STATUS_LABELS, type ArticleFull, type ArticleStatus } from "@/lib/news/types";

export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Shows a story exactly as readers will see it, before it is published. Only signed-in staff can open it. */
export default async function PreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaff();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const supabase = await createClient();
  const { data: row } = await supabase
    .from("articles")
    .select("*, category:categories!articles_category_id_fkey(slug, name)")
    .eq("id", id)
    .maybeSingle();
  if (!row) notFound();

  let article = row as unknown as ArticleFull;
  let pending = false;
  // A live story with a newer, unapproved edit: preview the newer edit.
  if (row.status === "published" && Number(row.latest_revision) > Number(row.live_revision ?? 0)) {
    const { data: rev } = await supabase
      .from("article_revisions")
      .select("title, summary, body, cover_image_url, cover_image_alt, images, sources")
      .eq("article_id", id)
      .eq("revision_no", row.latest_revision)
      .maybeSingle();
    if (rev) {
      article = { ...article, ...(rev as unknown as Partial<ArticleFull>) };
      pending = true;
    }
  }
  const basePath = article.kind === "article" ? "/articles" : article.kind === "explainer" ? "/explainers" : "/news";
  const label = ARTICLE_STATUS_LABELS[row.status as ArticleStatus] ?? String(row.status);

  return (
    <>
      <div className="border-b border-amber-400/40 bg-amber-400/15">
        <div className="container-np flex flex-wrap items-center justify-between gap-3 py-3 text-sm text-fg">
          <p>
            <strong>Preview.</strong> This is how readers will see it. Only signed-in staff can open this page. Status: {label}
            {pending ? " (showing the newer edit that is waiting for approval)" : ""}.
          </p>
          <Link href={`/admin/articles/${id}`} className="inline-flex min-h-10 items-center rounded-full border border-line bg-bg px-4 font-medium text-fg">Back to editor</Link>
        </div>
      </div>
      <ArticleView article={article} basePath={basePath} />
    </>
  );
}
