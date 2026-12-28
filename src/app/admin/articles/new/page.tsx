import type { Metadata } from "next";
import { ArticleForm } from "@/components/admin/ArticleForm";
import { EMPTY_ARTICLE } from "@/lib/admin/article-defaults";
import { ADMIN_ROLES, requireEditor } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/lib/news/types";

export const metadata: Metadata = { title: "New story" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function NewArticle({ searchParams }: Props) {
  const k = (await searchParams).kind;
  const kind = k === "article" ? "article" : k === "explainer" ? "explainer" : "news";
  const { profile } = await requireEditor();
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, slug, name, parent_id").order("sort_order");
  const { data: ents } = await supabase.from("entities").select("id, name, kind").eq("is_active", true).order("name").limit(500);
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-8 text-3xl font-semibold tracking-[-0.02em] text-fg">{kind === "article" ? "New article" : kind === "explainer" ? "New explainer" : "New story"}</h1>
      <ArticleForm initial={{ ...EMPTY_ARTICLE, kind, isAdmin: ADMIN_ROLES.includes(profile.role), canPublishOwn: profile.role === "owner" }} categories={(data ?? []) as Category[]} entities={(ents ?? []) as { id: string; name: string; kind: "company" | "person" | "topic" }[]} />
    </div>
  );
}
