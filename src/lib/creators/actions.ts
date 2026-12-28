"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type FollowResult = { ok: boolean; following: boolean; needsLogin?: boolean };

export async function toggleFollow(creatorId: string, handle: string): Promise<FollowResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, following: false, needsLogin: true };
  if (!/^[0-9a-f-]{36}$/i.test(creatorId)) return { ok: false, following: false };
  const safeHandle = handle.replace(/[^a-z0-9-]/gi, "").slice(0, 40);

  const { data: existing } = await supabase
    .from("creator_follows")
    .select("creator_id")
    .eq("follower_id", user.id)
    .eq("creator_id", creatorId)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from("creator_follows").delete().eq("follower_id", user.id).eq("creator_id", creatorId);
    revalidatePath(`/creators/${safeHandle}`);
    return { ok: !error, following: error ? true : false };
  }
  const { error } = await supabase.from("creator_follows").insert({ follower_id: user.id, creator_id: creatorId });
  revalidatePath(`/creators/${safeHandle}`);
  return { ok: !error, following: !error ? true : false };
}
