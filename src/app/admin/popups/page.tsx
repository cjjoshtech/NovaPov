import type { Metadata } from "next";
import { deletePopup, savePopup, saveTopRoles } from "@/lib/popups/actions";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Pop-ups" };
export const dynamic = "force-dynamic";

type Row = { id: string; title: string; message: string; button_label: string; button_url: string; interval_minutes: number; active: boolean };

const input = "mt-1 w-full rounded-2xl border border-line bg-bg px-4 py-3 text-base text-fg";

function PopupFields({ p }: { p?: Row }) {
  return (
    <>
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      <label className="block text-sm font-medium text-fg">Title
        <input name="title" required maxLength={80} defaultValue={p?.title ?? ""} className={input} />
      </label>
      <label className="block text-sm font-medium text-fg">Message
        <textarea name="message" required rows={3} maxLength={300} defaultValue={p?.message ?? ""} className={input} />
      </label>
      <label className="block text-sm font-medium text-fg">Button text (optional)
        <input name="button_label" maxLength={40} defaultValue={p?.button_label ?? ""} className={input} />
      </label>
      <label className="block text-sm font-medium text-fg">Button link (optional)
        <input name="button_url" maxLength={300} defaultValue={p?.button_url ?? ""} placeholder="/join or https://…" className={input} />
      </label>
      <label className="block text-sm font-medium text-fg">Comes back every
        <select name="interval_minutes" defaultValue={String(p?.interval_minutes ?? 5)} className={input}>
          <option value="3">3 minutes</option>
          <option value="5">5 minutes</option>
          <option value="10">10 minutes</option>
        </select>
      </label>
      <label className="flex items-center gap-3 text-sm text-fg">
        <input type="checkbox" name="active" defaultChecked={p?.active ?? false} className="h-5 w-5" /> Show this pop-up on the site (turns any other one off)
      </label>
    </>
  );
}

export default async function PopupsAdmin() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data }, { data: setting }] = await Promise.all([
    supabase.from("popups").select("*").order("created_at", { ascending: false }),
    supabase.from("site_settings").select("value").eq("key", "join_top_roles").maybeSingle(),
  ]);
  const rows = (data ?? []) as Row[];
  const roles = typeof setting?.value === "string" ? setting.value : "";

  return (
    <div className="mx-auto max-w-xl">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Pop-ups</h1>
      <p className="mt-3 text-fg-2">A small card that appears about a minute after a visitor arrives, then comes back after the time you choose. Visitors can close it. Only one can be on at a time. It does not show on the Join, Login, Register or Admin pages.</p>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-fg">New pop-up</h2>
        <form action={savePopup} className="mt-4 space-y-4 rounded-2xl border border-line bg-card p-4">
          <PopupFields />
          <button type="submit" className="min-h-11 rounded-full bg-accent px-6 text-sm font-medium text-white">Create</button>
        </form>
      </section>

      <section className="mt-10">
        <h2 className="text-lg font-semibold text-fg">Your pop-ups</h2>
        {rows.length === 0 ? <p className="mt-3 text-fg-2">None yet.</p> : (
          <ul className="mt-4 space-y-4">
            {rows.map((p) => (
              <li key={p.id} className="rounded-2xl border border-line bg-card p-4">
                <p className="text-sm text-fg-2">{p.active ? "On" : "Off"}</p>
                <form action={savePopup} className="mt-2 space-y-4">
                  <PopupFields p={p} />
                  <button type="submit" className="min-h-10 rounded-full border border-line px-5 text-sm text-fg">Save</button>
                </form>
                <form action={deletePopup} className="mt-2">
                  <input type="hidden" name="id" value={p.id} />
                  <button type="submit" className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm text-red-300">Delete</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-lg font-semibold text-fg">&ldquo;We&rsquo;re looking for&rdquo; on the Join page</h2>
        <p className="mt-2 text-sm text-fg-2">Up to 5 roles you need most, one per line. Leave empty to hide it.</p>
        <form action={saveTopRoles} className="mt-4 space-y-3">
          <textarea name="roles" rows={5} maxLength={600} defaultValue={roles} className={input} />
          <button type="submit" className="min-h-10 rounded-full border border-line px-5 text-sm text-fg">Save roles</button>
        </form>
      </section>
    </div>
  );
}
