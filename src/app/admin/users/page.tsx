import type { Metadata } from "next";
import { setUserRole } from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "People" };

const ROLES = [
  ["user", "Reader"], ["editor", "Editor"], ["content_manager", "Content manager"], ["analyst", "Analyst"],
  ["automation_manager", "Automation manager"], ["super_admin", "Super admin"], ["owner", "Owner"],
] as const;

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function UsersAdmin({ searchParams }: Props) {
  const { user } = await requireAdmin();
  const params = await searchParams;
  const supabase = await createClient();
  const q = (firstParam(params.q) ?? "").replace(/[^\p{L}\p{N}@._+\- ]/gu, "").trim().slice(0, 80);
  let query = supabase.from("profiles").select("id, email, display_name, role, avatar_url").order("created_at", { ascending: false }).limit(200);
  if (q) query = query.or(`email.ilike.%${q}%,display_name.ilike.%${q}%`);
  const { data } = await query;
  const rows = (data ?? []) as { id: string; email: string | null; display_name: string | null; role: string; avatar_url: string | null }[];
  const error = firstParam(params.error);
  const staffCount = rows.filter((r) => r.role !== "user").length;
  const roleLabel = (r: string) => ROLES.find((x) => x[0] === r)?.[1] ?? r;

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">People</h1>
      <p className="mt-3 text-fg-2">Give someone a role so they can write stories. Only the owner can change owner or super admin.</p>
      {firstParam(params.notice) === "updated" ? <p role="status" className="mt-5 rounded-xl border border-success/30 bg-success/10 px-4 py-3 text-sm text-fg">Role updated.</p> : null}
      {error ? <p role="alert" className="mt-5 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-fg">{error}</p> : null}
      <dl className="mt-6 grid grid-cols-3 gap-3">
        {[
          ["Shown", rows.length],
          ["Team", staffCount],
          ["Readers", rows.length - staffCount],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-2xl border border-line bg-gradient-to-br from-cyan-400/10 to-indigo-500/10 p-4">
            <dt className="text-xs uppercase tracking-wide text-fg-2">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums text-fg">{value}</dd>
          </div>
        ))}
      </dl>
      <form method="get" className="mt-6 flex gap-2">
        <label className="sr-only" htmlFor="people-q">Search by Gmail or name</label>
        <input id="people-q" name="q" type="search" defaultValue={q} placeholder="Search by Gmail or name" className="min-h-11 flex-1 rounded-full border border-line bg-bg px-5 text-base text-fg" />
        <button type="submit" className="min-h-11 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2">Search</button>
      </form>
      {q && rows.length === 0 ? <p className="mt-6 text-fg-2">No one found for “{q}”.</p> : null}
      <ul className="mt-6 grid w-full min-w-0 gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {rows.map((row) => (
          <li key={row.id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-card px-4 py-4 transition-all hover:-translate-y-0.5 hover:border-cyan-400/40 md:px-5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {row.avatar_url ? <img src={row.avatar_url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-cyan-400/40" /> : <span aria-hidden className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-line bg-elevated font-semibold text-fg-2">{(row.display_name ?? row.email ?? "?").slice(0, 1).toUpperCase()}</span>}
            <div className="min-w-0 flex-1 basis-48">
              <p className="break-all font-medium text-fg">{row.email ?? "(no email)"}</p>
              {row.display_name ? <p className="text-sm text-fg-2">{row.display_name}</p> : null}
              <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${row.role === "user" ? "border border-line text-fg-2" : "bg-gradient-to-r from-cyan-400 to-indigo-500 text-white"}`}>{roleLabel(row.role)}</span>
            </div>
            {row.id === user.id ? (
              <span className="text-sm text-fg-2">You ({ROLES.find((r) => r[0] === row.role)?.[1]})</span>
            ) : (
              <form action={setUserRole} className="flex w-full flex-wrap items-center gap-2">
                <input type="hidden" name="userId" value={row.id} />
                <label className="sr-only" htmlFor={`role-${row.id}`}>Role for {row.email}</label>
                <select id={`role-${row.id}`} name="role" defaultValue={row.role} className="min-h-11 min-w-0 flex-1 rounded-full border border-line bg-bg px-4 text-sm text-fg">
                  {ROLES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                <button type="submit" className="min-h-11 rounded-full border border-line px-4 text-sm font-medium text-fg hover:border-fg-2/50">Save</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
