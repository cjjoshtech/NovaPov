"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { cleanConfig } from "@/lib/links/config";

export async function saveLinkPage(formData: FormData) {
  await requireAdmin();
  let parsed: unknown = null;
  try {
    parsed = JSON.parse(String(formData.get("config") ?? ""));
  } catch {
    redirect(`/admin/links?error=${encodeURIComponent("Could not read the page. Try again.")}`);
  }
  const config = cleanConfig(parsed);
  const supabase = await createClient();
  const { error } = await supabase.from("link_page").upsert({ id: 1, config, updated_at: new Date().toISOString() });
  if (error) redirect(`/admin/links?error=${encodeURIComponent("Could not save. Try again.")}`);
  revalidatePath("/links");
  redirect("/admin/links?saved=1");
}
