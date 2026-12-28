"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";

const KEYS = { headline: "headline_size", body: "body_size", caption: "caption_size" } as const;

/** Site-wide text sizes (Normal / Large / Extra large) for headlines, story body and captions. */
export async function saveTextSize(formData: FormData) {
  await requireAdmin();
  const which = z.enum(["headline", "body", "caption"]).safeParse(formData.get("which"));
  const size = z.enum(["normal", "large", "xlarge"]).safeParse(formData.get("size"));
  if (!which.success || !size.success) redirect("/admin/settings");
  const supabase = await createClient();
  await supabase.from("site_settings").upsert({ key: KEYS[which.data], value: size.data }, { onConflict: "key" });
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function saveNavSize(formData: FormData) {
  await requireAdmin();
  const size = z.enum(["small", "medium", "large"]).safeParse(formData.get("size"));
  if (!size.success) redirect("/admin/settings");
  const supabase = await createClient();
  await supabase.from("site_settings").upsert({ key: "nav_size", value: size.data }, { onConflict: "key" });
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function saveListen(formData: FormData) {
  await requireAdmin();
  const v = formData.get("listen") === "off" ? "off" : "on";
  const supabase = await createClient();
  await supabase.from("site_settings").upsert({ key: "listen_enabled", value: v }, { onConflict: "key" });
  revalidatePath("/", "layout");
  redirect("/admin/settings?saved=1");
}

export async function saveHeadlineSize(formData: FormData) {
  formData.set("which", "headline");
  return saveTextSize(formData);
}
