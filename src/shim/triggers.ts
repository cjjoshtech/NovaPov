/** The database triggers, written in code (run before/after every write through the compatibility layer). */
import type { Db } from "./db";
import { PgThrow } from "./db";
import { canPublish, type Ctx } from "./policies";

export type W = { ctx: Ctx; db: Db; tok: boolean };
type Row = Record<string, any>;

const HUMAN_ONLY = ["approved", "scheduled_by_admin", "published_by_admin", "corrected", "unpublished", "rejected", "revision_requested"];
const nowIso = () => new Date().toISOString();
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

async function countRows(db: Db, table: string, build: (b: any) => any) {
  const { count } = await build(db.definer().from(table).select("id", { count: "exact", head: true }));
  return count ?? 0;
}

export async function audit(db: Db, ctx: Ctx, action: string, article: string | null, rev: number | null, detail: unknown = {}) {
  await db.definer().from("editorial_audit_log").insert({
    actor: ctx.uid,
    actor_role: ctx.role,
    action,
    article_id: article,
    revision_no: rev,
    detail: detail ?? {},
    at: nowIso(),
  });
}

function readingMinutes(body: unknown) {
  const words = String(body ?? "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export async function beforeWrite(table: string, op: "insert" | "update" | "delete", w: W, row: Row | null, old: Row | null) {
  const { ctx, db, tok } = w;
  if (table === "editorial_audit_log" && op !== "insert") throw new PgThrow("The editorial audit log is append-only.");
  if (op === "delete" || !row) return;

  switch (table) {
    case "articles": {
      if (row.status === "published" && !row.published_at) row.published_at = nowIso();
      if (op === "insert" && !row.author_id) row.author_id = ctx.uid;
      row.updated_at = nowIso();
      if (op === "insert" && !row.created_by) row.created_by = ctx.uid;
      row.updated_by = ctx.uid;
      row.reading_minutes = readingMinutes(row.body);
      // articles_enforce_approval
      if (op === "insert") {
        if ((["published", "scheduled"].includes(row.status) || HUMAN_ONLY.includes(row.lifecycle_state)) && !tok)
          throw new PgThrow("New stories cannot start approved, scheduled or published.");
        return;
      }
      if (!old) return;
      if (
        (row.lifecycle_state !== old.lifecycle_state && HUMAN_ONLY.includes(row.lifecycle_state) && !tok) ||
        (row.status !== old.status && ["published", "scheduled"].includes(row.status) && !tok)
      )
        throw new PgThrow("Approval, scheduling and publishing are only possible through the editorial functions by an authorised human.");
      const contentKeys = ["title", "summary", "body", "category_id", "cover_image_url", "cover_image_alt", "images", "sources"];
      if (!tok && contentKeys.some((k) => !same(row[k], old[k]))) {
        if (old.status === "published")
          throw new PgThrow("A published story is changed through a new revision (save_revision), which must be approved before it replaces the live version.");
        row.current_revision = (old.current_revision ?? 1) + 1;
        row.latest_revision = row.current_revision;
        if (["approved", "scheduled_by_admin"].includes(old.lifecycle_state)) row.lifecycle_state = "pending_admin_review";
        if (old.status === "scheduled") {
          row.status = "in_review";
          row.scheduled_for = null;
          row.scheduled_by = null;
        }
      }
      if ((row.is_breaking !== old.is_breaking || row.is_featured !== old.is_featured) && (row.is_breaking || row.is_featured) && !tok && !canPublish(ctx))
        throw new PgThrow("Only the owner or a super admin can set Breaking or Featured.");
      return;
    }
    case "profiles":
      if (op === "update") {
        row.updated_at = nowIso();
        if (old && old.email === "chisomjoshua07@gmail.com" && old.role === "owner" && row.role !== "owner")
          throw new PgThrow("The primary owner role cannot be changed.", "42501");
      }
      return;
    case "categories":
      if (op === "update") row.updated_at = nowIso();
      if (!row.parent_id && !["technology", "science", "culture", "gaming"].includes(row.slug))
        throw new PgThrow("Only the four primary categories (technology, science, culture, gaming) may be top-level.");
      return;
    case "comments":
      if (op === "insert") {
        const minute = await countRows(db, "comments", (b) => b.eq("user_id", row.user_id).gt("created_at", new Date(Date.now() - 60_000).toISOString()));
        if (minute >= 4) throw new PgThrow("You are commenting too fast. Please wait a minute.");
        const day = await countRows(db, "comments", (b) => b.eq("user_id", row.user_id).gt("created_at", new Date(Date.now() - 86_400_000).toISOString()));
        if (day >= 80) throw new PgThrow("Daily comment limit reached. Please try again tomorrow.");
      }
      return;
    case "contributor_applications":
      if (op === "insert") {
        row.email = String(row.email ?? "").toLowerCase();
        const n = await countRows(db, "contributor_applications", (b) => b.eq("email", row.email).gt("created_at", new Date(Date.now() - 86_400_000).toISOString()));
        if (n >= 3) throw new PgThrow("too many applications");
      }
      return;
    case "problem_reports":
      if (op === "insert") {
        const n = await countRows(db, "problem_reports", (b) => b.gt("created_at", new Date(Date.now() - 3_600_000).toISOString()));
        if (n >= 100) throw new PgThrow("too many reports");
      }
      return;
    case "sources":
    case "evidence_records":
    case "media_assets":
    case "ai_outputs":
      if (op === "update" && ctx.isAi) throw new PgThrow("AI accounts cannot verify, review, check or accept; a human must");
      return;
    case "daily_briefs":
      if (!tok) {
        if (op === "insert" && (row.status !== "draft" || row.approved_by || row.published_at)) throw new PgThrow("new briefs start as drafts");
        if (
          op === "update" &&
          old &&
          (row.status === "published" || row.approved_by !== old.approved_by || !same(row.published_at, old.published_at) || old.status === "published")
        )
          throw new PgThrow("publishing a brief is a human action through the review functions");
      }
      row.updated_at = nowIso();
      return;
  }
}

export async function afterWrite(table: string, op: "insert" | "update", w: W, row: Row, old: Row | null) {
  const { ctx, db } = w;
  if (table === "articles") {
    if (op === "insert" || (old && row.current_revision !== old.current_revision)) {
      const d = db.definer();
      const { data: ex } = await d.from("article_revisions").select("id").eq("article_id", row.id).eq("revision_no", row.current_revision).maybeSingle();
      if (!ex) {
        const snapshot = { ...row };
        await d.from("article_revisions").insert({
          article_id: row.id,
          revision_no: row.current_revision,
          title: row.title,
          summary: row.summary,
          body: row.body,
          category_id: row.category_id,
          cover_image_url: row.cover_image_url,
          cover_image_alt: row.cover_image_alt,
          images: row.images,
          sources: row.sources,
          snapshot,
          created_by: ctx.uid,
          created_by_ai: !!ctx.isAi,
        });
      }
      if (op === "update") {
        await d
          .from("article_approvals")
          .update({ invalidated_at: nowIso(), invalidated_reason: "content edited" })
          .eq("article_id", row.id)
          .lt("revision_no", row.latest_revision)
          .is("invalidated_at", null);
        await audit(db, ctx, "revision_created", row.id, row.current_revision);
      }
    }
    return;
  }
  if (table === "creator_applications" && op === "insert") {
    await db.definer().from("admin_alerts").insert({
      kind: "creator_application",
      message: "New creator application from " + String(row.full_name ?? "").slice(0, 60),
      link: "/admin/creator-applications",
    });
  }
}
