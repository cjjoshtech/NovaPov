"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireEditor } from "@/lib/auth/session";

const go = (path: string, key: "notice" | "error", msg: string): never => { revalidatePath(path); redirect(`${path}?${key}=${encodeURIComponent(msg)}`); };
const val = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" && v.trim() ? v.trim() : undefined; };
const refresh = () => { revalidatePath("/brief"); revalidatePath("/brief/[date]", "page"); revalidatePath("/admin/briefs"); };

export async function createBrief(f: FormData) {
  await requireEditor();
  const p = z.object({ brief_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), title: z.string().min(1).max(160), intro: z.string().max(600).optional() }).safeParse({ brief_date: val(f, "brief_date"), title: val(f, "title"), intro: val(f, "intro") });
  if (!p.success) return go("/admin/briefs", "error", "Choose a date and write a title.");
  const db = await createClient();
  const { data, error } = await db.from("daily_briefs").insert(p.data).select("id").single();
  if (error || !data) return go("/admin/briefs", "error", /duplicate|unique/i.test(error?.message ?? "") ? "There is already a brief for that date." : "Couldn't create the brief.");
  redirect(`/admin/briefs/${data.id}`);
}
export async function saveBrief(f: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(val(f, "id")); if (!id.success) return go("/admin/briefs", "error", "Invalid brief.");
  const path = `/admin/briefs/${id.data}`;
  const db = await createClient();
  const { error } = await db.from("daily_briefs").update({ title: val(f, "title") ?? "Daily Brief", intro: val(f, "intro") ?? null }).eq("id", id.data);
  return go(path, error ? "error" : "notice", error ? "Couldn't save (a published brief can't be edited; unpublish it first)." : "Saved.");
}
export async function addBriefStory(f: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(val(f, "id")), art = z.uuid().safeParse(val(f, "article_id"));
  if (!id.success || !art.success) return go("/admin/briefs", "error", "Choose a story.");
  const path = `/admin/briefs/${id.data}`; const db = await createClient();
  const { data: cur } = await db.from("daily_brief_items").select("position").eq("brief_id", id.data).order("position", { ascending: false }).limit(1);
  const position = (cur?.[0]?.position ?? 0) + 1;
  if (position > 12) return go(path, "error", "A brief can hold up to 12 stories.");
  const { error } = await db.from("daily_brief_items").insert({ brief_id: id.data, article_id: art.data, position, note: val(f, "note") ?? null });
  return go(path, error ? "error" : "notice", error ? "Couldn't add that story (already in the brief, or the brief is published)." : "Story added.");
}
export async function removeBriefStory(f: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(val(f, "id")), art = z.uuid().safeParse(val(f, "article_id"));
  if (!id.success || !art.success) return go("/admin/briefs", "error", "Invalid request.");
  const db = await createClient();
  const { error } = await db.from("daily_brief_items").delete().eq("brief_id", id.data).eq("article_id", art.data);
  return go(`/admin/briefs/${id.data}`, error ? "error" : "notice", error ? "Couldn't remove it." : "Removed.");
}
export async function briefStep(f: FormData) {
  const step = z.enum(["submit", "publish", "unpublish"]).safeParse(val(f, "step"));
  const id = z.uuid().safeParse(val(f, "id")); if (!step.success || !id.success) return go("/admin/briefs", "error", "Invalid request.");
  if (step.data === "submit") await requireEditor(); else await requireAdmin();
  const db = await createClient();
  const fn = step.data === "submit" ? "brief_submit" : step.data === "publish" ? "brief_publish" : "brief_unpublish";
  const { error } = await db.rpc(fn, { p_brief: id.data });
  refresh();
  return go(`/admin/briefs/${id.data}`, error ? "error" : "notice", error ? error.message.slice(0, 160) : step.data === "submit" ? "Sent for review." : step.data === "publish" ? "Brief published." : "Brief unpublished (back to draft).");
}
