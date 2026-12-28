"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin, requireEditor } from "@/lib/auth/session";
import { slugify } from "@/lib/news/format";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (v: string) => (v ? v : null);
const https = z.string().url().max(1000).refine((u) => u.startsWith("https://"), "https only");
const back = (path: string, msg: string, err = false): never => {
  revalidatePath(path);
  redirect(`${path}?${err ? "error" : "notice"}=${encodeURIComponent(msg)}`);
};
const refresh = () => ["/companies", "/people", "/threads", "/news"].forEach((p) => revalidatePath(p, "layout"));

export async function saveEntity(f: FormData) {
  await requireEditor();
  const kind = z.enum(["company", "person", "topic"]).safeParse(s(f, "kind"));
  const name = z.string().min(1).max(120).safeParse(s(f, "name"));
  if (!kind.success || !name.success) back("/admin/entities", "Choose a type and enter a name.", true);
  const slug = slugify(s(f, "slug") || s(f, "name")).slice(0, 80);
  const urls = ["image_url", "website_url", "x_url", "linkedin_url"].map((k) => s(f, k));
  if (urls.some((u) => u && !https.safeParse(u).success)) back("/admin/entities", "Links must start with https://", true);
  const id = s(f, "id");
  const row = {
    kind: kind.data!, slug, name: name.data!, tagline: opt(s(f, "tagline").slice(0, 200)), summary: opt(s(f, "summary").slice(0, 4000)),
    image_url: opt(urls[0]), website_url: opt(urls[1]), x_url: opt(urls[2]), linkedin_url: opt(urls[3]), updated_at: new Date().toISOString(),
  };
  const db = await createClient();
  const { error } = id ? await db.from("entities").update(row).eq("id", id) : await db.from("entities").insert(row);
  refresh();
  back("/admin/entities", error ? (error.code === "23505" ? "That web address (slug) is already used." : "Couldn't save.") : "Saved.", !!error);
}
export async function toggleEntity(f: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(s(f, "id"));
  if (!id.success) redirect("/admin/entities");
  const db = await createClient();
  await db.from("entities").update({ is_active: s(f, "show") === "1" }).eq("id", id.data);
  refresh();
  back("/admin/entities", "Updated.");
}
export async function deleteEntity(f: FormData) {
  await requireAdmin();
  const id = z.uuid().safeParse(s(f, "id"));
  if (!id.success) redirect("/admin/entities");
  const db = await createClient();
  await db.from("entities").delete().eq("id", id.data);
  refresh();
  back("/admin/entities", "Deleted.");
}
/** Tag or untag a story with an entity, by the story's web address (slug). */
export async function tagStory(f: FormData) {
  await requireEditor();
  const entityId = z.uuid().safeParse(s(f, "entity_id"));
  let slug = s(f, "story").replace(/^https?:\/\/[^/]+/, "").replace(/^\/news\//, "").replace(/[/?#].*$/, "");
  slug = slug.trim();
  if (!entityId.success || !slug) back("/admin/entities", "Pick an entity and paste the story's link.", true);
  const db = await createClient();
  const { data: a } = await db.from("articles").select("id").eq("slug", slug).maybeSingle();
  if (!a) back("/admin/entities", "No story found for that link.", true);
  const remove = s(f, "remove") === "1";
  const { error } = remove
    ? await db.from("article_entities").delete().eq("article_id", a!.id).eq("entity_id", entityId.data!)
    : await db.from("article_entities").upsert({ article_id: a!.id, entity_id: entityId.data! });
  refresh();
  back("/admin/entities", error ? "Couldn't tag it." : remove ? "Tag removed." : "Story tagged.", !!error);
}
export async function addEntityLink(f: FormData) {
  await requireEditor();
  const p = z.object({ from_id: z.uuid(), to_id: z.uuid(), relation: z.string().min(2).max(60) }).safeParse({ from_id: s(f, "from_id"), to_id: s(f, "to_id"), relation: s(f, "relation") });
  if (!p.success || p.data.from_id === p.data.to_id) back("/admin/entities", "Pick two different entities and describe the link (for example, CEO of).", true);
  const db = await createClient();
  const { error } = await db.from("entity_links").upsert(p.data!, { onConflict: "from_id,to_id,relation" });
  refresh();
  back("/admin/entities", error ? "Couldn't save the link." : "Link added.", !!error);
}
export async function removeEntityLink(f: FormData) {
  await requireEditor();
  const id = z.uuid().safeParse(s(f, "id"));
  if (!id.success) redirect("/admin/entities");
  const db = await createClient();
  await db.from("entity_links").delete().eq("id", id.data);
  refresh();
  back("/admin/entities", "Link removed.");
}

// ---- Story threads (story evolution) ----
export async function saveThread(f: FormData) {
  await requireEditor();
  const title = z.string().min(3).max(160).safeParse(s(f, "title"));
  if (!title.success) back("/admin/threads", "Give the story thread a title.", true);
  const db = await createClient();
  const { error } = await db.from("story_threads").insert({ title: title.data, slug: slugify(s(f, "slug") || title.data!).slice(0, 80), summary: opt(s(f, "summary").slice(0, 1000)) });
  refresh();
  back("/admin/threads", error ? (error.code === "23505" ? "That web address is already used." : "Couldn't save.") : "Thread created.", !!error);
}
export async function addToThread(f: FormData) {
  await requireEditor();
  const tid = z.uuid().safeParse(s(f, "thread_id"));
  const slug = s(f, "story").replace(/^https?:\/\/[^/]+/, "").replace(/^\/news\//, "").replace(/[/?#].*$/, "").trim();
  if (!tid.success || !slug) back("/admin/threads", "Pick a thread and paste the story's link.", true);
  const db = await createClient();
  const { data: a } = await db.from("articles").select("id").eq("slug", slug).maybeSingle();
  if (!a) back("/admin/threads", "No story found for that link.", true);
  const { error } = await db.from("thread_articles").upsert({ thread_id: tid.data!, article_id: a!.id, note: opt(s(f, "note").slice(0, 300)) });
  refresh();
  back("/admin/threads", error ? "Couldn't add it." : "Story added to the thread.", !!error);
}
export async function removeFromThread(f: FormData) {
  await requireEditor();
  const tid = z.uuid().safeParse(s(f, "thread_id"));
  const aid = z.uuid().safeParse(s(f, "article_id"));
  if (!tid.success || !aid.success) redirect("/admin/threads");
  const db = await createClient();
  await db.from("thread_articles").delete().eq("thread_id", tid.data).eq("article_id", aid.data);
  refresh();
  back("/admin/threads", "Removed from the thread.");
}
export async function deleteThread(f: FormData) {
  await requireAdmin();
  const id = z.uuid().safeParse(s(f, "id"));
  if (!id.success) redirect("/admin/threads");
  const db = await createClient();
  await db.from("story_threads").delete().eq("id", id.data);
  refresh();
  back("/admin/threads", "Thread deleted.");
}
