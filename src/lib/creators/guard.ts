import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export type CreatorRow = { user_id: string; handle: string; bio: string | null; headline: string | null; location: string | null; socials: Record<string, string> | null };

/** Only approved, active creators get in. Everyone else is sent to the application page. */
export const requireCreator = cache(async () => {
  const user = await requireUser("/creator");
  const supabase = await createClient();
  const { data } = await supabase.from("creators").select("user_id, handle, bio, headline, location, socials").eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (!data) redirect("/creators/apply");
  return { user, creator: data as CreatorRow };
});
