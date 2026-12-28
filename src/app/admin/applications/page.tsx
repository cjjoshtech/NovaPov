import type { Metadata } from "next";
import { deleteApplication, updateApplication } from "@/lib/join/actions";
import { APPLICATION_STATUSES, JOIN_CATEGORIES } from "@/lib/join/roles";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/news/format";
import { firstParam } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Applications" };
export const dynamic = "force-dynamic";

type Row = {
  id: string; reference_code: string; full_name: string; email: string; country: string; category: string; role: string;
  skills: string; links: string; availability: string; motivation: string; contact_method: string; contact_detail: string;
  status: string; admin_notes: string; created_at: string; retain_until: string;
};
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ApplicationsAdmin({ searchParams }: Props) {
  await requireAdmin();
  const q = await searchParams;
  const cat = firstParam(q.category) ?? "";
  const status = firstParam(q.status) ?? "";
  const supabase = await createClient();
  let query = supabase.from("contributor_applications").select("*").order("created_at", { ascending: false }).limit(200);
  if (cat) query = query.eq("category", cat);
  if (status) query = query.eq("status", status);
  const { data } = await query;
  const rows = (data ?? []) as Row[];
  const catName = (id: string) => JOIN_CATEGORIES.find((c) => c.id === id)?.name ?? id;
  const sel = "min-h-10 rounded-full border border-line bg-bg px-4 text-sm text-fg";

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Applications</h1>
      <p className="mt-3 text-fg-2">From the Join NovaPov page. Visible to administrators only. Accepted does not mean paid employment.</p>
      <form className="mt-6 flex flex-wrap gap-2" method="get">
        <select name="category" defaultValue={cat} className={sel}>
          <option value="">All areas</option>
          {JOIN_CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="status" defaultValue={status} className={sel}>
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button type="submit" className="min-h-10 rounded-full bg-accent px-5 text-sm text-white">Filter</button>
      </form>
      {rows.length === 0 ? <p className="mt-8 text-fg-2">No applications yet.</p> : (
        <ul className="mt-8 space-y-4">
          {rows.map((a) => (
            <li key={a.id} className="rounded-2xl border border-line bg-card p-4 md:p-5">
              <p className="text-sm text-fg-2">
                <span className="font-medium text-fg">{a.full_name}</span> · {a.reference_code} · {timeAgo(a.created_at)} · {a.country}
                <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs text-fg">{a.status}</span>
              </p>
              <p className="mt-2 text-fg"><span className="font-medium">{a.role}</span> <span className="text-fg-2">({catName(a.category)})</span></p>
              <p className="mt-2 text-sm text-fg-2">
                <a href={`mailto:${a.email}`} className="break-all text-accent-bright underline underline-offset-4">{a.email}</a>
                {a.contact_method === "whatsapp" ? <> · WhatsApp: {a.contact_detail}</> : <> · prefers email</>}
              </p>
              <p className="mt-3 whitespace-pre-line break-words leading-7 text-fg-2"><span className="font-medium text-fg">Skills:</span> {a.skills}</p>
              {a.links ? <p className="mt-2 whitespace-pre-line break-all leading-7 text-fg-2"><span className="font-medium text-fg">Links:</span> {a.links}</p> : null}
              {a.availability ? <p className="mt-2 leading-7 text-fg-2"><span className="font-medium text-fg">Availability:</span> {a.availability}</p> : null}
              <p className="mt-2 whitespace-pre-line break-words leading-7 text-fg-2"><span className="font-medium text-fg">Why:</span> {a.motivation}</p>
              <form action={updateApplication} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <select name="status" defaultValue={a.status} className={sel}>
                  {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <textarea name="admin_notes" rows={3} maxLength={5000} defaultValue={a.admin_notes} placeholder="Private notes and follow-up history" className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg" />
                <button type="submit" className="min-h-10 rounded-full border border-line px-5 text-sm text-fg">Save</button>
              </form>
              <form action={deleteApplication} className="mt-2">
                <input type="hidden" name="id" value={a.id} />
                <button type="submit" className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm text-red-300">Delete application</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
