import type { Metadata } from "next";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/news/format";
import { firstParam } from "@/lib/auth/redirect";

export const metadata: Metadata = { title: "Creator applications" };
export const dynamic = "force-dynamic";

async function decide(formData: FormData) {
  "use server";
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const decision = String(formData.get("decision") ?? "");
  const note = String(formData.get("note") ?? "").slice(0, 2000);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["approve", "reject", "later"].includes(decision)) return;
  const supabase = await createClient();
  await supabase.rpc("decide_creator_application", { p_id: id, p_decision: decision, p_note: note });
  revalidatePath("/admin/creator-applications");
  revalidatePath("/creators");
}

type App = { id: string; user_id: string; full_name: string; bio: string; topics: string; samples: string; why: string; status: string; admin_note: string; created_at: string };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const FILTERS = [
  { id: "", label: "Waiting" },
  { id: "Approved", label: "Approved" },
  { id: "Rejected", label: "Rejected" },
  { id: "all", label: "All" },
];

export default async function CreatorApplicationsAdmin({ searchParams }: Props) {
  await requireAdmin();
  const q = await searchParams;
  const f = firstParam(q.status) ?? "";
  const supabase = await createClient();
  let query = supabase.from("creator_applications").select("*").order("created_at", { ascending: false }).limit(200);
  if (f === "") query = query.in("status", ["New", "Later"]);
  else if (f !== "all") query = query.eq("status", f);
  const { data } = await query;
  const rows = (data ?? []) as App[];
  const { data: profs } = rows.length ? await supabase.from("profiles").select("id, email").in("id", rows.map((r) => r.user_id)) : { data: [] };
  const emails = new Map(((profs ?? []) as { id: string; email: string | null }[]).map((p) => [p.id, p.email]));
  const badge: Record<string, string> = { New: "bg-cyan-500/15 text-cyan-300", Later: "bg-amber-500/15 text-amber-300", Approved: "bg-emerald-500/15 text-emerald-400", Rejected: "bg-rose-500/15 text-rose-400" };

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Creator applications</h1>
      <p className="mt-3 text-fg-2">People who want to write on NovaPov. Approving gives them a public creator page and a creator panel. It does not give them admin access.</p>
      <nav className="mt-6 flex flex-wrap gap-2">
        {FILTERS.map((x) => (
          <a key={x.id} href={x.id ? `?status=${x.id}` : "?"} className={`rounded-full border px-4 py-2 text-sm ${f === x.id ? "border-cyan-400 text-fg" : "border-line text-fg-2"}`}>{x.label}</a>
        ))}
      </nav>
      {rows.length === 0 ? <p className="mt-8 text-fg-2">Nothing here.</p> : (
        <ul className="mt-6 space-y-4">
          {rows.map((a) => (
            <li key={a.id} className="rounded-2xl border border-line bg-card p-4 md:p-5">
              <div className="flex flex-wrap items-center gap-2 text-sm text-fg-2">
                <span className="text-base font-semibold text-fg">{a.full_name}</span>
                <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${badge[a.status] ?? ""}`}>{a.status === "Later" ? "Kept for later" : a.status}</span>
                <span>{timeAgo(a.created_at)}</span>
              </div>
              {emails.get(a.user_id) ? <p className="mt-1 break-all text-sm text-fg-2">{emails.get(a.user_id)}</p> : null}
              <p className="mt-3 whitespace-pre-line break-words leading-7 text-fg-2"><span className="font-medium text-fg">Bio:</span> {a.bio}</p>
              {a.topics ? <p className="mt-2 leading-7 text-fg-2"><span className="font-medium text-fg">Topics:</span> {a.topics}</p> : null}
              {a.samples ? <p className="mt-2 whitespace-pre-line break-all leading-7 text-fg-2"><span className="font-medium text-fg">Samples:</span> {a.samples}</p> : null}
              <p className="mt-2 whitespace-pre-line break-words leading-7 text-fg-2"><span className="font-medium text-fg">Why:</span> {a.why}</p>
              <form action={decide} className="mt-4 space-y-3">
                <input type="hidden" name="id" value={a.id} />
                <textarea name="note" rows={2} maxLength={2000} defaultValue={a.admin_note} placeholder="Private note (optional)" className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-sm text-fg" />
                <div className="flex flex-wrap gap-2">
                  <button type="submit" name="decision" value="approve" className="min-h-11 rounded-full bg-emerald-500 px-5 text-sm font-semibold text-white">Approve</button>
                  <button type="submit" name="decision" value="later" className="min-h-11 rounded-full border border-line px-5 text-sm text-fg">Keep for later</button>
                  <button type="submit" name="decision" value="reject" className="min-h-11 rounded-full border border-red-400/40 px-5 text-sm text-red-300">Reject</button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
