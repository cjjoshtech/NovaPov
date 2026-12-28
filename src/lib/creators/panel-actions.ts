"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireCreator } from "@/lib/creators/guard";
import { countWords, MAX_WORDS } from "@/lib/admin/article-defaults";
import type { FormState } from "@/lib/auth/state";

const UUID = /^[0-9a-f-]{36}$/i;
const clean = (m: string) => (/violates|constraint|syntax|column|relation|function/i.test(m) ? "Something went wrong. Please check your text and try again." : m);

function parseSources(text: string) {
  const out: { title: string; url: string }[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [a, b] = line.includes("|") ? line.split("|").map((s) => s.trim()) : ["", line];
    const url = b ?? "";
    try {
      const u = new URL(url);
      if (u.protocol !== "https:" && u.protocol !== "http:") return null;
      out.push({ title: (a || u.hostname).slice(0, 200), url: u.toString() });
    } catch {
      return null;
    }
  }
  return out.length > 20 ? null : out;
}

function parseImages(text: string) {
  if (!text.trim()) return [];
  try {
    const v = JSON.parse(text);
    if (!Array.isArray(v) || v.length > 12) return null;
    return v.map((i) => ({
      url: String(i?.url ?? ""),
      caption: String(i?.caption ?? "").slice(0, 300),
      credit: String(i?.credit ?? "").slice(0, 150),
      creditUrl: /^https?:\/\//.test(String(i?.creditUrl ?? "")) ? String(i.creditUrl) : "",
    }));
  } catch {
    return null;
  }
}

export async function saveStory(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireCreator();
  const raw: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string" && !k.startsWith("$ACTION")) raw[k] = v;
  const id = raw.id && UUID.test(raw.id) ? raw.id : null;
  const category = raw.categoryId && UUID.test(raw.categoryId) ? raw.categoryId : null;
  const intent = raw.intent === "submit" ? "submit" : "draft";
  const extra = formData.getAll("extraCategoryIds").map(String).filter((x) => UUID.test(x));

  if (countWords(raw.body ?? "") > MAX_WORDS) return { status: "error", message: `The story is over ${MAX_WORDS.toLocaleString()} words.`, values: raw };
  const sources = parseSources(raw.sources ?? "");
  if (sources === null) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { sources: ["One per line: Title | https://link (max 20, links must start with http)."] }, values: raw };
  const images = parseImages(raw.images ?? "");
  if (images === null) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { images: ["Each image needs a valid link. Upload it again if it keeps failing."] }, values: raw };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("creator_save_story", {
    p_id: id,
    p_title: raw.title ?? "",
    p_summary: raw.summary ?? "",
    p_body: raw.body ?? "",
    p_category: category,
    p_cover: raw.coverImageUrl ?? "",
    p_cover_alt: raw.coverImageAlt ?? "",
    p_cover_credit: raw.coverImageCredit ?? "",
    p_cover_credit_url: raw.coverImageCreditUrl ?? "",
    p_comments: raw.commentsEnabled === "on",
    p_sources: sources,
    p_images: images,
    p_extra: extra,
  });
  if (error) return { status: "error", message: clean(error.message), values: raw };
  const sid = data as string;

  if (intent === "submit") {
    const { error: e2 } = await supabase.rpc("creator_submit_story", { p_id: sid });
    if (e2) redirect(`/creator/${sid}?problem=${encodeURIComponent(clean(e2.message))}`);
    revalidatePath("/creator");
    redirect("/creator?sent=1");
  }
  revalidatePath("/creator");
  redirect(`/creator/${sid}?saved=1`);
}

export async function deleteStory(formData: FormData) {
  await requireCreator();
  const id = String(formData.get("id") ?? "");
  if (!UUID.test(id)) return;
  const supabase = await createClient();
  await supabase.rpc("creator_delete_story", { p_id: id });
  revalidatePath("/creator");
}

export async function saveBio(formData: FormData) {
  const { creator } = await requireCreator();
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 400);
  const supabase = await createClient();
  await supabase.rpc("set_my_creator_bio", { p_bio: bio });
  revalidatePath("/creator/profile");
  revalidatePath(`/creators/${creator.handle}`);
  redirect("/creator/profile?saved=1");
}


const SOCIAL_KEYS = ["website", "x", "instagram", "tiktok", "youtube", "facebook", "linkedin", "telegram", "whatsapp"] as const;

export async function saveProfile(formData: FormData) {
  const { creator } = await requireCreator();
  const bio = String(formData.get("bio") ?? "").trim().slice(0, 400);
  const headline = String(formData.get("headline") ?? "").trim().slice(0, 80);
  const location = String(formData.get("location") ?? "").trim().slice(0, 60);
  const socials: Record<string, string> = {};
  for (const k of SOCIAL_KEYS) {
    let v = String(formData.get(`social_${k}`) ?? "").trim();
    if (!v) continue;
    if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
    v = v.replace(/^http:\/\//i, "https://");
    try {
      const u = new URL(v);
      if (u.protocol === "https:" && u.hostname.includes(".")) socials[k] = u.toString().slice(0, 200);
    } catch {}
  }
  const supabase = await createClient();
  await supabase.rpc("set_my_creator_profile", { p_bio: bio, p_headline: headline, p_location: location, p_socials: socials });
  revalidatePath("/creator");
  revalidatePath("/creator/profile");
  revalidatePath(`/creators/${creator.handle}`);
  redirect("/creator/profile?saved=1");
}
