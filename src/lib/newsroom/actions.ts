"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireStaff } from "@/lib/auth/session";
import { slugify } from "@/lib/news/format";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getProvider, type AiKind } from "@/lib/ai/provider";
import { fetchTopicFeeds } from "@/lib/newsroom/feeds";

function back(path: string, msg: string, isError = false): never {
  revalidatePath(path);
  redirect(`${path}?${isError ? "error" : "notice"}=${encodeURIComponent(msg)}`);
}
const s = (f: FormData, k: string) => { const v = f.get(k); return typeof v === "string" && v.trim() ? v.trim() : undefined; };
const url = z.string().url().refine((u) => /^https?:\/\//.test(u), "http(s) only");

// ---------- Sources & evidence ----------
export async function addSource(f: FormData) {
  const me = await requireStaff();
  const p = z.object({ title: z.string().min(2).max(300), url: url.optional(), publisher: z.string().max(200).optional(), kind: z.enum(["web","document","dataset","interview","official_statement","social","other"]) })
    .safeParse({ title: s(f,"title"), url: s(f,"url"), publisher: s(f,"publisher"), kind: s(f,"kind") ?? "web" });
  if (!p.success) back("/admin/sources", "Enter a title and, if given, a valid http(s) link.", true);
  const db = await createClient();
  const { error } = await db.from("sources").insert({ ...p.data, discovered_by: "human", created_by: me.user.id });
  back("/admin/sources", error ? "Couldn't save the source." : "Source added (unverified).", !!error);
}
export async function verifySource(f: FormData) {
  const me = await requireStaff();
  const status = z.enum(["in_review","verified","rejected","needs_followup"]).safeParse(s(f,"status"));
  const id = z.uuid().safeParse(s(f,"id"));
  if (!status.success || !id.success) back("/admin/sources", "Invalid request.", true);
  const db = await createClient();
  const patch = status.data === "verified" ? { verification_status: "verified", verified_by: me.user.id, verified_at: new Date().toISOString() } : { verification_status: status.data, verified_by: null, verified_at: null };
  const { error } = await db.from("sources").update(patch).eq("id", id.data);
  back("/admin/sources", error ? "Couldn't update." : "Source updated.", !!error);
}
export async function addEvidence(f: FormData) {
  await requireStaff();
  const p = z.object({ article_id: z.uuid(), source_id: z.uuid().optional(), claim: z.string().min(3).max(1000), evidence_text: z.string().max(4000).optional() })
    .safeParse({ article_id: s(f,"article_id"), source_id: s(f,"source_id"), claim: s(f,"claim"), evidence_text: s(f,"evidence_text") });
  if (!p.success) back("/admin/sources", "Pick a story and write the claim.", true);
  const db = await createClient();
  const { error } = await db.from("evidence_records").insert({ ...p.data, collected_by: "human" });
  back("/admin/sources", error ? "Couldn't save." : "Evidence recorded.", !!error);
}
export async function checkEvidence(f: FormData) {
  const me = await requireStaff();
  const st = z.enum(["supported","disputed","unsupported","corrected"]).safeParse(s(f,"status"));
  const id = z.uuid().safeParse(s(f,"id"));
  if (!st.success || !id.success) back("/admin/sources", "Invalid request.", true);
  const db = await createClient();
  const { error } = await db.from("evidence_records").update({ fact_check_status: st.data, checked_by: me.user.id, checked_at: new Date().toISOString() }).eq("id", id.data);
  back("/admin/sources", error ? "Couldn't update." : "Fact-check recorded.", !!error);
}

// ---------- AI jobs (record only; AI never publishes) ----------
/** One tap: the AI scans the web for the day's top stories in each section and leaves DRAFTS for a person to review. Never publishes. */
export async function runNewsScan() {
  const me = await requireStaff();
  const db = await createClient();
  const provider = getProvider();
  if (provider.name === "mock") back("/admin/ai", "The real AI isn't switched on yet.", true);
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await db.from("ai_jobs").select("id", { count: "exact", head: true }).gte("created_at", since);
  const room = 30 - (count ?? 0);
  if (room < 5) back("/admin/ai", "Not enough of today's 30-job limit left for a full scan. Try again tomorrow.", true);
  const topics = ["Technology", "Science", "Culture and entertainment", "Gaming", "Big Tech companies (Apple, Google, Microsoft, Amazon, Meta, Nvidia, Tesla, OpenAI)"];
  const feedKeys = ["Technology", "Science", "Culture", "Gaming", "Big Tech"];
  let firstError = "";
  const results = await Promise.all(topics.map(async (t, idx) => {
    const topic = `The single most important news story of the last 24 hours in ${t}`;
    const { data: job } = await db.from("ai_jobs").insert({ kind: "news_draft", provider: provider.name, status: "running", prompt_summary: topic, requested_by: me.user.id }).select("id").single();
    if (!job) return false;
    try {
      let r;
      try {
        r = await provider.run({ kind: "news_draft", topic, notes: "Pick one story that matters to a global audience. Prefer stories reported by several outlets." });
      } catch (searchErr) {
        // Live web search is not available on this key: write from real, current headlines taken from public news feeds instead.
        const items = await fetchTopicFeeds(feedKeys[idx] ?? "Technology");
        if (items.length === 0) throw searchErr;
        const list = items.map((i, n) => `${n + 1}. [${i.outlet}] ${i.title} - ${i.snippet} (${i.url})`).join("\n");
        const fb = await provider.run({ kind: "draft", topic, notes: `Use ONLY these real, current headlines. Choose the single most important one for a global audience and write an ORIGINAL news draft about it in your own words. Do not copy sentences. Do not add facts that are not in the items. Attribute to the outlet.\n${list}`.slice(0, 1900) });
        const sources = items.slice(0, 6).map((i) => ({ title: `${i.outlet}: ${i.title}`, url: i.url }));
        r = { ...fb, content: { ...fb.content, note: "AI-written from real headlines published today by the outlets listed in Sources. A person must open each source and check every claim before publishing.", sources } };
      }
      await db.from("ai_outputs").insert({ job_id: job.id, content: r.content });
      await db.from("ai_jobs").update({ status: "succeeded", model: r.model, tokens_in: r.tokensIn, tokens_out: r.tokensOut, cost_usd: r.costUsd, finished_at: new Date().toISOString() }).eq("id", job.id);
      return true;
    } catch (e) {
      const msg = String(e).slice(0, 400);
      await db.from("ai_jobs").update({ status: "failed", error: msg, finished_at: new Date().toISOString() }).eq("id", job.id);
      firstError ||= msg;
      return false;
    }
  }));
  const ok = results.filter(Boolean).length;
  back("/admin/ai", ok > 0 ? `${ok} of ${topics.length} drafts are ready below for review. Nothing was published.` : `The scan failed: ${firstError || "could not start the job"}`, ok === 0);
}

export async function runAiJob(f: FormData) {
  const me = await requireStaff();
  const p = z.object({ kind: z.enum(["research","news_draft","source_discovery","draft","summary","image_prompt","social_copy","quality_check"]), topic: z.string().min(3).max(300), notes: z.string().max(2000).optional(), article_id: z.uuid().optional() })
    .safeParse({ kind: s(f,"kind"), topic: s(f,"topic"), notes: s(f,"notes"), article_id: s(f,"article_id") });
  if (!p.success) back("/admin/ai", "Choose a task and enter a topic.", true);
  const db = await createClient();
  const provider = getProvider();
  if (provider.name !== "mock") {
    const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count } = await db.from("ai_jobs").select("id", { count: "exact", head: true }).gte("created_at", since);
    if ((count ?? 0) >= 30) back("/admin/ai", "Daily limit of 30 AI jobs reached. Try again tomorrow.", true);
  }
  const { data: job, error } = await db.from("ai_jobs").insert({ kind: p.data.kind, article_id: p.data.article_id ?? null, provider: provider.name, status: "running", prompt_summary: p.data.topic, requested_by: me.user.id }).select("id").single();
  if (error || !job) back("/admin/ai", "Couldn't start the job.", true);
  try {
    const r = await provider.run({ kind: p.data.kind as AiKind, topic: p.data.topic, notes: p.data.notes });
    await db.from("ai_outputs").insert({ job_id: job.id, article_id: p.data.article_id ?? null, content: r.content });
    await db.from("ai_jobs").update({ status: "succeeded", model: r.model, tokens_in: r.tokensIn, tokens_out: r.tokensOut, cost_usd: r.costUsd, finished_at: new Date().toISOString() }).eq("id", job.id);
  } catch (e) {
    await db.from("ai_jobs").update({ status: "failed", error: String(e).slice(0, 300), finished_at: new Date().toISOString() }).eq("id", job.id);
    back("/admin/ai", "The AI job failed.", true);
  }
  back("/admin/ai", "Output saved for human review. Nothing was published.");
}
function outputToText(content: Record<string, unknown>): string {
  const parts: string[] = ["*AI draft: not checked. A person must verify every claim, add real sources and rewrite before this can be published.*"];
  for (const [k, v] of Object.entries(content)) {
    if (k === "topic") continue;
    const title = k.replace(/_/g, " ");
    if (Array.isArray(v)) parts.push(`## ${title}\n\n${v.map((x) => `- ${x && typeof x === "object" ? Object.values(x as Record<string, unknown>).filter(Boolean).join(" ") : String(x)}`).join("\n")}`);
    else if (v && typeof v === "object") parts.push(`## ${title}\n\n${JSON.stringify(v)}`);
    else parts.push(`## ${title}\n\n${String(v)}`);
  }
  return parts.join("\n\n").slice(0, 20000);
}

export async function handleAiOutput(f: FormData) {
  const me = await requireStaff();
  const st = z.enum(["accepted_by_human","discarded_by_human"]).safeParse(s(f,"status"));
  const id = z.uuid().safeParse(s(f,"id"));
  if (!st.success || !id.success) back("/admin/ai", "Invalid request.", true);
  const db = await createClient();
  let draftId: string | null = null;
  if (st.data === "accepted_by_human") {
    // Accepting turns the AI output into a DRAFT story that a person edits and submits. It is never published from here.
    const { data: out } = await db.from("ai_outputs").select("content, article_id").eq("id", id.data).maybeSingle();
    if (!out) back("/admin/ai", "That output was not found.", true);
    if (out.article_id) draftId = out.article_id as string;
    else {
      const content = (out.content ?? {}) as Record<string, unknown>;
      const topic = typeof content.topic === "string" && content.topic ? content.topic : "Untitled";
      const slug = `${slugify(topic) || "draft"}-${Math.random().toString(36).slice(2, 7)}`;
      const ins = await db.from("articles").insert({ title: (typeof content.title === "string" && content.title ? `AI draft: ${content.title}` : `AI draft: ${topic}`).slice(0, 200), slug, kind: "news", summary: typeof content.summary === "string" ? content.summary.slice(0, 500) : null, body: typeof content.body === "string" && content.body ? `*AI draft: not checked. A person must verify every claim, add real sources and rewrite before this can be published.*\n\n${content.body}${Array.isArray(content.sources) && content.sources.length ? `\n\n## Sources the AI used (check each one)\n\n${(content.sources as { title?: string; url?: string }[]).slice(0, 12).map((x) => `- ${x.title ?? ""} ${x.url ?? ""}`.trim()).join("\n")}` : ""}`.slice(0, 20000) : outputToText(content), status: "draft" }).select("id").single();
      if (ins.error || !ins.data) back("/admin/ai", "Couldn't create the draft story.", true);
      draftId = ins.data.id as string;
    }
  }
  const { error } = await db.from("ai_outputs").update({ handoff_status: st.data, handled_by: me.user.id, handled_at: new Date().toISOString(), ...(draftId ? { article_id: draftId } : {}) }).eq("id", id.data);
  if (error) back("/admin/ai", "Couldn't update.", true);
  if (draftId) { revalidatePath("/admin/articles"); redirect(`/admin/articles/${draftId}?notice=${encodeURIComponent("Draft story created from the AI output. Edit it, add real sources, then submit it for review.")}`); }
  back("/admin/ai", "Discarded.");
}

// ---------- Media ----------
export async function registerMedia(input: { path: string; publicUrl: string; mime: string; bytes: number }) {
  const me = await requireStaff();
  const db = await createClient();
  const { error } = await db.from("media_assets").insert({ storage_path: input.path, public_url: input.publicUrl, mime_type: input.mime, bytes: input.bytes, uploaded_by: me.user.id });
  revalidatePath("/admin/media");
  return { ok: !error };
}
export async function updateMedia(f: FormData) {
  await requireStaff();
  const id = z.uuid().safeParse(s(f,"id"));
  if (!id.success) back("/admin/media", "Invalid request.", true);
  const db = await createClient();
  const { error } = await db.from("media_assets").update({ caption: s(f,"caption") ?? null, alt_text: s(f,"alt_text") ?? null, attribution: s(f,"attribution") ?? null, license: s(f,"license") ?? null }).eq("id", id.data);
  back("/admin/media", error ? "Couldn't save." : "Saved.", !!error);
}
export async function reviewMedia(f: FormData) {
  const me = await requireStaff();
  const st = z.enum(["approved","rejected","pending"]).safeParse(s(f,"status"));
  const id = z.uuid().safeParse(s(f,"id"));
  if (!st.success || !id.success) back("/admin/media", "Invalid request.", true);
  const db = await createClient();
  const patch = st.data === "pending" ? { review_status: "pending", reviewed_by: null, reviewed_at: null } : { review_status: st.data, reviewed_by: me.user.id, reviewed_at: new Date().toISOString() };
  const { error } = await db.from("media_assets").update(patch).eq("id", id.data);
  back("/admin/media", error ? "Add alt text before approving an image." : "Review recorded.", !!error);
}

// ---------- Ad Manager (no payments; paid tier only recorded by a human admin) ----------
export async function saveAdvertiser(f: FormData) {
  await requireAdmin();
  const name = s(f,"name");
  if (!name) back("/admin/ads", "Advertiser name is required.", true);
  const site = s(f,"website");
  if (site && !url.safeParse(site).success) back("/admin/ads", "Website must be an http(s) link.", true);
  const db = await createClient();
  const { error } = await db.from("advertisers").insert({ name, contact_email: s(f,"contact_email") ?? null, website: site ?? null });
  back("/admin/ads", error ? "Couldn't save." : "Advertiser added (free tier).", !!error);
}
export async function setEntitlement(f: FormData) {
  const me = await requireAdmin();
  const id = z.uuid().safeParse(s(f,"advertiser_id"));
  if (!id.success) back("/admin/ads", "Invalid request.", true);
  const tier = s(f,"tier") === "paid" ? "paid" : "free";
  const db = await createClient();
  const row: Record<string, unknown> = tier === "paid"
    ? { advertiser_id: id.data, tier, max_active_campaigns: Math.max(1, Number(s(f,"max") ?? 5) || 5), payment_reference: s(f,"payment_reference"), confirmed_by: me.user.id, confirmed_at: new Date().toISOString() }
    : { advertiser_id: id.data, tier, max_active_campaigns: 1, payment_reference: null, confirmed_by: null, confirmed_at: null };
  const { error } = await db.from("ad_entitlements").upsert(row);
  back("/admin/ads", error ? "Paid tier needs a payment reference you confirmed yourself." : "Entitlement recorded.", !!error);
}
export async function savePlacement(f: FormData) {
  await requireAdmin();
  const p = z.object({ slug: z.string().regex(/^[a-z0-9-]{2,40}$/), name: z.string().min(2).max(80) }).safeParse({ slug: s(f,"slug"), name: s(f,"name") });
  if (!p.success) back("/admin/ads", "Placement code: lowercase letters, numbers, dashes.", true);
  const db = await createClient();
  const { error } = await db.from("ad_placements").insert(p.data);
  back("/admin/ads", error ? "Couldn't save placement." : "Placement added.", !!error);
}
const AD_MEDIA: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "video/mp4": "mp4", "video/webm": "webm" };
export async function createAdMediaUpload(contentType: string, size: number) {
  await requireAdmin();
  const cfg = getSupabaseConfig();
  if (!cfg) return { ok: false as const, error: "The database isn't connected." };
  const ext = AD_MEDIA[contentType];
  if (!ext) return { ok: false as const, error: "Use a JPG, PNG or WebP picture, or an MP4 or WebM video." };
  const isVideo = contentType.startsWith("video/");
  const max = isVideo ? 25 * 1024 * 1024 : 5 * 1024 * 1024;
  if (!Number.isFinite(size) || size <= 0 || size > max) return { ok: false as const, error: isVideo ? "A video must be 25 MB or smaller." : "A picture must be 5 MB or smaller." };
  const path = `${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${ext}`;
  const db = await createClient();
  const { data, error } = await db.storage.from("ad-media").createSignedUploadUrl(path);
  if (error || !data) return { ok: false as const, error: "Couldn't start the upload. Please try again." };
  return { ok: true as const, path, token: data.token, publicUrl: `${cfg.url}/storage/v1/object/public/ad-media/${path}`, mediaType: (isVideo ? "video" : "image") as "video" | "image" };
}

const STORY_MEDIA: Record<string, string> = { "video/mp4": "mp4", "video/webm": "webm", "video/quicktime": "mov", "audio/webm": "webm", "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/m4a": "m4a", "audio/aac": "aac", "audio/mpeg": "mp3", "audio/mp3": "mp3", "audio/ogg": "ogg", "audio/wav": "wav", "audio/x-wav": "wav", "audio/3gpp": "3gp", "audio/amr": "amr" };
export async function createStoryMediaUpload(contentType: string, size: number) {
  await requireStaff();
  const cfg = getSupabaseConfig();
  if (!cfg) return { ok: false as const, error: "The database isn't connected." };
  const base = contentType.split(";")[0];
  const ext = STORY_MEDIA[base];
  if (!ext) return { ok: false as const, error: "Use an MP4 or WebM video, or an audio file." };
  if (!Number.isFinite(size) || size <= 0 || size > 50 * 1024 * 1024) return { ok: false as const, error: "The file must be 50 MB or smaller." };
  const path = `${new Date().getUTCFullYear()}/${crypto.randomUUID()}.${ext}`;
  const db = await createClient();
  const { data, error } = await db.storage.from("story-media").createSignedUploadUrl(path);
  if (error || !data) return { ok: false as const, error: "Couldn't start the upload. Please try again." };
  return { ok: true as const, path, token: data.token, contentType: base, publicUrl: `${cfg.url}/storage/v1/object/public/story-media/${path}` };
}

export async function saveCampaign(f: FormData) {
  await requireStaff();
  const p = z.object({ advertiser_id: z.uuid(), placement_id: z.uuid(), name: z.string().min(2).max(120), headline: z.string().min(2).max(140), body: z.string().max(300).optional(), image_url: url.optional(), target_url: url, sponsored_label: z.string().min(2).max(40).default("Sponsored"), starts_at: z.string().optional(), ends_at: z.string().optional(), media_type: z.enum(["none","image","video"]).default("none"), media_url: z.string().url().startsWith("https://").optional(), show_every_minutes: z.coerce.number().refine((n) => [3,5,10,15].includes(n)).default(5), max_per_visit: z.coerce.number().int().min(1).max(20).default(5) })
    .safeParse({ media_type: s(f,"media_type") ?? "none", media_url: s(f,"media_url"), show_every_minutes: s(f,"show_every_minutes") ?? "5", max_per_visit: s(f,"max_per_visit") ?? "5", advertiser_id: s(f,"advertiser_id"), placement_id: s(f,"placement_id"), name: s(f,"name"), headline: s(f,"headline"), body: s(f,"body"), image_url: s(f,"image_url"), target_url: s(f,"target_url"), sponsored_label: s(f,"sponsored_label") ?? "Sponsored", starts_at: s(f,"starts_at"), ends_at: s(f,"ends_at") });
  if (!p.success) back("/admin/ads", "Check the ad fields (links must be http(s)).", true);
  const db = await createClient();
  if (p.data.media_type !== "none" && !p.data.media_url) back("/admin/ads", "Upload the picture or video first.", true);
  const { error } = await db.from("ad_campaigns").insert({ ...p.data, media_url: p.data.media_type === "none" ? null : p.data.media_url, starts_at: p.data.starts_at || null, ends_at: p.data.ends_at || null, status: "draft" });
  back("/admin/ads", error ? "Couldn't save the ad (check the dates)." : "Ad saved as a draft.", !!error);
}
export async function setAdStatus(f: FormData) {
  await requireStaff();
  const st = z.enum(["draft","pending_review","active","paused","ended"]).safeParse(s(f,"status"));
  const id = z.uuid().safeParse(s(f,"id"));
  if (!st.success || !id.success) back("/admin/ads", "Invalid request.", true);
  const db = await createClient();
  const { error } = await db.rpc("ad_set_status", { p_campaign: id.data, p_status: st.data });
  back("/admin/ads", error ? "Only a human admin can activate an ad." : "Ad updated.", !!error);
}

// ---------- Distribution (manual-first) ----------
export async function prepareDistribution(f: FormData) {
  await requireStaff();
  const a = z.uuid().safeParse(s(f,"article_id")), ch = z.enum(["whatsapp","x","facebook","linkedin","instagram","tiktok","other"]).safeParse(s(f,"channel"));
  if (!a.success || !ch.success) back("/admin/distribution", "Pick a published story and a channel.", true);
  const db = await createClient();
  const { error } = await db.rpc("distribution_prepare", { p_article: a.data, p_channel: ch.data });
  back("/admin/distribution", error ? "Only published stories can be packaged." : "Package prepared. Copy it and post it yourself.", !!error);
}
export async function markPosted(f: FormData) {
  const me = await requireStaff();
  const id = z.uuid().safeParse(s(f,"id")), st = z.enum(["posted_manually","needs_correction","prepared"]).safeParse(s(f,"status"));
  if (!id.success || !st.success) back("/admin/distribution", "Invalid request.", true);
  const db = await createClient();
  const patch = st.data === "posted_manually" ? { status: st.data, posted_by: me.user.id, posted_at: new Date().toISOString() } : { status: st.data, posted_by: null, posted_at: null };
  const { error } = await db.from("distribution_packages").update(patch).eq("id", id.data);
  back("/admin/distribution", error ? "Couldn't update." : "Recorded.", !!error);
}
