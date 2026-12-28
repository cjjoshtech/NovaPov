/** The database's server functions (Supabase RPCs), written in code. */
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { PgThrow, siteOrigin, type Db } from "./db";
import { audit } from "./triggers";
import { canEdit, canPublish, isAdmin, isHumanAdmin, isOwner, isStaff, type Ctx } from "./policies";
import { aw, fileIdFor, isNextSignal } from "./aw";

type Args = Record<string, any>;
type Fn = (db: Db, ctx: Ctx, a: Args) => Promise<unknown>;
const nowIso = () => new Date().toISOString();
const fail = (m: string, code = "P0001"): never => {
  throw new PgThrow(m, code);
};
const trim = (s: unknown) => String(s ?? "").trim();
const clen = (s: unknown) => [...String(s ?? "")].length;
const nullif = (s: string) => (s === "" ? null : s);
const slugify = (t: string, n: number) => trim(t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")).slice(0, n);
const rand6 = () => randomBytes(3).toString("hex");
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const ARTICLE_IMG = /^https:\/\/[^ ]+\/storage\/v1\/object\/public\/article-images\/[^ ]+$/;

async function all(b: any): Promise<any[]> {
  const { data, error } = await b;
  if (error) throw new PgThrow(error.message, error.code);
  return data ?? [];
}
async function one(b: any): Promise<any> {
  const { data, error } = await b;
  if (error) throw new PgThrow(error.message, error.code);
  return data ?? null;
}
async function run(b: any) {
  const { error } = await b;
  if (error) throw new PgThrow(error.message, error.code);
}
async function count(b: any): Promise<number> {
  const { count: c, error } = await b;
  if (error) throw new PgThrow(error.message, error.code);
  return c ?? 0;
}

/* ---------------------------------------------------------------- helpers */

async function adServable(db: Db, id: string) {
  const d = db.definer();
  const c = await one(d.from("ad_campaigns").select("*").eq("id", id).maybeSingle());
  if (!c || c.status !== "active" || !c.approved_by) return false;
  const now = Date.now();
  if (c.starts_at && new Date(c.starts_at).getTime() > now) return false;
  if (c.ends_at && new Date(c.ends_at).getTime() <= now) return false;
  const ent = await one(d.from("ad_entitlements").select("max_active_campaigns").eq("advertiser_id", c.advertiser_id).maybeSingle());
  const act = await all(d.from("ad_campaigns").select("id, ends_at").eq("advertiser_id", c.advertiser_id).eq("status", "active"));
  return act.filter((x) => !x.ends_at || new Date(x.ends_at).getTime() > now).length <= (ent?.max_active_campaigns ?? 1);
}

async function blockSelfReview(db: Db, ctx: Ctx, id: string) {
  if (isOwner(ctx)) return;
  const a = await one(db.definer().from("articles").select("author_id, created_by").eq("id", id).maybeSingle());
  if (a && (a.author_id === ctx.uid || a.created_by === ctx.uid)) fail("You cannot approve or publish your own story. The owner reviews super admin stories.");
}

async function activeCreator(db: Db, ctx: Ctx) {
  if (!ctx.uid) return false;
  return !!(await one(db.definer().from("creators").select("user_id").eq("user_id", ctx.uid).eq("is_active", true).maybeSingle()));
}

/** All published stories (short fields), kept for 5 minutes: related stories and search read it on every view. */
let corpus: { at: number; rows: any[] } | null = null;
async function publishedCorpus(db: Db): Promise<any[]> {
  if (corpus && Date.now() - corpus.at < 5 * 60 * 1000) return corpus.rows;
  const rows = await all(db.definer().from("articles").select("id, kind, category_id, title, summary, published_at").eq("status", "published"));
  corpus = { at: Date.now(), rows };
  return rows;
}

/* trigram similarity (pg_trgm) */
function trigrams(s: string) {
  const set = new Set<string>();
  for (const w of s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)) {
    const p = `  ${w} `;
    for (let i = 0; i < p.length - 2; i++) set.add(p.slice(i, i + 3));
  }
  return set;
}
function similarity(a: string, b: string) {
  const A = trigrams(a);
  const B = trigrams(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  return n / (A.size + B.size - n);
}
function wordSimilarity(q: string, text: string) {
  const Q = trigrams(q);
  if (!Q.size) return 0;
  const words = text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  let best = 0;
  for (let i = 0; i < words.length; i++) {
    for (let j = i; j < Math.min(words.length, i + 6); j++) {
      const W = trigrams(words.slice(i, j + 1).join(" "));
      let n = 0;
      for (const x of Q) if (W.has(x)) n++;
      best = Math.max(best, n / (Q.size + W.size - n));
    }
  }
  return best;
}

const STOP = new Set("the a an and or of to in on for with at by from is are was were be been this that it its as into about after over new how why what who will can has have had not but more than their they his her our your you we".split(" "));
const lexemes = (s: string) =>
  new Set(
    s
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
      .map((w) => w.replace(/(ies|es|s|ing|ed)$/, "")),
  );

/* api token helpers */
async function apiAuth(db: Db, token: string, scope: string) {
  const d = db.definer();
  const t = await one(d.from("api_tokens").select("*").eq("token_hash", sha(String(token ?? ""))).is("revoked_at", null).maybeSingle());
  if (!t || (t.expires_at && new Date(t.expires_at).getTime() <= Date.now()) || !(t.scopes ?? []).includes(scope)) fail("invalid_token", "28000");
  await run(d.from("api_tokens").update({ last_used_at: nowIso() }).eq("id", t.id));
  return t.id as string;
}
async function apiBot(db: Db): Promise<{ id: string; ctx: Ctx }> {
  const b = await one(db.definer().from("profiles").select("id, role, is_ai").eq("is_ai", true).eq("display_name", "Muse (AI writer)").limit(1).maybeSingle());
  if (!b) fail("bot_missing");
  return { id: b.id, ctx: { uid: b.id, role: b.role, isAi: true } };
}
function cleanSources(j: unknown) {
  if (j === null || j === undefined) return [];
  if (!Array.isArray(j) || j.length > 20) fail("sources must be a list of at most 20 items");
  return (j as any[]).map((e) => {
    const u = trim(e?.url);
    if (!/^https?:\/\/[^ ]+$/.test(u) || u.length > 1000) fail("every source needs a valid http(s) url");
    return { title: (trim(e?.title) || u).slice(0, 200), url: u };
  });
}
const isArticleImage = (u: string) => u.startsWith(siteOrigin() + "/storage/v1/object/public/article-images/") || u.startsWith("https://hqhvcbtawgpzkhhuygiu.supabase.co/storage/v1/object/public/article-images/");
function cleanImages(j: unknown) {
  if (j === null || j === undefined) return [];
  if (!Array.isArray(j) || j.length > 8) fail("images must be a list of at most 8 items");
  return (j as any[]).map((e) => {
    const u = trim(e?.url);
    if (!isArticleImage(u)) fail("every image url must be an image uploaded to NovaPov");
    const cap = trim(e?.caption);
    if (cap.length < 1 || cap.length > 12000) fail("every image needs a caption");
    const cr = trim(e?.credit).slice(0, 120) || undefined;
    const cu = trim(e?.creditUrl) || undefined;
    if (cu && !/^https?:\/\/[^ ]+$/.test(cu)) fail("creditUrl must be a http(s) link");
    const o: Record<string, string> = { url: u, caption: cap };
    if (cr) o.credit = cr;
    if (cu) o.creditUrl = cu;
    return o;
  });
}
async function apiSlug(db: Db, title: string) {
  let base = slugify(title, 80).replace(/^-+|-+$/g, "");
  if (!base) base = "story";
  const ex = await one(db.definer().from("articles").select("id").eq("slug", base).maybeSingle());
  return ex ? `${base.slice(0, 72)}-${rand6()}` : base;
}

/* publishing core, shared by publish_article and the schedule job */
async function publishNow(db: Db, a: any, rev: any, extra: Record<string, unknown> = {}) {
  await run(
    db
      .definer(true)
      .from("articles")
      .update({
        title: rev.title,
        summary: rev.summary,
        body: rev.body,
        category_id: rev.category_id,
        cover_image_url: rev.cover_image_url,
        cover_image_alt: rev.cover_image_alt,
        images: rev.images ?? a.images,
        sources: rev.sources ?? a.sources,
        current_revision: a.latest_revision,
        live_revision: a.latest_revision,
        status: "published",
        lifecycle_state: "published_by_admin",
        scheduled_for: null,
        scheduled_by: null,
        unpublished_at: null,
        legacy_published: false,
        ...extra,
      })
      .eq("id", a.id),
  );
}

async function reviewDecision(db: Db, ctx: Ctx, a: Args) {
  const id = a.p_article as string;
  const decision = a.p_decision as string;
  const note = a.p_note === undefined || a.p_note === null ? null : String(a.p_note).slice(0, 1000);
  if (!canPublish(ctx)) fail("Only an authorised human reviewer can decide.");
  if (decision === "approve") await blockSelfReview(db, ctx, id);
  const art = await one(db.definer().from("articles").select("id, latest_revision, lifecycle_state, live_revision, status").eq("id", id).maybeSingle());
  if (!art) fail("Story not found.");
  const st = art.lifecycle_state;
  const lr = art.latest_revision;
  if (st !== "pending_admin_review" && !(["published_by_admin", "corrected"].includes(st) && lr !== (art.live_revision ?? 0)))
    fail(`Only items pending admin review can be decided (current: ${st}).`);
  const dt = db.definer(true);
  if (decision === "approve") {
    const ex = await one(dt.from("article_approvals").select("id").eq("article_id", id).eq("revision_no", lr).maybeSingle());
    if (ex) await run(dt.from("article_approvals").update({ approved_by: ctx.uid, approved_at: nowIso(), invalidated_at: null, invalidated_reason: null }).eq("id", ex.id));
    else await run(dt.from("article_approvals").insert({ article_id: id, revision_no: lr, approved_by: ctx.uid }));
    if (st === "pending_admin_review") await run(dt.from("articles").update({ lifecycle_state: "approved" }).eq("id", id));
  } else if (decision === "reject" || decision === "request_revision") {
    if (art.status !== "published")
      await run(dt.from("articles").update({ lifecycle_state: decision === "reject" ? "rejected" : "revision_requested", status: "draft", review_note: note }).eq("id", id));
  } else fail("Unknown decision.");
  await audit(db, ctx, "review_" + decision, id, lr, { note });
}

async function publishArticle(db: Db, ctx: Ctx, a: Args) {
  const id = a.p_article as string;
  const when = a.p_when ? new Date(a.p_when) : null;
  if (!canPublish(ctx)) fail("Only an authorised human can publish or schedule.");
  await blockSelfReview(db, ctx, id);
  const d = db.definer();
  const art = await one(d.from("articles").select("*").eq("id", id).maybeSingle());
  if (!art) fail("Story not found.");
  const ok = await one(d.from("article_approvals").select("id").eq("article_id", id).eq("revision_no", art.latest_revision).is("invalidated_at", null).limit(1).maybeSingle());
  if (!ok) fail("This revision has no valid approval. Approve it first.");
  const rev = (await one(d.from("article_revisions").select("*").eq("article_id", id).eq("revision_no", art.latest_revision).maybeSingle())) ?? {};
  if (!when || when.getTime() <= Date.now()) {
    await publishNow(db, art, rev);
    await audit(db, ctx, "published", id, art.latest_revision);
  } else {
    await run(
      db
        .definer(true)
        .from("articles")
        .update({
          status: art.status === "published" ? "published" : "scheduled",
          lifecycle_state: art.status === "published" ? art.lifecycle_state : "scheduled_by_admin",
          scheduled_for: when.toISOString(),
          scheduled_by: ctx.uid,
        })
        .eq("id", id),
    );
    await audit(db, ctx, "scheduled", id, art.latest_revision, { for: when.toISOString() });
  }
}

/* ---------------------------------------------------------------- the functions */

const RPC: Record<string, Fn> = {
  async ad_record_event(db, _c, a) {
    if (!(await adServable(db, a.p_campaign))) return null;
    await run(db.definer().from("ad_events").insert({ campaign_id: a.p_campaign, kind: a.p_kind }));
    return null;
  },
  async ad_set_status(db, c, a) {
    const d = db.definer();
    if (a.p_status === "active") {
      if (!isHumanAdmin(c)) fail("only a signed-in human admin can activate an ad");
      await run(d.from("ad_campaigns").update({ status: "active", approved_by: c.uid, approved_at: nowIso() }).eq("id", a.p_campaign));
    } else if (["draft", "pending_review", "paused", "ended"].includes(a.p_status)) {
      if (!isStaff(c)) fail("staff only");
      await run(d.from("ad_campaigns").update({ status: a.p_status }).eq("id", a.p_campaign));
    } else fail("bad status");
    return null;
  },
  async admin_create_api_token(db, c, a) {
    if (!canPublish(c)) fail("Only the owner or a super admin can create tokens.");
    const allowed = ["stories:read", "stories:draft", "stories:submit", "covers:upload", "analytics:read"];
    const scopes: string[] = a.p_scopes ?? [];
    if (!scopes.length || !scopes.every((s) => allowed.includes(s))) fail("Choose valid permissions.");
    const tok = "npv_" + randomBytes(24).toString("hex");
    const id = randomUUID();
    await run(
      db
        .definer()
        .from("api_tokens")
        .insert({
          id,
          name: trim(a.p_name).slice(0, 60),
          token_hash: sha(tok),
          token_prefix: tok.slice(0, 8),
          scopes,
          created_by: c.uid,
          expires_at: a.p_days ? new Date(Date.now() + Number(a.p_days) * 86_400_000).toISOString() : null,
        }),
    );
    return { id, token: tok };
  },
  async admin_list_api_tokens(db, c) {
    if (!canPublish(c)) fail("Only the owner or a super admin can see tokens.");
    return all(db.definer().from("api_tokens").select("id, name, token_prefix, scopes, created_at, last_used_at, expires_at, revoked_at").order("created_at", { ascending: false }));
  },
  async admin_revoke_api_token(db, c, a) {
    if (!canPublish(c)) fail("Only the owner or a super admin can revoke tokens.");
    await run(db.definer().from("api_tokens").update({ revoked_at: nowIso() }).eq("id", a.p_id).is("revoked_at", null));
    return null;
  },
  async admin_update_api_token(db, c, a) {
    if (!canPublish(c)) fail("Only the owner or a super admin can edit tokens.");
    const name = trim(a.p_name);
    if (name.length < 1 || name.length > 60) fail("Give the token a name.");
    const allowed = ["stories:read", "stories:draft", "stories:submit", "covers:upload", "analytics:read"];
    const scopes: string[] = a.p_scopes ?? [];
    if (!scopes.length || !scopes.every((s) => allowed.includes(s))) fail("Choose valid permissions.");
    await run(
      db
        .definer()
        .from("api_tokens")
        .update({ name, scopes, expires_at: a.p_days ? new Date(Date.now() + Number(a.p_days) * 86_400_000).toISOString() : null })
        .eq("id", a.p_id)
        .is("revoked_at", null),
    );
    return null;
  },
  async analytics_sources(db, c) {
    if (!isAdmin(c)) fail("Admins only.");
    const d = db.definer();
    const pings = await all(d.from("site_pings").select("visitor, path, source, is_entry, at").eq("is_entry", true).gt("at", new Date(Date.now() - 14 * 86_400_000).toISOString()));
    const src = new Map<string, { visits: number; people: Set<string> }>();
    for (const p of pings) {
      const k = p.source || "direct";
      if (!src.has(k)) src.set(k, { visits: 0, people: new Set() });
      const s = src.get(k)!;
      s.visits++;
      s.people.add(p.visitor);
    }
    const sources = [...src.entries()].map(([source, v]) => ({ source, visits: v.visits, people: v.people.size })).sort((x, y) => y.visits - x.visits);
    const week = Date.now() - 7 * 86_400_000;
    const st = new Map<string, { path: string; source: string; visits: number }>();
    for (const p of pings) {
      if (!String(p.path).startsWith("/news/") || new Date(p.at).getTime() <= week) continue;
      const k = p.path + "|" + (p.source || "direct");
      if (!st.has(k)) st.set(k, { path: p.path, source: p.source || "direct", visits: 0 });
      st.get(k)!.visits++;
    }
    const top = [...st.values()].sort((x, y) => y.visits - x.visits).slice(0, 40);
    const slugs = [...new Set(top.map((t) => t.path.split("/")[2]).filter(Boolean))];
    const titles = new Map<string, string>();
    for (let i = 0; i < slugs.length; i += 100) {
      for (const r of await all(d.from("articles").select("slug, title").in("slug", slugs.slice(i, i + 100)))) titles.set(r.slug, r.title);
    }
    return { sources, stories: top.map((t) => ({ ...t, title: titles.get(t.path.split("/")[2]) ?? t.path })) };
  },
  async analytics_summary(db, c) {
    if (!isAdmin(c)) fail("Admins only.");
    const pings = await all(db.definer().from("site_pings").select("visitor, path, at").gt("at", new Date(Date.now() - 15 * 86_400_000).toISOString()));
    const lagosDay = (t: number) => new Date(t + 3600_000).toISOString().slice(0, 10);
    const now = Date.now();
    const today = lagosDay(now);
    const dayOf = (t: number) => lagosDay(t);
    const uniq = (rows: any[]) => new Set(rows.map((r) => r.visitor)).size;
    const at = (r: any) => new Date(r.at).getTime();
    const yesterday = lagosDay(now - 86_400_000);
    const days = [];
    for (let i = 13; i >= 0; i--) {
      const d = lagosDay(now - i * 86_400_000);
      const rows = pings.filter((r) => dayOf(at(r)) === d);
      days.push({ day: d, visitors: uniq(rows), views: rows.length });
    }
    const last24 = pings.filter((r) => at(r) > now - 86_400_000);
    const pages = new Map<string, any[]>();
    for (const r of last24) {
      if (!pages.has(r.path)) pages.set(r.path, []);
      pages.get(r.path)!.push(r);
    }
    const todayRows = pings.filter((r) => dayOf(at(r)) === today);
    return {
      active_now: uniq(pings.filter((r) => at(r) > now - 5 * 60_000)),
      active_30m: uniq(pings.filter((r) => at(r) > now - 30 * 60_000)),
      visitors_today: uniq(todayRows),
      views_today: todayRows.length,
      visitors_yesterday: uniq(pings.filter((r) => dayOf(at(r)) === yesterday)),
      days,
      top_pages: [...pages.entries()]
        .map(([path, rows]) => ({ path, views: rows.length, visitors: uniq(rows) }))
        .sort((x, y) => y.views - x.views)
        .slice(0, 10),
    };
  },
  async archive_article(db, c, a) {
    if (!canPublish(c)) fail("Only an authorised human can archive.");
    await run(db.definer(true).from("articles").update({ status: "archived", lifecycle_state: "archived" }).eq("id", a.p_article).neq("status", "published"));
    await audit(db, c, "archived", a.p_article, null);
    return null;
  },
  async comment_likes_info(db, c, a) {
    const ids: string[] = (a.p_ids ?? []).slice(0, 200);
    if (!ids.length) return [];
    const d = db.definer();
    const comments = await all(d.from("comments").select("id").in("id", ids).eq("status", "approved"));
    const likes = await all(d.from("comment_likes").select("comment_id, user_id").in("comment_id", comments.map((x) => x.id)));
    return comments.map((cm) => {
      const l = likes.filter((x) => x.comment_id === cm.id);
      return { comment_id: cm.id, likes: l.length, liked: !!c.uid && l.some((x) => x.user_id === c.uid) };
    });
  },
  async creator_delete_story(db, c, a) {
    if (!(await activeCreator(db, c))) fail("You are not an approved creator.", "42501");
    await run(
      db
        .definer()
        .from("articles")
        .delete()
        .eq("id", a.p_id)
        .eq("created_by", c.uid)
        .eq("status", "draft")
        .in("lifecycle_state", ["draft_ready", "rejected", "revision_requested"]),
    );
    return null;
  },
  async creator_save_story(db, c, a) {
    if (!c.uid) fail("Sign in first.");
    if (!(await activeCreator(db, c))) fail("You are not an approved creator.", "42501");
    const title = trim(a.p_title);
    if (clen(title) < 5 || clen(title) > 200) fail("The headline must be 5 to 200 characters.");
    if (clen(a.p_summary) > 500 || clen(a.p_body) > 80000) fail("The text is too long.");
    const cover = String(a.p_cover ?? "");
    if (cover && !ARTICLE_IMG.test(cover)) fail("Please upload the cover image again.");
    if (a.p_cover_alt && clen(a.p_cover_alt) > 300) fail("The cover description is too long.");
    if (clen(a.p_cover_credit) > 150) fail("The cover credit is too long.");
    if (a.p_cover_credit_url && !/^https?:\/\/[^ ]+$/.test(a.p_cover_credit_url)) fail("The credit link must start with http:// or https://");
    const d = db.definer();
    if (a.p_category && !(await one(d.from("categories").select("id").eq("id", a.p_category).maybeSingle()))) fail("Unknown section.");
    const sources = a.p_sources ?? [];
    if (!Array.isArray(sources) || sources.length > 20) fail("Too many sources.");
    for (const x of sources) if (!/^https?:\/\/[^ ]+$/.test(String(x?.url ?? ""))) fail("Every source needs a link starting with http.");
    const images = a.p_images ?? [];
    if (!Array.isArray(images) || images.length > 12) fail("Too many gallery images.");
    for (const x of images) if (!ARTICLE_IMG.test(String(x?.url ?? ""))) fail("Please upload the gallery image again.");
    const extra: string[] = a.p_extra ?? [];
    if (extra.length > 10) fail("Too many extra categories.");
    const author = { uid: c.uid, role: c.role, isAi: c.isAi };
    const fields = {
      title,
      summary: nullif(trim(a.p_summary)),
      body: String(a.p_body ?? ""),
      category_id: a.p_category ?? null,
      cover_image_url: nullif(cover),
      cover_image_alt: nullif(String(a.p_cover_alt ?? "")),
      cover_image_credit: nullif(String(a.p_cover_credit ?? "")),
      cover_image_credit_url: nullif(String(a.p_cover_credit_url ?? "")),
      comments_enabled: !!a.p_comments,
      sources,
      images,
    };
    let aid: string | null = null;
    if (!a.p_id) {
      const n = await count(d.from("articles").select("id", { count: "exact", head: true }).eq("created_by", c.uid).gt("created_at", new Date(Date.now() - 86_400_000).toISOString()));
      if (n >= 10) fail("Daily limit reached. Try again tomorrow.");
      const p = await one(d.from("profiles").select("display_name").eq("id", c.uid).maybeSingle());
      const row = await one(
        d
          .from("articles")
          .insert({
            ...fields,
            slug: `${slugify(a.p_title, 70)}-${rand6()}`,
            status: "draft",
            lifecycle_state: "draft_ready",
            kind: "news",
            created_by: c.uid,
            updated_by: c.uid,
            author_id: c.uid,
            author_name: p?.display_name ?? "NovaPov creator",
            author_role: "Guest writer",
          })
          .select("id")
          .single(),
      );
      aid = row.id;
    } else {
      const rows = await all(
        d
          .from("articles")
          .update({ ...fields, updated_by: c.uid, status: "draft", lifecycle_state: "draft_ready" })
          .eq("id", a.p_id)
          .eq("created_by", c.uid)
          .in("status", ["draft", "in_review"])
          .in("lifecycle_state", ["draft_ready", "rejected", "revision_requested", "pending_admin_review"])
          .select("id"),
      );
      aid = rows[0]?.id ?? null;
      if (!aid) fail("This story cannot be edited now.");
    }
    void author;
    await run(d.from("article_categories").delete().eq("article_id", aid));
    const cats = extra.length ? await all(d.from("categories").select("id").in("id", extra)) : [];
    for (const cat of cats) if (cat.id !== a.p_category) await run(d.from("article_categories").upsert({ article_id: aid, category_id: cat.id }, { ignoreDuplicates: true }));
    return aid;
  },
  async creator_story_stats(db, c) {
    const d = db.definer();
    const mine = c.uid ? await all(d.from("articles").select("id").eq("created_by", c.uid)) : [];
    const ids = mine.map((x) => x.id);
    let likes = 0;
    let comments = 0;
    for (let i = 0; i < ids.length; i += 100) {
      const part = ids.slice(i, i + 100);
      likes += await count(d.from("story_reactions").select("article_id", { count: "exact", head: true }).in("article_id", part).eq("liked", true));
      comments += await count(d.from("comments").select("id", { count: "exact", head: true }).in("article_id", part).eq("status", "approved").is("parent_id", null));
    }
    return [{ likes, comments }];
  },
  async creator_submit_story(db, c, a) {
    if (!(await activeCreator(db, c))) fail("You are not an approved creator.", "42501");
    const d = db.definer();
    const art = await one(
      d
        .from("articles")
        .select("title, body, category_id")
        .eq("id", a.p_id)
        .eq("created_by", c.uid)
        .eq("status", "draft")
        .in("lifecycle_state", ["draft_ready", "rejected", "revision_requested"])
        .maybeSingle(),
    );
    if (!art) fail("Story not found or already sent.");
    if (clen(art.body) < 300) fail("Write at least 300 characters before sending.");
    if (!art.category_id) fail("Choose a section first.");
    await run(d.from("articles").update({ lifecycle_state: "pending_admin_review", status: "in_review", review_note: null }).eq("id", a.p_id));
    await run(d.from("admin_alerts").insert({ kind: "creator_story", message: "Creator story waiting for review: " + String(art.title).slice(0, 80), link: "/admin/review" }));
    return null;
  },
  async decide_creator_application(db, c, a) {
    if (!canPublish(c)) fail("Only the owner or a super admin can decide.", "42501");
    const d = db.definer();
    const app = await one(d.from("creator_applications").select("*").eq("id", a.p_id).maybeSingle());
    if (!app) fail("Application not found.");
    if (!["approve", "reject", "later"].includes(a.p_decision)) fail("Unknown decision.");
    if (a.p_decision === "approve") {
      let base = slugify(String(app.full_name), 30).replace(/^-+|-+$/g, "");
      if (clen(base) < 2) base = "creator";
      if (await one(d.from("creators").select("user_id").eq("user_id", app.user_id).maybeSingle())) {
        await run(d.from("creators").update({ is_active: true }).eq("user_id", app.user_id));
      } else {
        let h = base;
        let n = 0;
        while (await one(d.from("creators").select("user_id").eq("handle", h).maybeSingle())) h = `${base}-${++n}`;
        await run(d.from("creators").insert({ user_id: app.user_id, handle: h, bio: app.bio, is_active: true }));
      }
    }
    const status = a.p_decision === "approve" ? "Approved" : a.p_decision === "reject" ? "Rejected" : "Later";
    await run(d.from("creator_applications").update({ status, admin_note: String(a.p_note ?? "").slice(0, 2000), decided_at: nowIso(), decided_by: c.uid }).eq("id", a.p_id));
    return null;
  },
  async distribution_prepare(db, c, a) {
    if (!isStaff(c)) fail("staff only");
    const d = db.definer();
    const art = await one(d.from("articles").select("id, title, summary, slug, lifecycle_state").eq("id", a.p_article).maybeSingle());
    if (!art || art.lifecycle_state !== "published_by_admin") fail("only published stories can be packaged");
    const row = await one(
      d
        .from("distribution_packages")
        .insert({ article_id: a.p_article, channel: a.p_channel, message: `${art.title}\n${art.summary ?? ""}`, link_url: "/news/" + art.slug, prepared_by: c.uid })
        .select("id")
        .single(),
    );
    return row.id;
  },
  async get_creator(db, _c, a) {
    return (await creatorsList(db, String(a.p_handle ?? "").toLowerCase())).map((x) => ({ ...x }));
  },
  async list_creators(db) {
    const rows = await creatorsList(db, null);
    return rows
      .sort((x, y) => y.articles - x.articles || y.followers - x.followers || String(x._created).localeCompare(String(y._created)))
      .map(({ user_id, handle, display_name, avatar_url, bio, articles, followers }) => ({ user_id, handle, display_name, avatar_url, bio, articles, followers }));
  },
  async newsletter_confirm(db, _c, a) {
    if (!a.p_token) return false;
    const rows = await all(db.definer().from("newsletter_subscribers").update({ status: "active", confirm_token: null, confirmed_at: nowIso() }).eq("confirm_token", a.p_token).select("id"));
    return rows.length > 0;
  },
  async newsletter_digest_recipients(db, _c, a) {
    const secret = process.env.NEWSLETTER_CRON_SECRET;
    if (!secret || a.p_secret !== secret) return [];
    return all(db.definer().from("newsletter_subscribers").select("email, unsubscribe_token").eq("status", "active").limit(5000));
  },
  async newsletter_subscribe(db, _c, a) {
    const d = db.definer();
    const email = String(a.p_email ?? "").toLowerCase();
    const r = await one(d.from("newsletter_subscribers").select("*").eq("email", email).maybeSingle());
    if (r) {
      if (r.status === "active") return "already";
      await run(d.from("newsletter_subscribers").update({ status: "pending", confirm_token: a.p_confirm, unsubscribed_at: null }).eq("id", r.id));
      return "pending";
    }
    await run(d.from("newsletter_subscribers").insert({ email, status: "pending", confirm_token: a.p_confirm, unsubscribe_token: a.p_unsub }));
    return "pending";
  },
  async newsletter_unsubscribe(db, _c, a) {
    if (!a.p_token) return false;
    const rows = await all(db.definer().from("newsletter_subscribers").update({ status: "unsubscribed", unsubscribed_at: nowIso() }).eq("unsubscribe_token", a.p_token).select("id"));
    return rows.length > 0;
  },
  async publish_article(db, c, a) {
    await publishArticle(db, c, a);
    return null;
  },
  async publish_own_story(db, c, a) {
    if (!isOwner(c)) fail("Only the owner can publish their own story without review.");
    const d = db.definer();
    const art = await one(d.from("articles").select("id, author_id, created_by, status, lifecycle_state").eq("id", a.p_article).maybeSingle());
    if (!art) fail("Story not found.");
    if (art.author_id !== c.uid && art.created_by !== c.uid) fail("This is not your story. Send it through the review queue.");
    if (art.status === "archived") fail("Restore the story before publishing.");
    if (art.lifecycle_state !== "pending_admin_review" && art.status !== "published")
      await run(d.from("articles").update({ lifecycle_state: "pending_admin_review", status: "in_review" }).eq("id", a.p_article));
    await reviewDecision(db, c, { p_article: a.p_article, p_decision: "approve", p_note: null });
    await publishArticle(db, c, { p_article: a.p_article, p_when: a.p_when ?? null });
    return null;
  },
  async record_ping(db, _c, a) {
    const v = a.p_visitor as string;
    const p = a.p_path as string;
    if (!v || clen(v) < 16 || clen(v) > 64 || !p || !p.startsWith("/") || clen(p) > 200) return null;
    if (p.startsWith("/admin") || p.startsWith("/api")) return null;
    const ok = ["x", "facebook", "instagram", "tiktok", "whatsapp", "youtube", "telegram", "google", "search", "linkedin", "reddit", "email", "newsletter", "threads", "snapchat", "pinterest", "other", "direct"];
    let s = String(a.p_source ?? "").toLowerCase();
    if (!ok.includes(s)) s = "other";
    if (!a.p_source) s = "direct";
    const entry = !!a.p_entry;
    const d = db.definer();
    let q = d.from("site_pings").select("id").eq("visitor", v).gt("at", new Date(Date.now() - 25_000).toISOString());
    if (entry) q = q.eq("is_entry", true);
    if ((await all(q.limit(1))).length) return null;
    await run(d.from("site_pings").insert({ visitor: v, path: p, source: s, is_entry: entry }));
    return null;
  },
  async related_article_ids(db, _c, a) {
    const d = db.definer();
    const src = await one(d.from("articles").select("id, category_id, title, summary").eq("id", a.p_article).maybeSingle());
    if (!src) return [];
    const pub = (await publishedCorpus(db)).filter((x) => x.kind === "news");
    const n = pub.length;
    const docs = pub.map((p) => ({ ...p, lex: lexemes(`${p.title ?? ""} ${p.summary ?? ""}`) }));
    const weights = new Map<string, number>();
    for (const l of lexemes(`${src.title ?? ""} ${src.summary ?? ""}`)) {
      const df = docs.filter((x) => x.lex.has(l)).length;
      if (df > 1 && df <= Math.max(5, n * 0.06)) weights.set(l, Math.log(n / Math.max(df, 1)));
    }
    const now = Date.now();
    const scored = docs
      .filter((x) => x.id !== a.p_article && x.published_at && new Date(x.published_at).getTime() <= now)
      .map((x) => {
        let raw = 0;
        let mx = 0;
        for (const [l, w] of weights)
          if (x.lex.has(l)) {
            raw += w;
            mx = Math.max(mx, w);
          }
        return { id: x.id, at: x.published_at, raw, mx, sc: raw + (x.category_id === src.category_id ? 0.7 : 0) };
      })
      .filter((x) => x.raw >= 3.4 && x.mx >= 3.2)
      .sort((x, y) => y.raw - x.raw || String(y.at).localeCompare(String(x.at)))
      .slice(0, Math.max(1, Math.min(Number(a.p_limit ?? 3), 12)))
      .sort((x, y) => y.sc - x.sc || String(y.at).localeCompare(String(x.at)));
    return scored.map((x) => x.id);
  },
  async review_decision(db, c, a) {
    await reviewDecision(db, c, a);
    return null;
  },
  async save_revision(db, c, a) {
    const f = a.p_fields ?? {};
    if (!c.uid || !(canEdit(c) || c.isAi)) fail("Not allowed.");
    const d = db.definer();
    const art = await one(d.from("articles").select("*").eq("id", a.p_article).maybeSingle());
    if (!art) fail("Story not found.");
    const n = (art.latest_revision ?? 1) + 1;
    const pick = (k: string) => (f[k] !== undefined && f[k] !== null ? f[k] : art[k]);
    await run(
      d.from("article_revisions").insert({
        article_id: a.p_article,
        revision_no: n,
        title: pick("title"),
        summary: pick("summary"),
        body: pick("body"),
        category_id: pick("category_id"),
        cover_image_url: pick("cover_image_url"),
        cover_image_alt: pick("cover_image_alt"),
        images: pick("images"),
        sources: pick("sources"),
        snapshot: f,
        created_by: c.uid,
        created_by_ai: !!c.isAi,
      }),
    );
    await run(db.definer(true).from("articles").update({ latest_revision: n }).eq("id", a.p_article));
    await run(d.from("article_approvals").update({ invalidated_at: nowIso(), invalidated_reason: "newer revision" }).eq("article_id", a.p_article).lt("revision_no", n).is("invalidated_at", null));
    await audit(db, c, "revision_saved", a.p_article, n);
    return n;
  },
  async search_fuzzy_ids(db, _c, a) {
    const q = String(a.p_q ?? "").slice(0, 100);
    if (q.trim().length < 3) return [];
    const cut = Date.now();
    const rows = (await publishedCorpus(db)).filter((x) => x.published_at && new Date(x.published_at).getTime() <= cut);
    return rows
      .map((r) => ({ id: r.id, s: Math.max(similarity(r.title, q), wordSimilarity(q, r.title)), a: similarity(r.title, q), w: wordSimilarity(q, r.title) }))
      .filter((r) => r.a > 0.2 || r.w > 0.4)
      .sort((x, y) => y.s - x.s)
      .slice(0, 30)
      .map((r) => r.id);
  },
  async search_suggest(db, _c, a) {
    const t = String(a.p_q ?? "").trim().slice(0, 60);
    if (t.length < 2) return [];
    const d = db.definer();
    const lower = t.toLowerCase();
    const arts = await all(d.from("articles").select("title, slug, published_at").eq("status", "published").lte("published_at", nowIso()));
    const stories = arts
      .filter((x) => x.title.toLowerCase().includes(lower) || wordSimilarity(t, x.title) > 0.45)
      .sort((x, y) => String(y.published_at).localeCompare(String(x.published_at)))
      .slice(0, 5)
      .map((x) => ({ kind: "story", label: x.title, slug: x.slug }));
    const ents = await all(d.from("entities").select("name, slug"));
    const topics = ents
      .filter((e) => e.name.toLowerCase().startsWith(lower) || similarity(e.name, t) > 0.35)
      .sort((x, y) => similarity(y.name, t) - similarity(x.name, t))
      .slice(0, 3)
      .map((e) => ({ kind: "topic", label: e.name, slug: e.slug }));
    return [...stories, ...topics];
  },
  async set_my_creator_bio(db, c, a) {
    if (!c.uid) return null;
    await run(db.definer().from("creators").update({ bio: String(a.p_bio ?? "").slice(0, 400) }).eq("user_id", c.uid));
    return null;
  },
  async set_my_creator_profile(db, c, a) {
    if (!c.uid) return null;
    const keys = ["website", "x", "instagram", "tiktok", "youtube", "facebook", "linkedin", "telegram", "whatsapp"];
    const clean: Record<string, string> = {};
    const s = a.p_socials;
    if (s && typeof s === "object" && !Array.isArray(s)) {
      for (const [k, v] of Object.entries(s)) if (keys.includes(k) && typeof v === "string" && /^https:\/\/[^\s<>"']{3,200}$/i.test(v)) clean[k] = v;
    }
    await run(
      db
        .definer()
        .from("creators")
        .update({
          bio: a.p_bio === null || a.p_bio === undefined ? null : String(a.p_bio).slice(0, 400),
          headline: nullif(trim(a.p_headline).slice(0, 80)),
          location: nullif(trim(a.p_location).slice(0, 60)),
          socials: clean,
        })
        .eq("user_id", c.uid),
    );
    return null;
  },
  async set_preparation_state(db, c, a) {
    if (!c.uid) fail("Sign in first.");
    const ok = ["discovered", "researching", "sources_collected", "verification_needed", "draft_generating", "draft_ready", "automated_quality_check", "pending_admin_review"];
    if (!ok.includes(a.p_state)) fail("That state can only be set by an authorised human reviewer.");
    if (!canEdit(c) && !c.isAi) fail("Not allowed.");
    const d = db.definer();
    const art = await one(d.from("articles").select("status, latest_revision").eq("id", a.p_article).maybeSingle());
    if (art && ["published", "scheduled"].includes(art.status)) fail("Live stories change through save_revision.");
    await run(d.from("articles").update({ lifecycle_state: a.p_state, status: a.p_state === "pending_admin_review" ? "in_review" : "draft" }).eq("id", a.p_article));
    await audit(db, c, "state_" + a.p_state, a.p_article, art?.latest_revision ?? null);
    return null;
  },
  async set_user_role(db, c, a) {
    if (!c.role || !["owner", "super_admin"].includes(c.role)) fail("Not allowed.", "42501");
    if (a.target_user === c.uid) fail("You cannot change your own role.", "42501");
    const d = db.definer();
    const t = await one(d.from("profiles").select("role, email").eq("id", a.target_user).maybeSingle());
    if (!t) fail("User not found.", "P0002");
    if (t.email === "chisomjoshua07@gmail.com") fail("The primary owner role cannot be changed.", "42501");
    if (c.role !== "owner" && (["owner", "super_admin"].includes(a.new_role) || ["owner", "super_admin"].includes(t.role)))
      fail("Only the owner can change owner or super admin roles.", "42501");
    const roles = ["user", "editor", "content_manager", "analyst", "automation_manager", "super_admin", "owner"];
    if (!roles.includes(a.new_role)) fail(`invalid input value for enum app_role: "${a.new_role}"`, "22P02");
    await run(d.from("profiles").update({ role: a.new_role }).eq("id", a.target_user));
    return null;
  },
  async story_reaction_totals(db, _c, a) {
    const rows = await all(db.definer().from("story_reactions").select("liked, stars").eq("article_id", a.p_article));
    const stars = rows.filter((r) => r.stars !== null && r.stars !== undefined).map((r) => Number(r.stars));
    return [
      {
        likes: rows.filter((r) => r.liked).length,
        ratings: stars.length,
        average: stars.length ? Math.round((stars.reduce((x, y) => x + y, 0) / stars.length) * 10) / 10 : null,
      },
    ];
  },
  async toggle_comment_like(db, c, a) {
    if (!c.uid) fail("login required");
    const d = db.definer();
    if (!(await one(d.from("comments").select("id").eq("id", a.p_id).eq("status", "approved").maybeSingle()))) fail("not found");
    const mine = await one(d.from("comment_likes").select("comment_id").eq("comment_id", a.p_id).eq("user_id", c.uid).maybeSingle());
    if (mine) await run(d.from("comment_likes").delete().eq("comment_id", a.p_id).eq("user_id", c.uid));
    else await run(d.from("comment_likes").insert({ comment_id: a.p_id, user_id: c.uid }));
    const likes = await count(d.from("comment_likes").select("comment_id", { count: "exact", head: true }).eq("comment_id", a.p_id));
    return [{ likes, liked: !mine }];
  },
  async unpublish_article(db, c, a) {
    if (!canPublish(c)) fail("Only an authorised human can unpublish.");
    const reason = String(a.p_reason ?? "").slice(0, 1000);
    await run(
      db
        .definer(true)
        .from("articles")
        .update({ status: "archived", lifecycle_state: "unpublished", unpublished_at: nowIso(), review_note: reason })
        .eq("id", a.p_article)
        .in("status", ["published", "scheduled"]),
    );
    const art = await one(db.definer().from("articles").select("live_revision").eq("id", a.p_article).maybeSingle());
    await audit(db, c, "unpublished", a.p_article, art?.live_revision ?? null, { reason });
    return null;
  },
  async used_category_ids(db) {
    const rows = await all(db.definer().from("articles").select("category_id").eq("status", "published"));
    return [...new Set(rows.map((r) => r.category_id).filter(Boolean))].map((category_id) => ({ category_id }));
  },
  async brief_submit(db, c, a) {
    if (!canEdit(c)) fail("staff only");
    const rows = await all(db.definer(true).from("daily_briefs").update({ status: "in_review" }).eq("id", a.p_brief).eq("status", "draft").select("id"));
    if (!rows.length) fail("only a draft brief can be submitted");
    return null;
  },
  async brief_publish(db, c, a) {
    if (!isHumanAdmin(c)) fail("only a signed-in human owner or super admin can publish a brief");
    const d = db.definer();
    const items = await all(d.from("daily_brief_items").select("article_id").eq("brief_id", a.p_brief));
    if (!items.length) fail("a brief needs at least one story");
    const arts = await all(d.from("articles").select("id, status").in("id", items.map((i) => i.article_id)));
    if (arts.some((x) => x.status !== "published") || arts.length < new Set(items.map((i) => i.article_id)).size) fail("every story in a brief must already be published");
    const rows = await all(
      db.definer(true).from("daily_briefs").update({ status: "published", approved_by: c.uid, approved_at: nowIso(), published_at: nowIso() }).eq("id", a.p_brief).eq("status", "in_review").select("id"),
    );
    if (!rows.length) fail("only a brief in review can be published");
    return null;
  },
  async brief_unpublish(db, c, a) {
    if (!isHumanAdmin(c)) fail("only a human admin can unpublish a brief");
    await run(db.definer(true).from("daily_briefs").update({ status: "draft", approved_by: null, approved_at: null, published_at: null }).eq("id", a.p_brief).eq("status", "published"));
    return null;
  },

  /* ---- the AI writer API (Muse) ---- */
  async api_list_categories(db, _c, a) {
    await apiAuth(db, a.p_token, "stories:read");
    const rows = await all(db.definer().from("categories").select("slug, name, sort_order").eq("is_active", true).order("sort_order"));
    return rows.map(({ slug, name }) => ({ slug, name }));
  },
  async api_list_stories(db, _c, a) {
    await apiAuth(db, a.p_token, "stories:read");
    const bot = await apiBot(db);
    let q = db.definer().from("articles").select("id, slug, title, summary, status, lifecycle_state, published_at, updated_at, created_by").or(`status.eq.published,created_by.eq.${bot.id}`);
    if (a.p_status) q = q.eq("status", a.p_status);
    const rows = await all(q);
    const lim = Math.min(Math.max(Number(a.p_limit ?? 20) || 20, 1), 50);
    return rows
      .sort((x, y) => String(y.published_at ?? y.updated_at).localeCompare(String(x.published_at ?? x.updated_at)))
      .slice(0, lim)
      .map(({ created_by, ...r }) => ({ ...r, made_by_muse: created_by === bot.id }));
  },
  async api_get_story(db, _c, a) {
    await apiAuth(db, a.p_token, "stories:read");
    const bot = await apiBot(db);
    const r = await one(
      db
        .definer()
        .from("articles")
        .select("id, slug, title, summary, body, status, lifecycle_state, category_id, cover_image_url, cover_image_alt, cover_image_credit, sources, review_note, published_at, updated_at")
        .eq("id", a.p_id)
        .or(`status.eq.published,created_by.eq.${bot.id}`)
        .maybeSingle(),
    );
    if (!r) fail("story_not_found");
    return r;
  },
  async api_submit_for_review(db, _c, a) {
    await apiAuth(db, a.p_token, "stories:submit");
    const bot = await apiBot(db);
    const d = db.definer();
    const art = await one(d.from("articles").select("*").eq("id", a.p_id).eq("created_by", bot.id).eq("status", "draft").maybeSingle());
    if (!art) fail("draft_not_found_or_not_editable");
    if (art.summary === null) fail("add a summary before submitting");
    if (!trim(art.body)) fail("write the story before submitting");
    if (!art.category_id) fail("choose a category before submitting");
    if (!Array.isArray(art.sources) || art.sources.length === 0) fail("add at least one source before submitting");
    if (art.cover_image_url && !art.cover_image_alt) fail("cover image needs a description");
    const bdb = new (db.constructor as any)(async () => bot.ctx, { bypass: true }) as Db;
    await run(bdb.from("articles").update({ lifecycle_state: "pending_admin_review", status: "in_review" }).eq("id", a.p_id));
    try {
      await audit(bdb, bot.ctx, "state_pending_admin_review", a.p_id, art.latest_revision, { via: "api" });
    } catch {
      /* ignore */
    }
    return { id: a.p_id, status: "in_review", message: "Waiting for a human to approve it in the Review Queue. Nothing is published." };
  },
  async api_analytics(db, _c, a) {
    await apiAuth(db, a.p_token, "analytics:read");
    const days = Math.min(Math.max(Number(a.p_days ?? 7) || 7, 1), 90);
    const rows = (await all(db.definer().from("site_pings").select("visitor, path").gt("at", new Date(Date.now() - days * 86_400_000).toISOString()))).filter(
      (r) => !String(r.path).startsWith("/admin") && !String(r.path).startsWith("/api"),
    );
    const pages = new Map<string, any[]>();
    for (const r of rows) {
      if (!pages.has(r.path)) pages.set(r.path, []);
      pages.get(r.path)!.push(r);
    }
    return {
      days,
      views: rows.length,
      unique_visitors: new Set(rows.map((r) => r.visitor)).size,
      top_pages: [...pages.entries()]
        .map(([path, rs]) => ({ path, views: rs.length, visitors: new Set(rs.map((r) => r.visitor)).size }))
        .sort((x, y) => y.views - x.views)
        .slice(0, 15),
    };
  },
  async upload_slot_ok(db, _c, a) {
    const r = await one(db.definer().from("api_upload_slots").select("path, used_at, expires_at").eq("path", a.p_name).is("used_at", null).maybeSingle());
    return !!r && new Date(r.expires_at).getTime() > Date.now();
  },
  async api_new_upload_slot(db, _c, a) {
    const tid = await apiAuth(db, a.p_token, "covers:upload");
    if (!["jpg", "png", "webp"].includes(a.p_ext)) fail("use a jpg, png or webp image");
    const d = db.definer();
    const n = await count(d.from("api_upload_slots").select("path", { count: "exact", head: true }).eq("token_id", tid).gt("created_at", new Date(Date.now() - 86_400_000).toISOString()));
    if (n >= 5000) fail("upload limit reached for today (500 images)");
    const now = new Date();
    const p = `muse/${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${a.p_ext}`;
    await run(d.from("api_upload_slots").insert({ path: p, token_id: tid, expires_at: new Date(Date.now() + 10 * 60_000).toISOString() }));
    return p;
  },
  async api_finish_upload(db, _c, a) {
    const tid = await apiAuth(db, a.p_token, "covers:upload");
    try {
      await aw("GET", `/storage/buckets/article-images/files/${fileIdFor(a.p_path)}`);
    } catch {
      fail("the image was not uploaded");
    }
    const rows = await all(db.definer().from("api_upload_slots").update({ used_at: nowIso() }).eq("path", a.p_path).eq("token_id", tid).is("used_at", null).select("path"));
    if (!rows.length) fail("upload_slot_not_found");
    return `${siteOrigin()}/storage/v1/object/public/article-images/${a.p_path}`;
  },
  async api_create_draft(db, _c, a) {
    await apiAuth(db, a.p_token, "stories:draft");
    const bot = await apiBot(db);
    const f = a.p_fields ?? {};
    const d = db.definer();
    const title = trim(f.title);
    if (clen(title) < 1 || clen(title) > 200) fail("title must be 1 to 200 characters");
    const summary = nullif(trim(f.summary));
    if (summary && clen(summary) > 500) fail("summary must be 500 characters or fewer");
    const body = String(f.body ?? "");
    if (clen(body) > 150000) fail("body is too long");
    let cat: string | null = null;
    if (f.category_slug) {
      const r = await one(d.from("categories").select("id").eq("slug", f.category_slug).eq("is_active", true).maybeSingle());
      if (!r) fail("unknown category_slug");
      cat = r.id;
    }
    const sources = cleanSources(f.sources);
    const images = cleanImages(f.images);
    const cover = nullif(trim(f.cover_image_url));
    if (cover && !isArticleImage(cover)) fail("cover_image_url must be an image already uploaded to NovaPov");
    const alt = nullif(trim(f.cover_image_alt).slice(0, 200));
    const credit = nullif(trim(f.cover_image_credit).slice(0, 120));
    if (cover && !alt) fail("cover_image_alt is required with a cover image");
    const slug = await apiSlug(db, title);
    const bdb = new (db.constructor as any)(async () => bot.ctx, { bypass: true }) as Db;
    const row = await one(
      bdb
        .from("articles")
        .insert({
          slug,
          title,
          summary,
          body,
          category_id: cat,
          status: "draft",
          lifecycle_state: "draft_ready",
          kind: "news",
          sources,
          cover_image_url: cover,
          cover_image_alt: cover ? alt : null,
          cover_image_credit: cover ? credit : null,
          author_id: bot.id,
          author_name: "Muse (AI draft)",
          author_role: "Staff",
          images,
        })
        .select("id")
        .single(),
    );
    return { id: row.id, slug, status: "draft", edit_path: "/admin/articles/" + row.id };
  },
  async api_update_draft(db, _c, a) {
    await apiAuth(db, a.p_token, "stories:draft");
    const bot = await apiBot(db);
    const f = a.p_fields ?? {};
    const d = db.definer();
    const art = await one(d.from("articles").select("*").eq("id", a.p_id).eq("created_by", bot.id).eq("status", "draft").maybeSingle());
    if (!art) fail("draft_not_found_or_not_editable");
    const has = (k: string) => Object.prototype.hasOwnProperty.call(f, k);
    const title = has("title") ? trim(f.title) : art.title;
    if (clen(title) < 1 || clen(title) > 200) fail("title must be 1 to 200 characters");
    const summary = has("summary") ? nullif(trim(f.summary)) : art.summary;
    if (summary && clen(summary) > 500) fail("summary must be 500 characters or fewer");
    const body = has("body") ? String(f.body ?? "") : art.body;
    if (clen(body) > 150000) fail("body is too long");
    let cat = art.category_id;
    if (has("category_slug")) {
      const r = await one(d.from("categories").select("id").eq("slug", f.category_slug).eq("is_active", true).maybeSingle());
      if (!r) fail("unknown category_slug");
      cat = r.id;
    }
    const sources = has("sources") ? cleanSources(f.sources) : art.sources;
    const images = has("images") ? cleanImages(f.images) : art.images;
    const cover = has("cover_image_url") ? nullif(trim(f.cover_image_url)) : art.cover_image_url;
    if (cover && !isArticleImage(cover)) fail("cover_image_url must be an image already uploaded to NovaPov");
    const alt = has("cover_image_alt") ? nullif(trim(f.cover_image_alt).slice(0, 200)) : art.cover_image_alt;
    const credit = has("cover_image_credit") ? nullif(trim(f.cover_image_credit).slice(0, 120)) : art.cover_image_credit;
    if (cover && !alt) fail("cover_image_alt is required with a cover image");
    const bdb = new (db.constructor as any)(async () => bot.ctx, { bypass: true }) as Db;
    await run(
      bdb
        .from("articles")
        .update({ title, summary, body, category_id: cat, sources, images, cover_image_url: cover, cover_image_alt: cover ? alt : null, cover_image_credit: cover ? credit : null })
        .eq("id", a.p_id),
    );
    return { id: a.p_id, status: "draft" };
  },
};

async function creatorsList(db: Db, handle: string | null) {
  const d = db.definer();
  let q = d.from("creators").select("user_id, handle, bio, headline, location, socials, created_at").eq("is_active", true);
  if (handle !== null) q = q.eq("handle", handle);
  const cs = await all(q);
  const out = [];
  for (const c of cs) {
    const p = await one(d.from("profiles").select("display_name, avatar_url").eq("id", c.user_id).maybeSingle());
    if (!p) continue;
    const articles = await count(d.from("articles").select("id", { count: "exact", head: true }).eq("created_by", c.user_id).eq("status", "published"));
    const followers = await count(d.from("creator_follows").select("follower_id", { count: "exact", head: true }).eq("creator_id", c.user_id));
    out.push({
      user_id: c.user_id,
      handle: c.handle,
      display_name: p.display_name,
      avatar_url: p.avatar_url,
      bio: c.bio,
      articles,
      followers,
      headline: c.headline,
      location: c.location,
      socials: c.socials,
      _created: c.created_at,
    });
  }
  return out.map((x) => {
    if (handle === null) return x;
    const { _created, ...rest } = x;
    void _created;
    return rest as typeof x;
  });
}

/** Timed jobs that pg_cron used to run (called by /api/cron/tick). */
export async function runScheduledJobs(db: Db) {
  const d = db.definer();
  const dt = db.definer(true);
  let published = 0;
  const due = await all(d.from("articles").select("*").eq("status", "scheduled").lte("scheduled_for", nowIso()));
  for (const r of due) {
    const by = r.scheduled_by ? await one(d.from("profiles").select("role, is_ai").eq("id", r.scheduled_by).maybeSingle()) : null;
    const ok = await one(d.from("article_approvals").select("id").eq("article_id", r.id).eq("revision_no", r.latest_revision).is("invalidated_at", null).limit(1).maybeSingle());
    if (by && ["owner", "super_admin"].includes(by.role) && !by.is_ai && ok) {
      const rev = (await one(d.from("article_revisions").select("*").eq("article_id", r.id).eq("revision_no", r.latest_revision).maybeSingle())) ?? {};
      await publishNow(db, r, rev, { published_at: r.scheduled_for });
      await run(d.from("editorial_audit_log").insert({ actor: r.scheduled_by, action: "published_by_schedule", article_id: r.id, revision_no: r.latest_revision }));
      published++;
    } else {
      await run(dt.from("articles").update({ status: "in_review", lifecycle_state: "pending_admin_review", scheduled_for: null, scheduled_by: null }).eq("id", r.id));
      await run(
        d.from("editorial_audit_log").insert({
          action: "schedule_blocked",
          article_id: r.id,
          revision_no: r.latest_revision,
          detail: { reason: "no valid approval of the current revision, or scheduler not an authorised human" },
        }),
      );
    }
  }
  await run(d.from("ad_campaigns").update({ status: "ended" }).eq("status", "active").lte("ends_at", nowIso()));
  await run(dt.from("articles").update({ is_breaking: false }).eq("is_breaking", true).lt("published_at", new Date(Date.now() - 3 * 3600_000).toISOString()));
  const hour = new Date().getUTCHours();
  const minute = new Date().getUTCMinutes();
  if (hour === 3 && minute < 2) await run(d.from("site_pings").delete().lt("at", new Date(Date.now() - 90 * 86_400_000).toISOString()));
  return { published };
}

export async function callRpc(db: Db, name: string, args: Args) {
  const fn = RPC[name];
  if (!fn) return { data: null, error: { message: `Could not find the function public.${name} in the schema cache`, code: "PGRST202", details: null, hint: null } };
  try {
    const ctx = await db.ctx();
    const data = await fn(db, ctx, args ?? {});
    return { data, error: null, count: null, status: 200, statusText: "OK" };
  } catch (e) {
    if (isNextSignal(e)) throw e;
    const pg = e instanceof PgThrow ? e.pg : { message: e instanceof Error ? e.message : String(e), code: "XX000", details: null, hint: null };
    if (!(e instanceof PgThrow)) console.error(`[rpc] ${name}:`, pg.message);
    return { data: null, error: pg, count: null, status: 400, statusText: "Error" };
  }
}
