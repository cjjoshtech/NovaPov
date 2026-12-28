import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { addSubcategory, renameCategory, setCategoryActive } from "@/lib/categories/actions";

export const metadata: Metadata = { title: "Categories" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
type Cat = { id: string; slug: string; name: string; parent_id: string | null; sort_order: number; is_active: boolean; legacy: boolean };

export default async function CategoriesAdmin({ searchParams }: Props) {
  await requireAdmin();
  const q = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase.from("categories").select("id, slug, name, parent_id, sort_order, is_active, legacy").order("sort_order");
  const all = (data ?? []) as Cat[];
  const { data: counts } = await supabase.from("articles").select("category_id");
  const n = new Map<string, number>();
  for (const r of counts ?? []) if (r.category_id) n.set(r.category_id as string, (n.get(r.category_id as string) ?? 0) + 1);
  const mains = all.filter((c) => !c.parent_id);
  const notice = firstParam(q.notice), error = firstParam(q.error);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Categories</h1>
      <p className="mt-3 max-w-2xl text-fg-2">NovaPov has exactly four main categories. You can add, rename and switch off subcategories under them. The AI may suggest a subcategory but cannot create one.</p>
      {notice ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">{notice}</p> : null}
      {error ? <p role="alert" className="mt-5 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-fg">{error}</p> : null}
      <div className="mt-8 grid grid-cols-[minmax(0,1fr)] gap-8">
        {mains.map((m) => {
          const subs = all.filter((c) => c.parent_id === m.id);
          return (
            <section key={m.id} aria-labelledby={`c-${m.id}`} className="rounded-2xl border border-line bg-card p-4 md:p-5">
              <h2 id={`c-${m.id}`} className="text-xl font-semibold text-fg">{m.name} <span className="text-sm font-normal text-fg-2">· {subs.filter((s) => !s.legacy).length} approved subcategories</span></h2>
              <ul className="mt-4 divide-y divide-line">
                {subs.map((s) => (
                  <li key={s.id} className="grid gap-2 py-3">
                    <form action={renameCategory} className="flex min-w-0 items-center gap-2">
                      <input type="hidden" name="id" value={s.id} />
                      <label className="sr-only" htmlFor={`n-${s.id}`}>Name</label>
                      <input id={`n-${s.id}`} name="name" defaultValue={s.name} className="w-full min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-base text-fg" />
                      <button className="min-h-10 shrink-0 rounded-full border border-line px-4 text-sm text-fg">Rename</button>
                    </form>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-fg-2">{n.get(s.id) ?? 0} stories{s.legacy ? " · old V2 subcategory" : ""}{!s.is_active ? " · off" : ""}</span>
                    <form action={setCategoryActive}>
                      <input type="hidden" name="id" value={s.id} /><input type="hidden" name="active" value={s.is_active ? "0" : "1"} />
                      <button className="min-h-10 rounded-full border border-line px-4 text-sm text-fg">{s.is_active ? "Switch off" : "Switch on"}</button>
                    </form>
                    </div>
                  </li>
                ))}
              </ul>
              <form action={addSubcategory} className="mt-4 flex flex-wrap items-end gap-2">
                <input type="hidden" name="parent" value={m.id} />
                <label className="grid gap-1 text-sm text-fg">Add a subcategory<input name="name" maxLength={80} className="rounded-xl border border-line bg-bg px-3 py-2 text-base" /></label>
                <button className="min-h-10 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2">Add</button>
              </form>
            </section>
          );
        })}
      </div>
    </>
  );
}
