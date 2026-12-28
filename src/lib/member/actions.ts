"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/session";

/** Follow or unfollow a topic (section) for the signed-in person. */
export async function toggleFollow(categoryId: string) {
  const id = z.uuid().safeParse(categoryId);
  if (!id.success) return { ok: false as const, reason: "invalid" as const };
  const user = await getUser();
  if (!user) return { ok: false as const, reason: "auth" as const };
  const db = await createClient();
  const { data: has } = await db.from("topic_follows").select("category_id").eq("user_id", user.id).eq("category_id", id.data).maybeSingle();
  if (has) {
    const { error } = await db.from("topic_follows").delete().eq("user_id", user.id).eq("category_id", id.data);
    if (error) return { ok: false as const, reason: "error" as const };
  } else {
    const { error } = await db.from("topic_follows").insert({ user_id: user.id, category_id: id.data });
    if (error) return { ok: false as const, reason: "error" as const };
  }
  revalidatePath("/for-you");
  revalidatePath("/account/notifications");
  return { ok: true as const, following: !has };
}

/** Saves notification and email-brief choices. */
export async function savePrefs(formData: FormData) {
  const user = await getUser();
  if (!user) return;
  const db = await createClient();
  await db.from("user_prefs").upsert({
    user_id: user.id,
    notify_breaking: formData.get("notify_breaking") === "on",
    notify_followed: formData.get("notify_followed") === "on",
    email_brief: formData.get("email_brief") === "on",
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });
  revalidatePath("/account/notifications");
}

/** Puts a saved story in a named folder (empty name = no folder). */
export async function setBookmarkFolder(formData: FormData) {
  const user = await getUser();
  const id = z.uuid().safeParse(formData.get("articleId"));
  if (!user || !id.success) return;
  const raw = String(formData.get("folder") ?? "").trim().slice(0, 40);
  const db = await createClient();
  await db.from("bookmarks").update({ folder: raw || null }).eq("user_id", user.id).eq("article_id", id.data);
  revalidatePath("/account/bookmarks");
}


/** Remembers that the signed-in person opened a story (for their reading history and For You). Does nothing when signed out. */
export async function recordRead(articleId: string) {
  const id = z.uuid().safeParse(articleId);
  if (!id.success) return;
  const user = await getUser();
  if (!user) return;
  const db = await createClient();
  await db.from("reading_history").upsert({ user_id: user.id, article_id: id.data, read_at: new Date().toISOString() }, { onConflict: "user_id,article_id" });
}

/** Clears the signed-in person's reading history. */
export async function clearHistory() {
  const user = await getUser();
  if (!user) return;
  const db = await createClient();
  await db.from("reading_history").delete().eq("user_id", user.id);
  revalidatePath("/account/history");
  revalidatePath("/for-you");
}
