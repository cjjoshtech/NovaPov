"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getProfile, getUser, requireEditor } from "@/lib/auth/session";
import type { FormState } from "@/lib/auth/state";

const schema = z.object({
  articleId: z.uuid(),
  body: z.string().trim().min(1, "Write a comment first.").max(2000, "Use 2000 characters or fewer."),
  parentId: z.uuid().optional(),
});

// Words that are blocked automatically. Matched on whole words, ignoring case and simple look-alike characters.
const BLOCKED = ["fuck", "fucking", "shit", "bitch", "bastard", "asshole", "dick", "pussy", "cunt", "slut", "whore", "nigger", "nigga", "faggot", "retard", "idiot", "stupid", "moron", "dumbass", "motherfucker", "kill yourself"];

function hasBadWords(text: string) {
  const t = ` ${text.toLowerCase().replace(/[@4]/g, "a").replace(/[1!|]/g, "i").replace(/0/g, "o").replace(/\$/g, "s").replace(/[^a-z\s]/g, " ").replace(/\s+/g, " ")} `;
  return BLOCKED.some((w) => t.includes(` ${w} `) || t.includes(` ${w}s `));
}

/** A signed-in reader leaves a comment. It shows straight away; rule-breaking comments are blocked. */
export async function addComment(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await getUser();
  if (!user) return { status: "error", message: "Please log in to comment." };
  const parsed = schema.safeParse({ articleId: formData.get("articleId"), body: formData.get("body"), parentId: formData.get("parentId") || undefined });
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors, values: { body: String(formData.get("body") ?? "") } };
  }
  if (hasBadWords(parsed.data.body)) {
    return { status: "error", message: "Your comment breaks our rules (insults or bad words). Please change it and try again.", values: { body: parsed.data.body } };
  }
  const profile = await getProfile();
  const supabase = await createClient();
  // Replies stay one level deep: replying to a reply attaches to the original comment.
  let parentId: string | null = null;
  if (parsed.data.parentId) {
    const { data: p } = await supabase.from("comments").select("id, parent_id, article_id").eq("id", parsed.data.parentId).eq("status", "approved").maybeSingle();
    if (!p || p.article_id !== parsed.data.articleId) return { status: "error", message: "That comment is no longer there.", values: { body: parsed.data.body } };
    parentId = (p.parent_id as string | null) ?? (p.id as string);
  }
  const { error } = await supabase.from("comments").insert({
    parent_id: parentId,
    article_id: parsed.data.articleId,
    user_id: user.id,
    author_name: (profile?.displayName ?? "").trim() || "Reader",
    body: parsed.data.body,
    status: "approved",
  });
  if (error) return { status: "error", message: /too fast|limit reached/i.test(error.message) ? error.message : "Comments are closed on this story, or something went wrong. Please try again.", values: { body: parsed.data.body } };
  refreshComments();
  return { status: "success", message: "Thanks. Your comment has been posted.", values: { body: "" } };
}

/** A signed-in reader likes or un-likes a comment. */
export async function toggleCommentLike(id: string): Promise<{ likes: number; liked: boolean } | null> {
  const user = await getUser();
  if (!user || !z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("toggle_comment_like", { p_id: id });
  const row = ((data ?? []) as { likes: number; liked: boolean }[])[0];
  if (error || !row) return null;
  return { likes: Number(row.likes), liked: row.liked };
}

function refreshComments() {
  revalidatePath("/admin/comments");
  revalidatePath("/news/[slug]", "page");
  revalidatePath("/articles/[slug]", "page");
}

export async function deleteComment(formData: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/comments");
  const supabase = await createClient();
  await supabase.from("comments").delete().eq("id", id.data);
  refreshComments();
  redirect("/admin/comments");
}
