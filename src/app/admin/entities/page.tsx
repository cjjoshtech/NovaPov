import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { EntityPhotoField } from "@/components/admin/EntityPhotoField";
import { saveEntity, toggleEntity, deleteEntity, tagStory, addEntityLink, removeEntityLink } from "@/lib/entities/actions";

export const metadata: Metadata = { title: "Companies and people" };
export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function EntitiesAdmin({ searchParams }: Props) {
  const { profile } = await requireStaff();
  const q = await searchParams;
  const db = await createClient();
  const [{ data: ents }, { data: links }] = await Promise.all([
    db.from("entities").select("id, kind, slug, name, tagline, summary, image_url, website_url, x_url, linkedin_url, is_active").order("kind").order("name").limit(500),
    db.from("entity_links").select("id, relation, from:entities!entity_links_from_id_fkey(name), to:entities!entity_links_to_id_fkey(name)").order("created_at", { ascending: false }).limit(100),
  ]);
  const list = ents ?? [];
  const isAdmin = profile.role === "owner" || profile.role === "super_admin";
  const editId = firstParam(q.edit);
  const editing = list.find((e) => e.id === editId);
  const opts = list.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.kind})</option>);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Companies and people</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Profiles shown on the Companies and People pages. Link them to each other (this builds the connection map) and tag stories with them.</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />

      <section className={`mt-8 ${cardCls}`}>
        <h2 className="text-xl font-semibold text-fg">{editing ? `Edit ${editing.name}` : "Add a company or person"}</h2>
        <form action={saveEntity} key={editing?.id ?? "new"} className="mt-3 grid gap-3">
          {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
          <label className="grid gap-1 text-sm text-fg">Type
            <select name="kind" defaultValue={editing?.kind ?? "company"} className={inputCls}><option value="company">Company</option><option value="person">Person</option></select>
          </label>
          <label className="grid gap-1 text-sm text-fg">Name<input name="name" required maxLength={120} defaultValue={editing?.name} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Web address (optional, e.g. elon-musk)<input name="slug" maxLength={80} defaultValue={editing?.slug} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">One-line description (e.g. CEO of Tesla)<input name="tagline" maxLength={200} defaultValue={editing?.tagline ?? ""} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">About (write it yourself; only facts you can source)<textarea name="summary" rows={5} maxLength={4000} defaultValue={editing?.summary ?? ""} className={inputCls} /></label>
          <EntityPhotoField initialUrl={editing?.image_url ?? ""} />
          <label className="grid gap-1 text-sm text-fg">Website (https)<input name="website_url" inputMode="url" defaultValue={editing?.website_url ?? ""} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">X page (https)<input name="x_url" inputMode="url" defaultValue={editing?.x_url ?? ""} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">LinkedIn (https)<input name="linkedin_url" inputMode="url" defaultValue={editing?.linkedin_url ?? ""} className={inputCls} /></label>
          <button type="submit" className={`${primaryBtn} justify-self-start`}>Save</button>
        </form>
      </section>

      <section className={`mt-8 ${cardCls}`}>
        <h2 className="text-xl font-semibold text-fg">Connect two profiles</h2>
        <form action={addEntityLink} className="mt-3 grid gap-3">
          <label className="grid gap-1 text-sm text-fg">From<select name="from_id" className={inputCls}>{opts}</select></label>
          <label className="grid gap-1 text-sm text-fg">How (e.g. CEO of, founder of, owns, rival of, partner of)<input name="relation" required maxLength={60} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">To<select name="to_id" className={inputCls}>{opts}</select></label>
          <button type="submit" className={`${primaryBtn} justify-self-start`}>Add connection</button>
        </form>
        {(links ?? []).length ? (
          <ul className="mt-4 grid gap-2">
            {(links ?? []).map((l) => {
              const r = l as unknown as { id: string; relation: string; from: { name: string }; to: { name: string } };
              return <li key={r.id} className="flex items-center justify-between gap-3 text-sm text-fg"><span>{r.from?.name} · {r.relation} · {r.to?.name}</span><form action={removeEntityLink}><input type="hidden" name="id" value={r.id} /><button className={btnCls}>Remove</button></form></li>;
            })}
          </ul>
        ) : null}
      </section>

      <section className={`mt-8 ${cardCls}`}>
        <h2 className="text-xl font-semibold text-fg">Tag a story</h2>
        <p className="mt-1 text-sm text-fg-2">Paste the story link. It then appears on the profile and the profile shows on the story.</p>
        <form action={tagStory} className="mt-3 grid gap-3">
          <label className="grid gap-1 text-sm text-fg">Profile<select name="entity_id" className={inputCls}>{opts}</select></label>
          <label className="grid gap-1 text-sm text-fg">Story link<input name="story" required placeholder="https://www.novapov.com/news/…" className={inputCls} /></label>
          <div className="flex gap-2"><button type="submit" className={primaryBtn}>Tag story</button><button type="submit" name="remove" value="1" className={btnCls}>Untag</button></div>
        </form>
      </section>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-fg">All profiles ({list.length})</h2>
        <ul className="mt-3 grid gap-3">
          {list.map((e) => (
            <li key={e.id} className={`${cardCls} flex flex-wrap items-center justify-between gap-3`}>
              <div className="min-w-0"><p className="truncate font-medium text-fg">{e.name}</p><p className="text-xs text-fg-2">{e.kind === "person" ? "Person" : "Company"} · {e.is_active ? "Shown" : "Hidden"} · /{e.kind === "person" ? "people" : "companies"}/{e.slug}</p></div>
              <div className="flex gap-2">
                <a href={`/admin/entities?edit=${e.id}`} className={`${btnCls} inline-flex items-center`}>Edit</a>
                <form action={toggleEntity}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="show" value={e.is_active ? "0" : "1"} /><button className={btnCls}>{e.is_active ? "Hide" : "Show"}</button></form>
                {isAdmin ? <form action={deleteEntity}><input type="hidden" name="id" value={e.id} /><button className={btnCls}>Delete</button></form> : null}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
