"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { loadReactionState, type ReactionState } from "@/lib/reactions/server";

const idSchema = z.string().uuid();

/** Like or un-like a story. Only for logged-in readers. */
export async function toggleLike(articleId: string): Promise<ReactionState | null> {
  const id = idSchema.safeParse(articleId);
  if (!id.success) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: mine } = await supabase.from("story_reactions").select("liked, stars").eq("article_id", id.data).eq("user_id", auth.user.id).maybeSingle();
  await supabase.from("story_reactions").upsert(
    { article_id: id.data, user_id: auth.user.id, liked: !mine?.liked, stars: mine?.stars ?? null, updated_at: new Date().toISOString() },
    { onConflict: "article_id,user_id" },
  );
  return loadReactionState(id.data);
}

/** Give a story 1 to 5 stars. Sending 0 removes the rating. */
export async function rateStory(articleId: string, stars: number): Promise<ReactionState | null> {
  const id = idSchema.safeParse(articleId);
  const n = z.number().int().min(0).max(5).safeParse(stars);
  if (!id.success || !n.success) return null;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return null;
  const { data: mine } = await supabase.from("story_reactions").select("liked").eq("article_id", id.data).eq("user_id", auth.user.id).maybeSingle();
  await supabase.from("story_reactions").upsert(
    { article_id: id.data, user_id: auth.user.id, liked: !!mine?.liked, stars: n.data === 0 ? null : n.data, updated_at: new Date().toISOString() },
    { onConflict: "article_id,user_id" },
  );
  return loadReactionState(id.data);
}
