"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { FormState } from "@/lib/auth/state";
import { sendEmail, escapeHtml } from "@/lib/newsletter/mailer";
import { CONTACT_EMAIL } from "@/lib/contact";

const schema = z.object({
  name: z.string().trim().min(1, "Please enter your name.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(200),
  subject: z.string().trim().max(200).default(""),
  message: z.string().trim().min(5, "Please write a short message.").max(5000, "Please keep it under 5,000 characters."),
});

export async function sendContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) raw[k] = v;
  const values = { name: raw.name ?? "", email: raw.email ?? "", subject: raw.subject ?? "", message: raw.message ?? "" };

  // Hidden field only bots fill in: pretend it worked.
  if (raw.website) return { status: "success", message: "Thank you. Your message has been sent." };

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("contact_messages").insert(parsed.data);
    if (error) return { status: "error", message: "We couldn't send your message. Please try again in a moment.", values };
  } catch {
    return { status: "error", message: "We couldn't send your message. Please try again in a moment.", values };
  }
  try {
    const d = parsed.data;
    const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#111"><p><b>New message from the NovaPov contact form</b></p><p><b>Name:</b> ${escapeHtml(d.name)}<br><b>Email:</b> ${escapeHtml(d.email)}<br><b>Subject:</b> ${escapeHtml(d.subject || "(none)")}</p><p>${escapeHtml(d.message).replace(/\n/g, "<br>")}</p><p style="color:#666;font-size:12px">Press Reply to answer ${escapeHtml(d.name)} directly.</p></div>`;
    await sendEmail(CONTACT_EMAIL, `NovaPov contact: ${d.subject || d.name}`.slice(0, 150), html, d.email);
  } catch { /* the message is already saved in the admin inbox */ }
  return { status: "success", message: "Thank you. Your message has been sent. We read every message." };
}

export async function deleteMessage(formData: FormData) {
  const { requireAdmin } = await import("@/lib/auth/session");
  const { revalidatePath } = await import("next/cache");
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("contact_messages").delete().eq("id", id.data);
  revalidatePath("/admin/messages");
}

export async function markMessageRead(formData: FormData) {
  const { requireAdmin } = await import("@/lib/auth/session");
  const { revalidatePath } = await import("next/cache");
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const read = formData.get("read") === "1";
  const supabase = await createClient();
  await supabase.from("contact_messages").update({ is_read: read }).eq("id", id.data);
  revalidatePath("/admin/messages");
}
