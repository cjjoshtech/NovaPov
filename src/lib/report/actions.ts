"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";

export async function updateReport(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  const status = z.enum(["New", "Looking into it", "Fixed", "Closed"]).safeParse(formData.get("status"));
  const notes = z.string().max(5000).safeParse(formData.get("admin_notes") ?? "");
  if (!id.success || !status.success || !notes.success) return;
  const supabase = await createClient();
  await supabase.from("problem_reports").update({ status: status.data, admin_notes: notes.data }).eq("id", id.data);
  revalidatePath("/admin/feedback");
}

/** Deletes the report and its screenshots together. */
export async function deleteReport(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  const { data } = await supabase.from("problem_reports").select("images").eq("id", id.data).maybeSingle();
  const paths = Array.isArray(data?.images) ? (data.images as string[]).filter((p) => typeof p === "string") : [];
  if (paths.length > 0) await supabase.storage.from("problem-reports").remove(paths);
  await supabase.from("problem_reports").delete().eq("id", id.data);
  revalidatePath("/admin/feedback");
}
