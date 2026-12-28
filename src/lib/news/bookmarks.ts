"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/session";

/** Saves or un-saves a story for the signed-in person. */
export async function toggleBookmark(articleId: string) {
  const id = z.uuid().safeParse(articleId);
  if (!id.success) return { ok: false as const, reason: "invalid" as const };

  const user = await getUser();
  if (!user) return { ok: false as const, reason: "auth" as const };

  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("bookmarks")
    .select("article_id")
    .eq("user_id", user.id)
    .eq("article_id", id.data)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("bookmarks").delete().eq("user_id", user.id).eq("article_id", id.data);
    if (error) return { ok: false as const, reason: "error" as const };
    revalidatePath("/account/bookmarks");
    return { ok: true as const, saved: false };
  }

  const { error } = await supabase.from("bookmarks").insert({ user_id: user.id, article_id: id.data });
  if (error) return { ok: false as const, reason: "error" as const };
  revalidatePath("/account/bookmarks");
  return { ok: true as const, saved: true };
}
