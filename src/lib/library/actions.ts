"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireEditor, getUser } from "@/lib/auth/session";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const httpsUrl = z.string().url().max(1000).refine((u) => u.startsWith("https://"), "Links must start with https://");

/** Add a video or podcast to the library, from a pasted link or an uploaded file. */
export async function addLibraryItem(formData: FormData) {
  await requireEditor();
  const kind = z.enum(["video", "podcast"]).safeParse(s(formData, "kind"));
  const title = z.string().min(1).max(200).safeParse(s(formData, "title"));
  if (!kind.success || !title.success) redirect("/admin/library?error=" + encodeURIComponent("Give it a title."));
  const uploaded = kind.data === "video" ? s(formData, "videoUrl") : s(formData, "audioUrl");
  const link = httpsUrl.safeParse(s(formData, "mediaLink") || uploaded);
  if (!link.success) redirect("/admin/library?error=" + encodeURIComponent("Paste a link that starts with https://, or upload a file."));
  const user = await getUser();
  const supabase = await createClient();
  const { error } = await supabase.from("library_items").insert({
    kind: kind.data,
    title: title.data,
    description: s(formData, "description").slice(0, 600) || null,
    media_url: link.data,
    created_by: user?.id ?? null,
  });
  if (error) redirect("/admin/library?error=" + encodeURIComponent("Couldn't save it. Please try again."));
  revalidatePath("/videos");
  revalidatePath("/podcasts");
  redirect("/admin/library?notice=" + encodeURIComponent("Added to the library."));
}

export async function toggleLibraryItem(formData: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(s(formData, "id"));
  if (!id.success) redirect("/admin/library");
  const show = s(formData, "show") === "1";
  const supabase = await createClient();
  await supabase.from("library_items").update({ is_published: show }).eq("id", id.data);
  revalidatePath("/videos");
  revalidatePath("/podcasts");
  redirect("/admin/library?notice=" + encodeURIComponent(show ? "Shown on the site." : "Hidden from the site."));
}

export async function deleteLibraryItem(formData: FormData) {
  await requireAdmin();
  const id = z.uuid().safeParse(s(formData, "id"));
  if (!id.success) redirect("/admin/library");
  const supabase = await createClient();
  await supabase.from("library_items").delete().eq("id", id.data);
  revalidatePath("/videos");
  revalidatePath("/podcasts");
  redirect("/admin/library?notice=" + encodeURIComponent("Deleted."));
}
