"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { slugify } from "@/lib/news/format";

const schema = z.object({
  title: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(80).default(""),
  summary: z.string().trim().min(1).max(500),
  body: z.string().trim().min(1).max(20000),
  takeaways: z.string().max(2000).default(""),
  terms: z.string().max(3000).default(""),
});

function lines(text: string, max: number) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, max);
}

/** Create or update an explainer. Terms are written one per line as "Term: definition". */
export async function saveExplainer(formData: FormData) {
  await requireAdmin();
  const raw: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") raw[k] = v;
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return;
  const d = parsed.data;
  const slug = slugify(d.slug || d.title);
  if (!slug) return;
  const takeaways = lines(d.takeaways, 6).map((t) => t.slice(0, 200));
  const terms = lines(d.terms, 10)
    .map((l) => {
      const i = l.indexOf(":");
      return i > 0 ? { term: l.slice(0, i).trim().slice(0, 60), definition: l.slice(i + 1).trim().slice(0, 300) } : null;
    })
    .filter((t): t is { term: string; definition: string } => !!t && !!t.definition);
  const publish = raw.publish === "on";
  const supabase = await createClient();
  const id = z.string().uuid().safeParse(raw.id);
  const fields = { title: d.title, slug, summary: d.summary, body: d.body, takeaways, terms, status: publish ? "published" : "draft" };
  if (id.success) {
    const { data: current } = await supabase.from("explainers").select("published_at").eq("id", id.data).maybeSingle();
    await supabase.from("explainers").update({ ...fields, published_at: publish ? current?.published_at ?? new Date().toISOString() : null }).eq("id", id.data);
  } else {
    await supabase.from("explainers").insert({ ...fields, published_at: publish ? new Date().toISOString() : null });
  }
  revalidatePath("/admin/explainers");
  revalidatePath("/explainers");
  revalidatePath("/");
}

export async function deleteExplainer(formData: FormData) {
  await requireAdmin();
  const id = z.string().uuid().safeParse(formData.get("id"));
  if (!id.success) return;
  const supabase = await createClient();
  await supabase.from("explainers").delete().eq("id", id.data);
  revalidatePath("/admin/explainers");
  revalidatePath("/explainers");
  revalidatePath("/");
}
