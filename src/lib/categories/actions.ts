"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { slugify } from "@/lib/news/format";

function done(msg: string, isError = false): never {
  revalidatePath("/admin/categories");
  revalidatePath("/", "layout");
  redirect(`/admin/categories?${isError ? "error" : "notice"}=${encodeURIComponent(msg)}`);
}

/** Add a subcategory under one of the four primary categories. Top-level categories can never be added (database rule). */
export async function addSubcategory(formData: FormData) {
  await requireAdmin();
  const p = z.object({ parent: z.uuid(), name: z.string().trim().min(2).max(80) }).safeParse({ parent: formData.get("parent"), name: formData.get("name") });
  if (!p.success) done("Enter a name of at least 2 characters.", true);
  const supabase = await createClient();
  const { data: parent } = await supabase.from("categories").select("id, parent_id").eq("id", p.data.parent).maybeSingle();
  if (!parent || parent.parent_id) done("Subcategories can only be added under one of the four main categories.", true);
  const slug = slugify(p.data.name);
  if (!slug) done("That name has no usable letters.", true);
  const { error } = await supabase.from("categories").insert({ name: p.data.name, slug, parent_id: p.data.parent, sort_order: 2000 });
  done(error ? (error.code === "23505" ? "A category with that web address already exists." : "Couldn't add it.") : "Subcategory added.", !!error);
}

export async function renameCategory(formData: FormData) {
  await requireAdmin();
  const p = z.object({ id: z.uuid(), name: z.string().trim().min(2).max(80) }).safeParse({ id: formData.get("id"), name: formData.get("name") });
  if (!p.success) done("Enter a name of at least 2 characters.", true);
  const supabase = await createClient();
  const { error } = await supabase.from("categories").update({ name: p.data.name }).eq("id", p.data.id);
  done(error ? "Couldn't rename it." : "Renamed. The web address was kept so existing links still work.", !!error);
}

export async function setCategoryActive(formData: FormData) {
  await requireAdmin();
  const p = z.object({ id: z.uuid(), active: z.enum(["1", "0"]) }).safeParse({ id: formData.get("id"), active: formData.get("active") });
  if (!p.success) done("Invalid request.", true);
  const supabase = await createClient();
  const { data: row } = await supabase.from("categories").select("parent_id").eq("id", p.data.id).maybeSingle();
  if (!row?.parent_id) done("The four main categories cannot be switched off.", true);
  const { error } = await supabase.from("categories").update({ is_active: p.data.active === "1" }).eq("id", p.data.id);
  done(error ? "Couldn't update it." : p.data.active === "1" ? "Subcategory switched on." : "Subcategory switched off (existing stories stay where they are).", !!error);
}
