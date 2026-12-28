/**
 * The database's row-level security rules, written in code.
 * readPolicy: which rows a person may see. writeAllowed: whether a write may happen.
 * (Same rules as the Supabase policies; "definer" code paths skip them, like SECURITY DEFINER functions.)
 */
import type { Cond, Db } from "./db";

export type Ctx = { uid: string | null; role: string | null; isAi: boolean; email?: string | null };

const T: Cond = { k: "true" };
const F: Cond = { k: "false" };
const eq = (col: string, v: unknown): Cond => ({ k: "op", col, op: "eq", v });
const or = (...items: Cond[]): Cond => ({ k: "or", items });
const gate = (ok: boolean): Cond => (ok ? T : F);

export const isStaff = (c: Ctx) => !!c.uid && !!c.role && c.role !== "user";
export const isAdmin = (c: Ctx) => !!c.uid && (c.role === "super_admin" || c.role === "owner");
export const canEdit = (c: Ctx) => !!c.uid && ["editor", "content_manager", "super_admin", "owner"].includes(c.role ?? "");
export const isHumanAdmin = (c: Ctx) => isAdmin(c) && !c.isAi;
export const canPublish = (c: Ctx) => !!c.uid && (c.role === "owner" || c.role === "super_admin") && !c.isAi;
export const isOwner = (c: Ctx) => !!c.uid && c.role === "owner" && !c.isAi;

const mine = (c: Ctx, col = "user_id"): Cond => (c.uid ? eq(col, c.uid) : F);
const nowIso = () => new Date().toISOString();

async function exists(db: Db, table: string, conds: [string, unknown][], extra?: (b: any) => any) {
  let b: any = db.definer().from(table).select("id").limit(1);
  for (const [k, v] of conds) b = b.eq(k, v);
  if (extra) b = extra(b);
  const { data } = await b;
  return Array.isArray(data) && data.length > 0;
}

export async function readPolicy(table: string, c: Ctx, db: Db): Promise<Cond> {
  switch (table) {
    case "ad_campaigns":
      if (isStaff(c)) return T;
      if (c.uid) return F;
      return { k: "js", fn: (r) => adServable(db, r), cols: ["id", "advertiser_id", "status", "approved_by", "starts_at", "ends_at"] };
    case "ad_entitlements":
    case "ad_events":
    case "advertisers":
    case "ai_jobs":
    case "ai_outputs":
    case "article_approvals":
    case "article_revisions":
    case "article_sources":
    case "category_legacy_map":
    case "distribution_packages":
    case "evidence_records":
    case "media_assets":
    case "sources":
      return gate(isStaff(c));
    case "ad_placements":
      return isStaff(c) ? T : eq("is_active", true);
    case "admin_alerts":
    case "contact_messages":
    case "contributor_applications":
    case "editorial_audit_log":
    case "newsletter_subscribers":
    case "problem_reports":
    case "push_subscriptions":
    case "site_pings":
      return gate(isAdmin(c));
    case "article_categories":
      if (isStaff(c)) return T;
      return { k: "js", fn: (r) => exists(db, "articles", [["id", r.article_id], ["status", "published"]]), cols: ["article_id"] };
    case "article_entities":
    case "big_tech_categories":
    case "categories":
    case "entity_links":
    case "link_page":
    case "site_settings":
    case "thread_articles":
      return T;
    case "articles": {
      const pub: Cond = { k: "and", items: [eq("status", "published"), { k: "op", col: "published_at", op: "lte", v: nowIso() }] };
      if (isStaff(c)) return T;
      return c.uid ? or(pub, eq("created_by", c.uid)) : pub;
    }
    case "bell_alerts":
      return { k: "op", col: "created_at", op: "gt", v: new Date(Date.now() - 24 * 3600 * 1000).toISOString() };
    case "bookmarks":
    case "reading_history":
    case "topic_follows":
    case "user_prefs":
      return mine(c);
    case "comments":
      if (isStaff(c)) return T;
      return c.uid ? or(eq("status", "approved"), eq("user_id", c.uid)) : eq("status", "approved");
    case "creator_applications":
      return isAdmin(c) ? T : mine(c);
    case "creator_follows":
      return mine(c, "follower_id");
    case "creators":
      return isAdmin(c) ? T : eq("is_active", true);
    case "daily_brief_items":
      if (isStaff(c)) return T;
      return { k: "js", fn: (r) => exists(db, "daily_briefs", [["id", r.brief_id], ["status", "published"]]), cols: ["brief_id"] };
    case "daily_briefs":
      return isStaff(c) ? T : eq("status", "published");
    case "entities":
      return isStaff(c) ? T : eq("is_active", true);
    case "explainers":
      return isAdmin(c) ? T : eq("status", "published");
    case "library_items":
      return isStaff(c) ? T : eq("is_published", true);
    case "popups":
      return isAdmin(c) ? T : eq("active", true);
    case "profiles":
      return isAdmin(c) ? T : mine(c, "id");
    case "story_reactions":
      return isAdmin(c) ? T : mine(c);
    case "story_threads":
      return isStaff(c) ? T : eq("is_active", true);
    default:
      return F; // api_tokens, api_upload_slots, app_secrets: only through server functions
  }
}

async function adServable(db: Db, r: Record<string, any>) {
  const now = Date.now();
  const t = (x: unknown) => (x ? new Date(String(x)).getTime() : null);
  if (r.status !== "active" || !r.approved_by) return false;
  const s = t(r.starts_at);
  const e = t(r.ends_at);
  if (s !== null && s > now) return false;
  if (e !== null && e <= now) return false;
  const d = db.definer();
  const { data: ent } = await d.from("ad_entitlements").select("max_active_campaigns").eq("advertiser_id", r.advertiser_id).maybeSingle();
  const { data: act } = await d.from("ad_campaigns").select("id, ends_at").eq("advertiser_id", r.advertiser_id).eq("status", "active");
  const active = (act ?? []).filter((x: any) => !x.ends_at || new Date(x.ends_at).getTime() > now).length;
  return active <= (ent?.max_active_campaigns ?? 1);
}

const len = (v: unknown) => (typeof v === "string" ? [...v].length : 0);

/** op: insert (new row), update (old row, USING), update-check (new row, WITH CHECK), delete (old row). */
export async function writeAllowed(
  table: string,
  op: "insert" | "update" | "update-check" | "delete",
  c: Ctx,
  old: Record<string, any> | null,
  row: Record<string, any> | null,
  db: Db,
): Promise<boolean> {
  const r = (op === "insert" || op === "update-check" ? row : old) ?? {};
  const own = (col = "user_id") => !!c.uid && r[col] === c.uid;
  switch (table) {
    case "ad_campaigns":
    case "ad_events":
    case "ad_placements":
    case "advertisers":
    case "ai_jobs":
    case "ai_outputs":
    case "article_categories":
    case "article_entities":
    case "article_sources":
    case "big_tech_categories":
    case "distribution_packages":
    case "entities":
    case "entity_links":
    case "evidence_records":
    case "media_assets":
    case "sources":
    case "story_threads":
    case "thread_articles":
      return isStaff(c);
    case "ad_entitlements":
      return isHumanAdmin(c);
    case "admin_alerts":
      return op === "delete" && isAdmin(c);
    case "articles":
      return op === "delete" ? isAdmin(c) : canEdit(c);
    case "bell_alerts":
      return (op === "insert" || op === "delete") && isAdmin(c);
    case "bookmarks":
      if (op === "insert") return own() && (await exists(db, "articles", [["id", r.article_id]]));
      return own();
    case "categories":
    case "library_items":
      return op === "delete" ? isAdmin(c) : canEdit(c);
    case "comments":
      if (op === "insert")
        return own() && r.status === "approved" && (await exists(db, "articles", [["id", r.article_id], ["comments_enabled", true], ["status", "published"]]));
      return canEdit(c);
    case "contact_messages":
      if (op === "insert")
        return len(r.name) >= 1 && len(r.name) <= 100 && len(r.email) >= 3 && len(r.email) <= 200 && len(r.message) >= 1 && len(r.message) <= 5000 && len(r.subject ?? "") <= 200;
      return isAdmin(c);
    case "contributor_applications":
      if (op === "insert") return r.status === "New" && r.admin_notes === "";
      return isAdmin(c);
    case "creator_applications":
      return op === "insert" && own() && r.status === "New" && r.admin_note === "";
    case "creator_follows":
      return (op === "insert" || op === "delete") && own("follower_id");
    case "creators":
    case "explainers":
    case "newsletter_subscribers":
    case "popups":
    case "site_settings":
      return isAdmin(c);
    case "daily_brief_items": {
      if (!canEdit(c)) return false;
      const { data } = await db.definer().from("daily_briefs").select("status").eq("id", r.brief_id).maybeSingle();
      return !!data && data.status !== "published";
    }
    case "daily_briefs":
      if (op === "insert") return canEdit(c);
      return canEdit(c) && r.status !== "published";
    case "link_page":
      return op !== "delete" && canPublish(c);
    case "problem_reports":
      if (op === "insert") return r.status === "New" && r.admin_notes === "" && (!Array.isArray(r.images) || r.images.length <= 3);
      return isAdmin(c);
    case "profiles":
      if (op === "insert" || op === "delete") return false;
      if (op === "update-check" && old && row) {
        // Signed-in people may only change their display name and photo.
        for (const k of Object.keys(row)) {
          if (["display_name", "avatar_url", "updated_at"].includes(k)) continue;
          if (JSON.stringify(row[k]) !== JSON.stringify(old[k])) return false;
        }
      }
      return own("id");
    case "push_subscriptions":
      return op === "insert" || (op === "delete" && isAdmin(c));
    case "reading_history":
    case "topic_follows":
    case "user_prefs":
      return own();
    case "story_reactions":
      if (op === "delete") return own() || isAdmin(c);
      return own();
    default:
      return false; // audit log, revisions, approvals, tokens, upload slots, secrets: server functions only
  }
}
