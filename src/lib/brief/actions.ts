"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";

const schema = z.object({
  id: z.string().uuid(),
  why_it_matters: z.string().trim().max(400),
});

/** Pin a story to the Daily Brief and set its "why it matters" line. */
export async function saveBriefStory(formData: FormData) {
  await requireAdmin();
  const parsed = schema.safeParse({ id: formData.get("id"), why_it_matters: formData.get("why_it_matters") ?? "" });
  if (!parsed.success) return;
  const supabase = await createClient();
  await supabase
    .from("articles")
    .update({ brief_pinned: formData.get("pinned") === "on", why_it_matters: parsed.data.why_it_matters || null })
    .eq("id", parsed.data.id);
  revalidatePath("/admin/brief");
  revalidatePath("/");
}
