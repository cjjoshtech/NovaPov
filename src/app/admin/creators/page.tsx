import { revalidatePath } from "next/cache";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";

export const metadata = { title: "Creators" };

async function setActive(formData: FormData) {
  "use server";
  const { profile } = await requireStaff();
  if (profile.role !== "owner" && profile.role !== "super_admin") return;
  const id = String(formData.get("id") ?? "");
  const active = formData.get("active") === "1";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const supabase = await createClient();
  await supabase.from("creators").update({ is_active: active }).eq("user_id", id);
  revalidatePath("/admin/creators");
  revalidatePath("/creators");
}

type C = { user_id: string; handle: string; bio: string | null; is_active: boolean };
type P = { id: string; display_name: string | null; email: string | null };

export default async function AdminCreatorsPage() {
  await requireStaff();
  const supabase = await createClient();
  const { data } = await supabase.from("creators").select("user_id, handle, bio, is_active").order("created_at", { ascending: true });
  const rows = (data ?? []) as C[];
  const ids = rows.map((r) => r.user_id);
  const { data: pr } = ids.length ? await supabase.from("profiles").select("id, display_name, email").in("id", ids) : { data: [] };
  const names = new Map(((pr ?? []) as P[]).map((p) => [p.id, p]));
  const active = rows.filter((r) => r.is_active).length;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-fg md:text-3xl">Creators</h1>
      <p className="mt-2 text-fg-2">People shown on the public Creators page. Turn a creator off to hide their page.</p>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:max-w-md">
        <div className="rounded-2xl border border-line bg-card p-4"><p className="text-xs uppercase tracking-wider text-fg-2">Total</p><p className="text-2xl font-semibold tabular-nums text-fg">{rows.length}</p></div>
        <div className="rounded-2xl border border-line bg-card p-4"><p className="text-xs uppercase tracking-wider text-fg-2">Visible</p><p className="text-2xl font-semibold tabular-nums text-fg">{active}</p></div>
      </div>
      <ul className="mt-6 space-y-3">
        {rows.map((c) => {
          const p = names.get(c.user_id);
          return (
            <li key={c.user_id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-card p-4">
              <div className="min-w-0">
                <p className="truncate font-semibold text-fg">{p?.display_name ?? c.handle}</p>
                <p className="truncate text-sm text-fg-2">@{c.handle}{p?.email ? ` · ${p.email}` : ""}</p>
                {c.bio ? <p className="mt-1 line-clamp-2 text-sm text-fg-2">{c.bio}</p> : null}
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${c.is_active ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>{c.is_active ? "Visible" : "Hidden"}</span>
                {c.is_active ? <Link href={`/creators/${c.handle}`} className="rounded-full border border-line px-4 py-2 text-sm text-fg hover:border-cyan-400">View</Link> : null}
                <form action={setActive}>
                  <input type="hidden" name="id" value={c.user_id} />
                  <input type="hidden" name="active" value={c.is_active ? "0" : "1"} />
                  <button type="submit" className="min-h-10 rounded-full border border-line px-4 text-sm font-medium text-fg hover:border-cyan-400">{c.is_active ? "Hide" : "Show"}</button>
                </form>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length === 0 ? <p className="mt-6 text-fg-2">No creators yet.</p> : null}
    </div>
  );
}
