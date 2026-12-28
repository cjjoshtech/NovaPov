"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getUser, requireAdmin, requireEditor } from "@/lib/auth/session";
import { slugify } from "@/lib/news/format";
import { sendPushToAll } from "@/lib/push/send";
import { createPublicClient } from "@/lib/supabase/public";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/newsletter/mailer";
import { SITE_URL as NEWSLETTER_SITE_URL } from "@/lib/site";
import type { FormState } from "@/lib/auth/state";

// Publishing and scheduling are NOT form statuses any more: they happen only in the Review Queue through the secure database functions.
const STATUSES = ["draft", "in_review", "archived"] as const;
const ROLES = ["user", "editor", "content_manager", "analyst", "automation_manager", "super_admin", "owner"] as const;
const AUTHOR_ROLES = ["Reporter", "Editor", "Senior editor", "Guest writer", "Staff"] as const;
const IMAGE_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
import { telegramPost } from "@/lib/telegram";
const BUCKET = "article-images";
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const blank = (value: string | undefined) => (value === undefined || value.trim() === "" ? undefined : value);

function readForm(formData: FormData) {
  const data: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && !key.startsWith("$ACTION")) data[key] = value;
  }
  return data;
}

/** "Title | https://url" per line (or just a URL). Returns null if any line is invalid. */
function parseSources(text: string | undefined) {
  if (!text) return [];
  const sources: { title: string; url: string }[] = [];
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean)) {
    const [first, second] = line.includes("|") ? line.split("|").map((p) => p.trim()) : [undefined, line];
    const urlText = second ?? "";
    try {
      const url = new URL(urlText);
      if (url.protocol !== "https:" && url.protocol !== "http:") return null;
      sources.push({ title: (first || url.hostname).slice(0, 200), url: url.toString() });
    } catch {
      return null;
    }
  }
  return sources.length <= 20 ? sources : null;
}

/** datetime-local gives local time without a zone; the browser sends its UTC offset. */
function toUtcIso(local: string, tzOffsetMinutes: number) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(local);
  if (!match) return null;
  const [, y, mo, d, h, mi] = match.map(Number);
  const utc = Date.UTC(y, mo - 1, d, h, mi) + tzOffsetMinutes * 60_000;
  return Number.isFinite(utc) ? new Date(utc).toISOString() : null;
}

const articleSchema = z
  .object({
    id: z.uuid().optional(),
    title: z.string().trim().min(1, "Enter a headline.").max(200, "Use 200 characters or fewer."),
    slug: z.string().trim().toLowerCase().max(80, "Use 80 characters or fewer.").optional(),
    summary: z.string().trim().max(500, "Use 500 characters or fewer.").optional(),
    body: z.string().max(150_000, "That's too long. Split it into two stories."),
    kind: z.enum(["news", "article", "explainer"]).default("news"),
    commentsEnabled: z.enum(["on"]).optional(),
    coverImageCredit: z.string().trim().max(120).optional(),
    coverImageCreditUrl: z.string().trim().max(500).optional(),
    images: z.string().max(200000).optional(),
    categoryId: z.uuid().optional(),
    status: z.enum([...STATUSES, "published"]), // "published" is only the live story's current value; it never changes the status (workflow runs through database functions)
    scheduledFor: z.string().optional(),
    tzOffset: z.coerce.number().int().min(-840).max(840).default(0),
    coverImageUrl: z.string().max(1000).optional(),
    coverThumbUrl: z.string().max(1000).optional(),
    videoUrl: z.string().max(1000).optional(),
    audioUrl: z.string().max(1000).optional(),
    coverImageAlt: z.string().trim().max(200, "Use 200 characters or fewer.").optional(),
    sources: z.string().max(5000).optional(),
    correctionNote: z.string().trim().max(1000, "Use 1000 characters or fewer.").optional(),
    authorName: z.string().trim().max(80, "Use 80 characters or fewer.").optional(),
    authorRole: z.enum(AUTHOR_ROLES).optional(),
    isBreaking: z.enum(["on"]).optional(),
    isFeatured: z.enum(["on"]).optional(),
    showInBell: z.enum(["on"]).optional(),
    sendToNewsletter: z.enum(["on"]).optional(),
    reviewNote: z.string().trim().max(1000).optional(),
  })
  .superRefine((data, ctx) => {
    const live = data.status === "in_review";
    if (live && !data.summary) ctx.addIssue({ code: "custom", path: ["summary"], message: "Add a short summary before submitting for review." });
    const words = data.body.trim() ? data.body.trim().split(/\s+/).length : 0;
    if (words > 10_000) ctx.addIssue({ code: "custom", path: ["body"], message: `Keep it to 10,000 words or fewer (you have ${words.toLocaleString()}).` });
    if (live && data.body.trim().length === 0) ctx.addIssue({ code: "custom", path: ["body"], message: "Write the story before submitting for review." });
    if (live && !data.categoryId) ctx.addIssue({ code: "custom", path: ["categoryId"], message: "Choose a category before submitting for review." });
    if (data.coverImageUrl && !data.coverImageAlt) ctx.addIssue({ code: "custom", path: ["coverImageAlt"], message: "Describe the image for people who can't see it." });
  });

function revalidateNews(slugs: (string | undefined)[]) {
  revalidatePath("/");
  revalidatePath("/news");
  revalidatePath("/feed.xml");
  revalidatePath("/categories/[slug]", "page");
  revalidatePath("/articles");
  revalidatePath("/explainers");
  revalidatePath("/explainers/[slug]", "page");
  revalidatePath("/articles/[slug]", "page");
  revalidatePath("/sitemap.xml");
  revalidatePath("/api/push/latest");
  for (const slug of slugs) if (slug) revalidatePath(`/news/${slug}`);
}

const IMAGE_PREFIX = (base: string) => `${base}/storage/v1/object/public/${BUCKET}/`;

/** Gallery from the form: up to 50 images, each with a caption. Returns null if invalid. */
function parseImages(text: string | undefined, base: string) {
  if (!text) return [];
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const parsed = z
    .array(z.object({ url: z.string().max(1000), caption: z.string().trim().min(1).max(12000).refine((t) => t.split(/\s+/).length <= 1000), credit: z.string().trim().max(120).optional(), creditUrl: z.string().trim().max(500).optional() }))
    .max(50)
    .safeParse(raw);
  if (!parsed.success) return null;
  const out: { url: string; caption: string; credit?: string; creditUrl?: string }[] = [];
  for (const img of parsed.data) {
    if (!img.url.startsWith(IMAGE_PREFIX(base))) return null;
    let creditUrl: string | undefined;
    if (img.creditUrl) {
      try {
        const u = new URL(img.creditUrl);
        if (u.protocol !== "https:" && u.protocol !== "http:") return null;
        creditUrl = u.toString();
      } catch {
        return null;
      }
    }
    out.push({ url: img.url, caption: img.caption, ...(img.credit ? { credit: img.credit } : {}), ...(creditUrl ? { creditUrl } : {}) });
  }
  return out;
}

export async function saveArticle(_prev: FormState, formData: FormData): Promise<FormState> {
  const config = getSupabaseConfig();
  if (!config) return { status: "error", message: "The database isn't connected." };
  const { profile } = await requireEditor();
  const isAdmin = profile.role === "owner" || profile.role === "super_admin";

  const raw = readForm(formData);
  const values = { ...raw };
  const parsed = articleSchema.safeParse({
    id: blank(raw.id),
    title: raw.title ?? "",
    slug: blank(raw.slug),
    summary: blank(raw.summary),
    body: raw.body ?? "",
    categoryId: blank(raw.categoryId),
    status: raw.status,
    scheduledFor: blank(raw.scheduledFor),
    tzOffset: raw.tzOffset ?? "0",
    coverImageUrl: blank(raw.coverImageUrl),
    coverThumbUrl: blank(raw.coverThumbUrl),
    videoUrl: blank(raw.videoUrl),
    audioUrl: blank(raw.audioUrl),
    coverImageAlt: blank(raw.coverImageAlt),
    kind: blank(raw.kind),
    commentsEnabled: blank(raw.commentsEnabled),
    coverImageCredit: blank(raw.coverImageCredit),
    coverImageCreditUrl: blank(raw.coverImageCreditUrl),
    images: blank(raw.images),
    sources: blank(raw.sources),
    correctionNote: blank(raw.correctionNote),
    authorName: blank(raw.authorName),
    authorRole: blank(raw.authorRole),
    isBreaking: blank(raw.isBreaking),
    isFeatured: blank(raw.isFeatured),
    showInBell: blank(raw.showInBell),
    reviewNote: blank(raw.reviewNote),
  });
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }
  const data = parsed.data;
  // The button pressed decides the step (Save draft / Submit for review), so it never depends on the dropdown alone.
  const step = raw.intent === "in_review" || raw.intent === "draft" ? raw.intent : data.status;

  // Publishing is a separate, human-only action in the Review Queue. Editors may also not set flags.
  if (!isAdmin && (data.isBreaking || data.isFeatured)) {
    return { status: "error", message: "Only the owner or a super admin can set Breaking or Featured.", values };
  }

  const slug = data.slug ?? slugify(data.title);
  if (!slug || !SLUG_PATTERN.test(slug)) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { slug: ["Use only letters, numbers and single dashes."] }, values };
  }

  const sources = parseSources(data.sources);
  if (sources === null) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { sources: ["One per line: Title | https://link (max 20, links must start with http)."] }, values };
  }

  const images = parseImages(data.images, config.url);
  if (images === null) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { images: ["Each image needs a caption and a valid credit link. Upload it again if it keeps failing."] }, values };
  }
  let coverCreditUrl: string | null = null;
  if (data.coverImageCreditUrl) {
    try {
      const u = new URL(data.coverImageCreditUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") throw new Error("bad");
      coverCreditUrl = u.toString();
    } catch {
      return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { coverImageAlt: ["The credit link must start with http:// or https://."] }, values };
    }
  }

  if (data.coverImageUrl && !data.coverImageUrl.startsWith(`${config.url}/storage/v1/object/public/${BUCKET}/`)) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { coverImageUrl: ["Upload the image again."] }, values };
  }

  const supabase = await createClient();

  // When the correction note is added or changed, stamp when it happened.
  let existingSlug: string | undefined;
  let existingAvatar: string | null = null;
  let correctedAt: string | null = null;
  if (data.id) {
    const { data: existing } = await supabase
      .from("articles")
      .select("slug, correction_note, corrected_at, author_avatar_url")
      .eq("id", data.id)
      .maybeSingle();
    if (!existing) return { status: "error", message: "That story wasn't found, or you don't have permission to edit it.", values };
    existingSlug = existing.slug as string;
    existingAvatar = (existing.author_avatar_url as string | null) ?? null;
    const oldNote = (existing.correction_note as string | null) ?? null;
    correctedAt = data.correctionNote
      ? data.correctionNote !== oldNote
        ? new Date().toISOString()
        : ((existing.corrected_at as string | null) ?? new Date().toISOString())
      : null;
  } else if (data.correctionNote) {
    correctedAt = new Date().toISOString();
  }

  // The writer's profile picture is saved with the story so it shows beside the byline.
  let authorAvatar = existingAvatar;
  if (!authorAvatar) {
    const me = await getUser();
    if (me) {
      const { data: mine } = await supabase.from("profiles").select("avatar_url").eq("id", me.id).maybeSingle();
      authorAvatar = (mine?.avatar_url as string | null) ?? null;
    }
  }

  const contentFields = {
    title: data.title,
    summary: data.summary ?? null,
    body: data.body,
    category_id: data.categoryId ?? null,
    cover_image_url: data.coverImageUrl ?? null,
    cover_thumb_url: data.coverImageUrl ? (data.coverThumbUrl ?? null) : null,
    cover_image_alt: data.coverImageUrl ? (data.coverImageAlt ?? null) : null,
    images,
    sources,
  };
  const mediaBase = `${config.url}/storage/v1/object/public/story-media/`;
  if ((data.videoUrl && !data.videoUrl.startsWith(mediaBase)) || (data.audioUrl && !data.audioUrl.startsWith(mediaBase))) {
    return { status: "error", message: "Please upload the video or audio again.", values };
  }
  const otherFields = {
    video_url: data.videoUrl ?? null,
    audio_url: data.audioUrl ?? null,
    slug,
    kind: data.kind,
    comments_enabled: Boolean(data.commentsEnabled),
    cover_image_credit: data.coverImageUrl ? (data.coverImageCredit ?? null) : null,
    cover_image_credit_url: data.coverImageUrl ? coverCreditUrl : null,
    author_avatar_url: authorAvatar,
    correction_note: data.correctionNote ?? null,
    corrected_at: correctedAt,
    author_name: data.authorName ?? null,
    author_role: data.authorRole ?? null,
    is_breaking: isAdmin ? Boolean(data.isBreaking) : undefined,
    is_featured: isAdmin ? Boolean(data.isFeatured) : undefined,
    show_in_bell: isAdmin ? Boolean(data.showInBell) : undefined,
    send_to_newsletter: isAdmin ? Boolean(data.sendToNewsletter) : undefined,
    review_note: isAdmin ? (data.reviewNote ?? null) : undefined,
  };

  let articleId = data.id;
  let error: { code?: string; message?: string } | null = null;
  let isLive = false;
  if (data.id) {
    const { data: cur } = await supabase.from("articles").select("status").eq("id", data.id).maybeSingle();
    isLive = cur?.status === "published";
    if (isLive) {
      // A live story is never overwritten: the edit becomes a new revision that must be approved before it replaces the live text.
      const rev = await supabase.rpc("save_revision", { p_article: data.id, p_fields: contentFields });
      error = rev.error;
      if (!error) error = (await supabase.from("articles").update(otherFields).eq("id", data.id)).error;
    } else {
      error = (await supabase.from("articles").update({ ...contentFields, ...otherFields }).eq("id", data.id)).error;
    }
  } else {
    const ins = await supabase.from("articles").insert({ ...contentFields, ...otherFields, status: "draft" }).select("id").single();
    error = ins.error;
    articleId = ins.data?.id as string | undefined;
  }

  if (error || !articleId) {
    if (error?.code === "23505") {
      return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { slug: ["That web address is already used by another story."] }, values };
    }
    const msg = error?.message ?? "";
    if (/only|revision|approval|authorised/i.test(msg)) return { status: "error", message: msg.slice(0, 200), values };
    return { status: "error", message: "We couldn't save the story. Check you're still signed in and try again.", values };
  }

  // Workflow step requested by the form (all go through database functions, never a direct status write).
  if (!isLive) {
    if (step === "in_review") {
      const r = await supabase.rpc("set_preparation_state", { p_article: articleId, p_state: "pending_admin_review" });
      if (r.error) return { status: "error", message: r.error.message.slice(0, 200), values };
    } else if (data.status === "archived") {
      const r = await supabase.rpc("archive_article", { p_article: articleId });
      if (r.error) return { status: "error", message: "Only the owner or a super admin can archive a story.", values };
    } else {
      await supabase.rpc("set_preparation_state", { p_article: articleId, p_state: "draft_ready" });
    }
  }

  // Owner only: the owner's own stories skip review. Publish now or schedule straight from the editor.
  if (profile.role === "owner" && (raw.intent === "publish" || raw.intent === "schedule")) {
    let when: string | null = null;
    if (raw.intent === "schedule") {
      const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/.exec(raw.scheduledFor ?? "");
      if (!m) return { status: "error", message: "Pick a date and time to schedule, then press Schedule.", values };
      const ms = Date.parse(`${m[1]}T${m[2]}:00Z`) + Number(raw.tzOffset ?? 0) * 60_000;
      if (!Number.isFinite(ms) || ms <= Date.now() + 30_000) return { status: "error", message: "Pick a time in the future.", values };
      when = new Date(ms).toISOString();
    }
    const pr = await supabase.rpc("publish_own_story", { p_article: articleId, p_when: when });
    if (pr.error) return { status: "error", message: pr.error.message.slice(0, 200), values };
    if (!when) await announceNew(supabase, articleId);
  }

  // Extra categories ("also show in"): replace the story's list with the ticked ones.
  const extraIds = formData.getAll("extraCategoryIds").filter((x): x is string => typeof x === "string" && z.uuid().safeParse(x).success && x !== data.categoryId);
  // Companies and people tagged in the story. Ticking a company also files the story under that company in Big Tech.
  if (formData.get("entitiesPresent")) {
    const entIds = [...new Set(formData.getAll("entityIds").filter((x): x is string => typeof x === "string" && z.uuid().safeParse(x).success))];
    await supabase.from("article_entities").delete().eq("article_id", articleId);
    if (entIds.length) {
      await supabase.from("article_entities").insert(entIds.map((entity_id) => ({ article_id: articleId, entity_id })));
      const { data: comps } = await supabase.from("entities").select("slug").in("id", entIds).eq("kind", "company");
      const slugs = (comps ?? []).map((c) => c.slug as string);
      if (slugs.length) {
        const { data: cats } = await supabase.from("categories").select("id").in("slug", slugs);
        for (const c of cats ?? []) if (c.id !== data.categoryId) extraIds.push(c.id as string);
      }
    }
  }
  await supabase.from("article_categories").delete().eq("article_id", articleId);
  if (extraIds.length) await supabase.from("article_categories").insert([...new Set(extraIds)].map((category_id) => ({ article_id: articleId, category_id })));

  revalidateNews([slug, existingSlug]);
  redirect(`/admin/articles/${articleId}?saved=1`);
}

/** Owner/super_admin: approve the CURRENT revision. Approval does not publish; publishing is a separate action. */
export async function approveArticle(formData: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/review");
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_decision", { p_article: id.data, p_decision: "approve" });
  redirect(error ? `/admin/review?error=${encodeURIComponent(error.message.slice(0, 120))}` : "/admin/review?notice=approved");
}

/** Owner/super_admin: request a revision with a note. */
export async function sendBackArticle(formData: FormData) {
  await requireEditor();
  const parsed = z.object({ id: z.uuid(), note: z.string().trim().max(1000) }).safeParse({ id: formData.get("id"), note: formData.get("note") });
  if (!parsed.success) redirect("/admin/review");
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_decision", { p_article: parsed.data.id, p_decision: "request_revision", p_note: parsed.data.note });
  redirect(error ? `/admin/review?error=${encodeURIComponent(error.message.slice(0, 120))}` : "/admin/review?notice=revision-requested");
}

export async function rejectArticle(formData: FormData) {
  await requireEditor();
  const parsed = z.object({ id: z.uuid(), note: z.string().trim().max(1000) }).safeParse({ id: formData.get("id"), note: formData.get("note") });
  if (!parsed.success) redirect("/admin/review");
  const supabase = await createClient();
  const { error } = await supabase.rpc("review_decision", { p_article: parsed.data.id, p_decision: "reject", p_note: parsed.data.note });
  redirect(error ? `/admin/review?error=${encodeURIComponent(error.message.slice(0, 120))}` : "/admin/review?notice=rejected");
}

/** Publish an APPROVED revision now, or schedule it. The database refuses unless the exact current revision is approved. */
export async function publishApproved(formData: FormData) {
  await requireEditor();
  const parsed = z.object({ id: z.uuid(), when: z.string().optional(), tz: z.coerce.number().int().min(-840).max(840).default(0) })
    .safeParse({ id: formData.get("id"), when: blank(formData.get("when")?.toString()), tz: formData.get("tzOffset") ?? "0" });
  if (!parsed.success) redirect("/admin/review");
  const when = parsed.data.when ? toUtcIso(parsed.data.when, parsed.data.tz) : null;
  if (parsed.data.when && (!when || new Date(when).getTime() <= Date.now())) redirect("/admin/review?error=" + encodeURIComponent("Choose a time in the future."));
  const supabase = await createClient();
  const { data: existing } = await supabase.from("articles").select("slug").eq("id", parsed.data.id).maybeSingle();
  const { error } = await supabase.rpc("publish_article", { p_article: parsed.data.id, p_when: when });
  if (error) redirect(`/admin/review?error=${encodeURIComponent(error.message.slice(0, 120))}`);
  revalidateNews([existing?.slug as string | undefined]);
  if (!when) {
    // Tell everyone who turned on alerts. A push problem must never block publishing.
    try {
      const { data: subs } = await supabase.from("push_subscriptions").select("id, endpoint").limit(5000);
      const result = await sendPushToAll((subs ?? []) as { id: string; endpoint: string }[]);
      if (result.configured && result.dead && result.dead.length > 0) await supabase.from("push_subscriptions").delete().in("id", result.dead.slice(0, 500));
    } catch {
      /* ignore */
    }
  }
  let mailNote = "";
  if (!when) {
    // Email the newsletter list if "Send to newsletter" was ticked. A mail problem must never block publishing.
    try {
      const { data: art } = await supabase.from("articles").select("slug, title, summary, cover_image_url, send_to_newsletter, newsletter_sent_at").eq("id", parsed.data.id).maybeSingle();
      if (art?.send_to_newsletter && !art.newsletter_sent_at) {
        await supabase.from("articles").update({ newsletter_sent_at: new Date().toISOString() }).eq("id", parsed.data.id);
        const secret = process.env.NEWSLETTER_CRON_SECRET?.trim();
        const pub = createPublicClient();
        if (secret && pub) {
          const { data: recips } = await pub.rpc("newsletter_digest_recipients", { p_secret: secret });
          const base = NEWSLETTER_SITE_URL ?? "https://www.novapov.com";
          const link = `${base}/news/${art.slug}`;
          const html = (unsub: string) =>
            emailLayout({
              headline: escapeHtml(String(art.title)),
              imageUrl: art.cover_image_url ? escapeHtml(String(art.cover_image_url)) : undefined,
              bodyHtml: art.summary ? escapeHtml(String(art.summary)) : "",
              buttonUrl: link,
              buttonLabel: "Read the full story",
              unsubscribeUrl: unsub,
            });
          let sent = 0;
          for (const sub of (recips ?? []) as { email: string; unsubscribe_token: string | null }[]) {
            const unsub = sub.unsubscribe_token ? `${base}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}` : base;
            const res = await sendEmail(sub.email, String(art.title), html(unsub));
            if (res.ok) sent += 1;
            await new Promise((r) => setTimeout(r, 550));
          }
          mailNote = `&mailed=${sent}`;
        }
      }
    } catch {
      /* ignore */
    }
  }
  if (!when) {
    // Post to the NovaPov Telegram channel once (needs TELEGRAM_BOT_TOKEN). A Telegram problem must never block publishing.
    try {
      const { data: tg } = await supabase.from("articles").select("slug, title, summary, cover_image_url, telegram_sent_at").eq("id", parsed.data.id).maybeSingle();
      if (tg && !tg.telegram_sent_at && process.env.TELEGRAM_BOT_TOKEN) {
        await supabase.from("articles").update({ telegram_sent_at: new Date().toISOString() }).eq("id", parsed.data.id);
        await telegramPost({ slug: String(tg.slug), title: String(tg.title), summary: tg.summary ? String(tg.summary) : "", cover: tg.cover_image_url ? String(tg.cover_image_url) : "" });
      }
    } catch {
      /* ignore */
    }
  }
  redirect(`/admin/review?notice=${when ? "scheduled" : "published"}${mailNote}`);
}

export async function unpublishStory(formData: FormData) {
  await requireEditor();
  const parsed = z.object({ id: z.uuid(), reason: z.string().trim().min(3).max(1000) }).safeParse({ id: formData.get("id"), reason: formData.get("reason") });
  if (!parsed.success) redirect("/admin/review?error=" + encodeURIComponent("Give a reason (at least 3 characters)."));
  const supabase = await createClient();
  const { data: existing } = await supabase.from("articles").select("slug").eq("id", parsed.data.id).maybeSingle();
  const { error } = await supabase.rpc("unpublish_article", { p_article: parsed.data.id, p_reason: parsed.data.reason });
  revalidateNews([existing?.slug as string | undefined]);
  redirect(error ? `/admin/review?error=${encodeURIComponent(error.message.slice(0, 120))}` : "/admin/review?notice=unpublished");
}

/** Sends a saved story to the Review queue. Separate from the big editor form so it never depends on it. */
export async function submitForReview(formData: FormData): Promise<void> {
  await requireEditor();
  const id = String(formData.get("id") ?? "");
  if (!z.uuid().safeParse(id).success) redirect("/admin/articles");
  const supabase = await createClient();
  const r = await supabase.rpc("set_preparation_state", { p_article: id, p_state: "pending_admin_review" });
  if (r.error) redirect(`/admin/articles/${id}?error=${encodeURIComponent(r.error.message.slice(0, 160))}`);
  redirect(`/admin/articles/${id}?sent=1`);
}

export async function deleteArticle(formData: FormData) {
  await requireAdmin();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) redirect("/admin/articles");

  const supabase = await createClient();
  const { data: existing } = await supabase.from("articles").select("slug").eq("id", id.data).maybeSingle();
  await supabase.from("articles").delete().eq("id", id.data);
  revalidateNews([existing?.slug as string | undefined]);
  redirect("/admin/articles?notice=deleted");
}

/** Approved creators may upload story images too; everyone else must be an editor. */
async function requireWriter() {
  const user = await getUser();
  if (!user) redirect("/login?next=/creator");
  const supabase = await createClient();
  const { data } = await supabase.from("creators").select("user_id").eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (data) return;
  await requireEditor();
}

/** Hands the browser a one-time permission to upload one image straight to storage. */
/** Copy an image from a web link into NovaPov's own storage, so a cover can be pasted instead of uploaded. */
export async function importImageFromUrl(link: string) {
  const config = getSupabaseConfig();
  if (!config) return { ok: false as const, error: "The database isn't connected." };
  await requireWriter();
  let url: URL;
  try { url = new URL(link.trim()); } catch { return { ok: false as const, error: "That isn't a web link." }; }
  if (url.protocol !== "https:") return { ok: false as const, error: "The link must start with https://" };
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || /^(\d{1,3}\.){3}\d{1,3}$/.test(host) || host.endsWith(".local") || host.endsWith(".internal")) return { ok: false as const, error: "That link can't be used." };
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10000), redirect: "follow", headers: { "User-Agent": "NovaPovImageImport/1.0", Accept: "image/*" } });
    if (!res.ok) return { ok: false as const, error: "Couldn't download that image." };
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    const extension = IMAGE_TYPES[type];
    if (!extension) return { ok: false as const, error: "That link isn't a JPG, PNG or WebP image. Right-click the image and copy the image address." };
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) return { ok: false as const, error: "The image must be 5 MB or smaller." };
    const path = `${new Date().getUTCFullYear()}/${randomUUID()}.${extension}`;
    const supabase = await createClient();
    const { error } = await supabase.storage.from(BUCKET).upload(path, bytes, { contentType: type });
    if (error) return { ok: false as const, error: "Couldn't save the image. Please try again." };
    return { ok: true as const, publicUrl: `${config.url}/storage/v1/object/public/${BUCKET}/${path}` };
  } catch {
    return { ok: false as const, error: "Couldn't download that image." };
  }
}

export async function createUploadUrl(contentType: string, size: number) {
  const config = getSupabaseConfig();
  if (!config) return { ok: false as const, error: "The database isn't connected." };
  await requireWriter();

  const extension = IMAGE_TYPES[contentType];
  if (!extension) return { ok: false as const, error: "Use a JPG, PNG or WebP image." };
  if (!Number.isFinite(size) || size <= 0 || size > MAX_IMAGE_BYTES) {
    return { ok: false as const, error: "The image must be 5 MB or smaller." };
  }

  const path = `${new Date().getUTCFullYear()}/${randomUUID()}.${extension}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false as const, error: "Couldn't start the upload. Please try again." };

  return {
    ok: true as const,
    path,
    token: data.token,
    publicUrl: `${config.url}/storage/v1/object/public/${BUCKET}/${path}`,
  };
}

export async function setUserRole(formData: FormData) {
  await requireAdmin();
  const parsed = z
    .object({ userId: z.uuid(), role: z.enum(ROLES) })
    .safeParse({ userId: formData.get("userId"), role: formData.get("role") });
  if (!parsed.success) redirect("/admin/users?error=invalid");

  const supabase = await createClient();
  const { error } = await supabase.rpc("set_user_role", {
    target_user: parsed.data.userId,
    new_role: parsed.data.role,
  });

  revalidatePath("/admin/users");
  redirect(error ? `/admin/users?error=${encodeURIComponent(error.message.slice(0, 120))}` : "/admin/users?notice=updated");
}


/** After a story goes live straight from the editor: post it to Telegram and email the newsletter (if ticked). Never blocks publishing. */
async function announceNew(supabase: Awaited<ReturnType<typeof createClient>>, id: string) {
  try {
    const { data: art } = await supabase.from("articles").select("slug, title, summary, cover_image_url, send_to_newsletter, newsletter_sent_at, telegram_sent_at").eq("id", id).maybeSingle();
    if (!art) return;
    if (!art.telegram_sent_at && process.env.TELEGRAM_BOT_TOKEN) {
      await supabase.from("articles").update({ telegram_sent_at: new Date().toISOString() }).eq("id", id);
      await telegramPost({ slug: String(art.slug), title: String(art.title), summary: art.summary ? String(art.summary) : "", cover: art.cover_image_url ? String(art.cover_image_url) : "" });
    }
    if (art.send_to_newsletter && !art.newsletter_sent_at) {
      await supabase.from("articles").update({ newsletter_sent_at: new Date().toISOString() }).eq("id", id);
      const secret = process.env.NEWSLETTER_CRON_SECRET?.trim();
      const pub = createPublicClient();
      if (secret && pub) {
        const { data: recips } = await pub.rpc("newsletter_digest_recipients", { p_secret: secret });
        const base = NEWSLETTER_SITE_URL ?? "https://www.novapov.com";
        const link = `${base}/news/${art.slug}`;
        for (const sub of (recips ?? []) as { email: string; unsubscribe_token: string | null }[]) {
          const unsub = sub.unsubscribe_token ? `${base}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}` : base;
          const html = emailLayout({ headline: escapeHtml(String(art.title)), imageUrl: art.cover_image_url ? escapeHtml(String(art.cover_image_url)) : undefined, bodyHtml: art.summary ? escapeHtml(String(art.summary)) : "", buttonUrl: link, buttonLabel: "Read the full story", unsubscribeUrl: unsub });
          await sendEmail(sub.email, String(art.title), html);
          await new Promise((r) => setTimeout(r, 550));
        }
      }
    }
  } catch {
    /* ignore */
  }
}
