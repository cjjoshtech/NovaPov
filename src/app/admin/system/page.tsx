import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { timeAgo } from "@/lib/news/format";

export const metadata: Metadata = { title: "System health" };
export const dynamic = "force-dynamic";

type Check = { label: string; ok: boolean; note: string };

export default async function SystemHealth() {
  await requireAdmin();
  const supabase = await createClient();
  const t0 = Date.now();
  const [pub, sched, last, subs, apps] = await Promise.all([
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("articles").select("id", { count: "exact", head: true }).eq("status", "scheduled"),
    supabase.from("articles").select("published_at").eq("status", "published").order("published_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("newsletter_subscribers").select("id", { count: "exact", head: true }).eq("status", "confirmed"),
    supabase.from("creator_applications").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const ms = Date.now() - t0;
  const lastAt = (last.data as { published_at: string | null } | null)?.published_at ?? null;
  const has = (k: string) => Boolean(process.env[k]?.trim());
  const checks: Check[] = [
    { label: "Database", ok: !pub.error, note: pub.error ? "Not responding" : `Responding in ${ms} ms` },
    { label: "Newest published story", ok: Boolean(lastAt), note: lastAt ? timeAgo(lastAt) : "No published stories" },
    { label: "Email sending (newsletter)", ok: has("EMAIL_API_URL") && has("NEWSLETTER_FROM"), note: has("EMAIL_API_URL") && has("NEWSLETTER_FROM") ? "Connected" : "Not connected yet. Newsletters cannot be sent until an email service is added." },
    { label: "Newsletter schedule key", ok: has("NEWSLETTER_CRON_SECRET"), note: has("NEWSLETTER_CRON_SECRET") ? "Set" : "Missing" },
    { label: "Phone alerts (push)", ok: has("NEXT_PUBLIC_VAPID_PUBLIC_KEY") && has("VAPID_PRIVATE_KEY"), note: has("VAPID_PRIVATE_KEY") ? "Keys set" : "Keys missing" },
    { label: "AI assistant key", ok: has("GEMINI_API_KEY"), note: has("GEMINI_API_KEY") ? "Set" : "Missing" },
    { label: "Site address", ok: has("NEXT_PUBLIC_SITE_URL"), note: process.env.NEXT_PUBLIC_SITE_URL ?? "Missing" },
  ];
  const tiles = [
    { k: "Published", v: pub.count ?? 0 },
    { k: "Scheduled", v: sched.count ?? 0 },
    { k: "Newsletter subscribers", v: subs.count ?? 0 },
    { k: "Creator applications waiting", v: apps.count ?? 0 },
  ];
  const bad = checks.filter((c) => !c.ok).length;

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">System health</h1>
      <p className="mt-3 max-w-2xl text-fg-2">{bad === 0 ? "Everything is running." : `${bad} thing${bad === 1 ? "" : "s"} need${bad === 1 ? "s" : ""} your attention.`} Secret keys are never shown here, only whether they are set.</p>
      <dl className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.k} className="np-tile rounded-2xl border border-line bg-card p-4">
            <dt className="text-xs uppercase tracking-wide text-fg-2">{t.k}</dt>
            <dd className="np-num mt-1 text-4xl font-semibold tabular-nums">{t.v}</dd>
          </div>
        ))}
      </dl>
      <ul className="mt-6 space-y-3">
        {checks.map((c) => (
          <li key={c.label} className="flex items-start gap-3 rounded-2xl border border-line bg-card p-4">
            <span aria-hidden className={`mt-1 h-3 w-3 shrink-0 rounded-full ${c.ok ? "bg-emerald-400 shadow-[0_0_10px_2px_rgba(52,211,153,.6)]" : "bg-amber-400 shadow-[0_0_10px_2px_rgba(251,191,36,.5)]"}`} />
            <div className="min-w-0">
              <p className="font-medium text-fg">{c.label}</p>
              <p className="text-sm text-fg-2">{c.note}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-fg-2">Public check for monitoring tools: <code>/api/health</code></p>
    </>
  );
}
