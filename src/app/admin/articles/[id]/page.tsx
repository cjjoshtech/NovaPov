import { storyPath } from "@/lib/news/paths";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { z } from "zod";
import { ArticleForm } from "@/components/admin/ArticleForm";
import type { ArticleFormValues } from "@/lib/admin/article-defaults";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { deleteArticle, submitForReview } from "@/lib/admin/actions";
import { ADMIN_ROLES, requireEditor } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";
import type { ArticleStatus, Category } from "@/lib/news/types";

export const metadata: Metadata = { title: "Edit story" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function EditArticle({ params, searchParams }: Props) {
  const { profile } = await requireEditor();
  const isAdmin = ADMIN_ROLES.includes(profile.role);
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const query = await searchParams;

  const supabase = await createClient();
  const [{ data: row }, { data: cats }, { data: extraRows }, { data: ents }, { data: tagRows }] = await Promise.all([
    supabase.from("articles").select("*").eq("id", id).maybeSingle(),
    supabase.from("categories").select("id, slug, name, parent_id").order("sort_order"),
    supabase.from("article_categories").select("category_id").eq("article_id", id),
    supabase.from("entities").select("id, name, kind").eq("is_active", true).order("name").limit(500),
    supabase.from("article_entities").select("entity_id").eq("article_id", id),
  ]);
  if (!row) notFound();

  const sources = Array.isArray(row.sources) ? (row.sources as { title: string; url: string }[]) : [];
  const initial: ArticleFormValues = {
    id: row.id,
    title: row.title,
    slug: row.slug,
    summary: row.summary ?? "",
    body: row.body ?? "",
    categoryId: row.category_id ?? "",
    status: row.status as ArticleStatus,
    scheduledFor: row.scheduled_for,
    coverImageUrl: row.cover_image_url ?? "",
    coverImageAlt: row.cover_image_alt ?? "",
    coverImageCredit: (row.cover_image_credit as string | null) ?? "",
    coverImageCreditUrl: (row.cover_image_credit_url as string | null) ?? "",
    extraCategoryIds: ((extraRows ?? []) as { category_id: string }[]).map((r) => r.category_id),
    videoUrl: (row.video_url as string | null) ?? "",
    audioUrl: (row.audio_url as string | null) ?? "",
    images: ((Array.isArray(row.images) ? row.images : []) as { url: string; caption: string; credit?: string; creditUrl?: string }[]).map((i) => ({ url: i.url, caption: i.caption ?? "", credit: i.credit ?? "", creditUrl: i.creditUrl ?? "" })),
    kind: row.kind === "article" ? "article" : row.kind === "explainer" ? "explainer" : "news",
    commentsEnabled: Boolean(row.comments_enabled),
    sources: sources.map((s) => `${s.title} | ${s.url}`).join("\n"),
    correctionNote: row.correction_note ?? "",
    authorName: row.author_name ?? "",
    authorRole: row.author_role ?? "",
    isBreaking: Boolean(row.is_breaking),
    isFeatured: Boolean(row.is_featured),
    showInBell: Boolean(row.show_in_bell),
    sendToNewsletter: Boolean(row.send_to_newsletter),
    reviewNote: row.review_note ?? "",
    isAdmin,
    canPublishOwn: profile.role === "owner" && String(row.author_id ?? row.created_by ?? "") === ((await supabase.auth.getUser()).data.user?.id ?? "-"),
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">{initial.kind === "article" ? "Edit article" : initial.kind === "explainer" ? "Edit explainer" : "Edit story"}</h1>
        <StatusBadge status={initial.status} />
        <Link href={`/preview/${initial.id}`} target="_blank" className="inline-flex min-h-10 items-center rounded-full border border-line bg-bg-2 px-4 text-sm font-medium text-fg hover:border-fg-2/50">Preview on the site</Link>
        {initial.status === "published" ? (
          <Link href={storyPath(initial.kind, initial.slug)} className="text-sm text-accent-bright underline underline-offset-4">View on site</Link>
        ) : null}
      </div>
      {firstParam(query.saved) === "1" ? (
        <p role="status" className="mb-6 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Saved.</p>
      ) : null}
      {firstParam(query.sent) === "1" ? (
        <p role="status" className="mb-6 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Sent to the Review queue. It is now In review.</p>
      ) : null}
      {firstParam(query.error) ? (
        <p role="alert" className="mb-6 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-fg">{firstParam(query.error)}</p>
      ) : null}
      {initial.status === "draft" ? (
        <form action={submitForReview} className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg-2 p-4">
          <input type="hidden" name="id" value={initial.id} />
          <p className="text-sm text-fg-2">Saved your changes? Send this story to the Review queue.</p>
          <button type="submit" className="min-h-12 rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2">Send to review</button>
        </form>
      ) : null}
      {row.review_note ? (
        <p className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-fg">
          <strong>Reviewer note:</strong> {row.review_note as string}
        </p>
      ) : null}
      <ArticleForm initial={initial} categories={(cats ?? []) as Category[]} entities={(ents ?? []) as { id: string; name: string; kind: "company" | "person" | "topic" }[]} taggedEntityIds={((tagRows ?? []) as { entity_id: string }[]).map((r) => r.entity_id)} />

      <p className="mt-8 rounded-2xl border border-line bg-bg-2 p-4 text-sm text-fg-2">
        Approval and publishing happen in the <Link className="text-accent-bright underline underline-offset-4" href="/admin/review">Review queue</Link>.{" "}
        <Link className="text-accent-bright underline underline-offset-4" href={`/admin/articles/${initial.id}/revisions`}>Revision history</Link>
      </p>

      {isAdmin ? (
        <details className="mt-12 rounded-2xl border border-red-400/30 p-4">
          <summary className="cursor-pointer text-sm font-medium text-red-300">Delete this story…</summary>
          <form action={deleteArticle} className="mt-4">
            <input type="hidden" name="id" value={initial.id} />
            <p className="text-sm text-fg-2">This permanently removes the story. It can&apos;t be undone.</p>
            <button type="submit" className="mt-4 min-h-11 rounded-full bg-red-500 px-5 text-sm font-medium text-white hover:bg-red-600">
              Yes, delete it
            </button>
          </form>
        </details>
      ) : null}
    </div>
  );
}
