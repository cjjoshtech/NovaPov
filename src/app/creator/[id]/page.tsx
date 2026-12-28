import { notFound } from "next/navigation";
import { StoryForm } from "@/components/creators/StoryForm";
import { requireCreator } from "@/lib/creators/guard";
import { createClient } from "@/lib/supabase/server";
import { firstParam } from "@/lib/auth/redirect";

export const metadata = { title: "Edit story" };
type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function EditStoryPage({ params, searchParams }: Props) {
  const { user } = await requireCreator();
  const { id } = await params;
  const q = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();
  const [{ data: a }, { data: cats }, { data: extraRows }, { data: prof }] = await Promise.all([
    supabase.from("articles").select("*").eq("id", id).eq("created_by", user.id).maybeSingle(),
    supabase.from("categories").select("id, name, parent_id").eq("is_active", true).order("sort_order"),
    supabase.from("article_categories").select("category_id").eq("article_id", id),
    supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
  ]);
  if (!a) notFound();
  const locked = a.status === "published" || a.status === "scheduled" || ["approved", "scheduled_by_admin"].includes(a.lifecycle_state as string);
  const problem = firstParam(q.problem);
  const sources = Array.isArray(a.sources) ? (a.sources as { title: string; url: string }[]) : [];
  const images = (Array.isArray(a.images) ? a.images : []) as { url: string; caption?: string; credit?: string; creditUrl?: string }[];
  return (
    <div>
      <h1 className="text-2xl font-semibold text-fg md:text-3xl">Edit story</h1>
      {firstParam(q.saved) ? <p role="status" className="mt-4 rounded-2xl border border-emerald-400/30 bg-emerald-400/10 p-4 text-fg">Draft saved.</p> : null}
      {problem ? <p role="alert" className="mt-4 rounded-2xl border border-red-400/30 bg-red-400/10 p-4 text-fg">{problem.slice(0, 200)}</p> : null}
      {a.review_note && ["rejected", "revision_requested"].includes(a.lifecycle_state as string) ? <p className="mt-4 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-fg"><strong>Note from the team:</strong> {a.review_note as string}</p> : null}
      {a.lifecycle_state === "pending_admin_review" ? <p className="mt-4 text-sm text-fg-2">This story is waiting for review. Editing it takes it back to a draft, and you will need to send it again.</p> : null}
      {locked ? (
        <p className="mt-6 text-fg-2">This story has been approved by the team and can no longer be edited here.</p>
      ) : (
        <StoryForm
          byline={(prof?.display_name as string | null) ?? "You"}
          story={{
            id: a.id as string,
            title: a.title as string,
            summary: (a.summary as string | null) ?? "",
            body: (a.body as string | null) ?? "",
            categoryId: (a.category_id as string | null) ?? "",
            coverImageUrl: (a.cover_image_url as string | null) ?? "",
            coverImageAlt: (a.cover_image_alt as string | null) ?? "",
            coverImageCredit: (a.cover_image_credit as string | null) ?? "",
            coverImageCreditUrl: (a.cover_image_credit_url as string | null) ?? "",
            extraCategoryIds: ((extraRows ?? []) as { category_id: string }[]).map((r) => r.category_id),
            images: images.map((i) => ({ url: i.url, caption: i.caption ?? "", credit: i.credit ?? "", creditUrl: i.creditUrl ?? "" })),
            sources: sources.map((s) => `${s.title} | ${s.url}`).join("\n"),
            commentsEnabled: Boolean(a.comments_enabled),
          }}
          categories={(cats ?? []) as { id: string; name: string; parent_id: string | null }[]}
        />
      )}
    </div>
  );
}
