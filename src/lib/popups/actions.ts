"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";

const popupSchema = z.object({
  title: z.string().trim().min(1).max(80),
  message: z.string().trim().min(1).max(300),
  button_label: z.string().trim().max(40).default(""),
  button_url: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || v.startsWith("/") || v.startsWith("https://"), "Link must start with / or https://")
    .default(""),
  interval_minutes: z.coerce.number().refine((n) => [3, 5, 10].includes(n)),
});

function read(formData: FormData) {
  const raw: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") raw[k] = v;
  return { raw, parsed: popupSchema.safeParse(raw), active: raw.active === "on" };
}

/** Creates a pop-up, or updates one when an id is sent. Only one pop-up can be on at a time. */
export async function savePopup(formData: FormData) {
  await requireAdmin();
  const { raw, parsed, active } = read(formData);
  if (!parsed.success) return;
  const supabase = await createClient();
  const id = z.string().uuid().safeParse(raw.id);
  let savedId: string | null = null;
  if (id.success) {
    await supabase.from("popups").update({ ...parsed.data, active }).eq("id", id.data);
    savedId = id.data;
  } else {
    const { data } = await supabase.from("popups").insert({ ...parsed.data, active }).select("id").single();
    savedId = data?.id ?? null;
  }
  if (active && savedId) await supabase.from("popups").update({ active: false }).neq("id", savedId);
  revalidatePath("/admin/popups");
}

export async function deletePopup(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("popups").delete().eq("id", id.data);
  revalidatePath("/admin/popups");
}

/** The "We're looking for" roles shown on the Join page: one per line, up to 5. */
export async function saveTopRoles(formData: FormData) {
  await requireAdmin();
  const text = z.string().max(600).safeParse(formData.get("roles") ?? "");
  if (!text.success) return;
  const lines = text.data.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 5).map((l) => l.slice(0, 100));
  const supabase = await createClient();
  await supabase.from("site_settings").upsert({ key: "join_top_roles", value: lines.join("\n") }, { onConflict: "key" });
  revalidatePath("/join");
  revalidatePath("/admin/popups");
}
