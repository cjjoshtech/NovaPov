"use server";

import { z } from "zod";
import { randomBytes } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/auth/state";
import { APPLICATION_STATUSES, JOIN_CATEGORIES } from "@/lib/join/roles";

const schema = z.object({
  full_name: z.string().trim().min(1, "Please enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(200),
  country: z.string().trim().min(1, "Please enter your country.").max(100),
  category: z.enum(["newsroom", "creative", "technology", "audience", "media"]),
  role: z.string().trim().min(1, "Please choose a role.").max(100),
  skills: z.string().trim().min(10, "Please tell us a little about your skills.").max(3000),
  links: z.string().trim().max(2000).default(""),
  availability: z.string().trim().max(500).default(""),
  motivation: z.string().trim().min(10, "Please tell us why you want to join.").max(3000),
  contact_method: z.enum(["email", "whatsapp"]),
  contact_detail: z.string().trim().max(100).default(""),
});

export async function submitApplication(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) raw[k] = v;

  // Hidden field only bots fill in: pretend it worked.
  if (raw.website) return { status: "success", message: "Thank you. Your application has been received." };

  if (raw.age !== "on" || raw.terms !== "on" || raw.privacy !== "on") {
    return { status: "error", message: "Please tick all three confirmations at the bottom of the form.", values: raw };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors, values: raw };
  }
  const cat = JOIN_CATEGORIES.find((c) => c.id === parsed.data.category);
  if (!cat || !(cat.roles as readonly string[]).includes(parsed.data.role)) {
    return { status: "error", message: "Please choose a role from the list.", values: raw };
  }
  if (parsed.data.contact_method === "whatsapp" && parsed.data.contact_detail.length < 5) {
    return { status: "error", message: "Please add your WhatsApp number.", fieldErrors: { contact_detail: ["Add your WhatsApp number."] }, values: raw };
  }
  const reference = "NP-" + randomBytes(4).toString("hex").toUpperCase();
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("contributor_applications").insert({
      ...parsed.data,
      reference_code: reference,
      age_confirmed: true,
      consent_terms: true,
      consent_privacy: true,
    });
    if (error) {
      const many = /too many/i.test(error.message);
      return { status: "error", message: many ? "You have already sent several applications today. Please try again tomorrow." : "We couldn't send your application. Please try again in a moment.", values: raw };
    }
  } catch {
    return { status: "error", message: "We couldn't send your application. Please try again in a moment.", values: raw };
  }
  return { status: "success", message: `Thank you. Your application has been received. Your reference is ${reference}. Keep it in case you contact us. Applying does not guarantee selection, pay or any other benefit.` };
}

export async function updateApplication(formData: FormData) {
  const { requireAdmin } = await import("@/lib/auth/session");
  const { revalidatePath } = await import("next/cache");
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  const status = z.enum(APPLICATION_STATUSES).safeParse(formData.get("status"));
  const notes = z.string().max(5000).safeParse(formData.get("admin_notes") ?? "");
  if (!id.success || !status.success || !notes.success) return;
  const supabase = await createClient();
  await supabase.from("contributor_applications").update({ status: status.data, admin_notes: notes.data }).eq("id", id.data);
  revalidatePath("/admin/applications");
}

export async function deleteApplication(formData: FormData) {
  const { requireAdmin } = await import("@/lib/auth/session");
  const { revalidatePath } = await import("next/cache");
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("contributor_applications").delete().eq("id", id.data);
  revalidatePath("/admin/applications");
}
