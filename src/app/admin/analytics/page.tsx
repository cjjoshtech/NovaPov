import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

type Summary = {
  active_now: number; active_30m: number; visitors_today: number; views_today: number; visitors_yesterday: number;
  days: { day: string; visitors: number; views: number }[];
  top_pages: { path: string; views: number; visitors: number }[];
};

type Sources = {
  sources: { source: string; visits: number; people: number }[];
  stories: { path: string; title: string; source: string; visits: number }[];
};
const SRC_LABEL: Record<string, string> = {
  x: "X (Twitter)", facebook: "Facebook", instagram: "Instagram", tiktok: "TikTok", whatsapp: "WhatsApp", youtube: "YouTube",
  telegram: "Telegram", google: "Google search", search: "Other search engines", linkedin: "LinkedIn", reddit: "Reddit",
  email: "Email / newsletter", newsletter: "Newsletter", threads: "Threads", snapchat: "Snapchat", pinterest: "Pinterest",
  other: "Other websites", direct: "Direct (typed or saved link)",
};

function Chart({ days }: { days: Summary["days"] }) {
  const W = 700;
  const H = 220;
  const pad = 16;
  const n = days.length;
  const max = Math.max(1, ...days.map((d) => d.visitors));
  const x = (i: number) => (n <= 1 ? W / 2 : pad + (i * (W - pad * 2)) / (n - 1));
  const y = (v: number) => H - pad - (v / max) * (H - pad * 2);
  const line = days.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(d.visitors).toFixed(1)}`).join(" ");
  const area = n > 0 ? `${line} L${x(n - 1).toFixed(1)},${H - pad} L${x(0).toFixed(1)},${H - pad} Z` : "";
  const fmt = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Visitors per day" className="h-auto w-full">
        <defs>
          <linearGradient id="an-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#00D9FF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#6d5efc" stopOpacity="0" />
          </linearGradient>
          <linearGradient id="an-line" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#00D9FF" />
            <stop offset="100%" stopColor="#8b7bff" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((g) => (
          <line key={g} x1={pad} x2={W - pad} y1={H - pad - g * (H - pad * 2)} y2={H - pad - g * (H - pad * 2)} stroke="currentColor" strokeOpacity="0.1" strokeDasharray="4 6" />
        ))}
        {area ? <path d={area} fill="url(#an-fill)" /> : null}
        {line ? <path d={line} fill="none" stroke="url(#an-line)" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" /> : null}
        {days.map((d, i) => (
          <circle key={d.day} cx={x(i)} cy={y(d.visitors)} r={i === n - 1 ? 5 : 3} fill={i === n - 1 ? "#fff" : "#00D9FF"} stroke="#00D9FF" strokeWidth="2">
            <title>{`${fmt(d.day)}: ${d.visitors} people, ${d.views} views`}</title>
          </circle>
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-xs text-fg-2">
        <span>{n > 0 ? fmt(days[0].day) : ""}</span>
        <span>{n > 0 ? fmt(days[n - 1].day) : ""}</span>
      </div>
    </div>
  );
}

export default async function AnalyticsPage() {
  await requireAdmin();
  const db = await createClient();
  const { data, error } = await db.rpc("analytics_summary");
  const s = data as Summary | null;
  const { data: srcData } = await db.rpc("analytics_sources");
  const src = (srcData as Sources | null) ?? { sources: [], stories: [] };
  const srcMax = Math.max(1, ...src.sources.map((x) => x.visits));
  const srcTotal = src.sources.reduce((n, x) => n + x.visits, 0);
  const total14 = (s?.days ?? []).reduce((n, d) => n + d.visitors, 0);
  const views14 = (s?.days ?? []).reduce((n, d) => n + d.views, 0);
  const topMax = Math.max(1, ...(s?.top_pages ?? []).map((p) => p.views));
  const delta = s && s.visitors_yesterday > 0 ? Math.round(((s.visitors_today - s.visitors_yesterday) / s.visitors_yesterday) * 100) : null;

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Analytics</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Live numbers for NovaPov. Days follow Lagos time. Counting is anonymous: no names, emails or IP addresses are stored, and it skips people who send Do Not Track. Older days are empty because counting started when this page went live.</p>
      {error || !s ? (
        <p role="alert" className="mt-6 rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm text-fg">Couldn’t load the numbers right now. Refresh in a moment.</p>
      ) : (
        <>
          <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_2fr]">
            <div className="relative overflow-hidden rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-cyan-400/15 via-indigo-500/10 to-transparent p-6">
              <div aria-hidden className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-cyan-400/20 blur-3xl" />
              <p className="flex items-center gap-2 text-sm font-medium text-cyan-300">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-300 opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-cyan-300" />
                </span>
                On the site right now
              </p>
              <p className="mt-3 text-6xl font-semibold tabular-nums text-fg">{s.active_now.toLocaleString()}</p>
              <p className="mt-1 text-sm text-fg-2">people in the last 5 minutes · {s.active_30m.toLocaleString()} in the last 30 minutes</p>
            </div>
            <dl className="grid grid-cols-2 gap-4">
              {[
                ["Visitors today", s.visitors_today.toLocaleString(), delta === null ? "no yesterday data" : `${delta >= 0 ? "▲" : "▼"} ${Math.abs(delta)}% vs yesterday`],
                ["Page views today", s.views_today.toLocaleString(), "pages opened"],
                ["Visitors, 14 days", total14.toLocaleString(), "visitor-days"],
                ["Page views, 14 days", views14.toLocaleString(), "pages opened"],
              ].map(([label, value, note]) => (
                <div key={label} className="rounded-2xl border border-line bg-card p-4">
                  <dt className="text-xs uppercase tracking-wide text-fg-2">{label}</dt>
                  <dd className="mt-1 text-3xl font-semibold tabular-nums text-fg">{value}</dd>
                  <p className={`mt-1 text-xs ${note.startsWith("▲") ? "text-emerald-400" : note.startsWith("▼") ? "text-rose-400" : "text-fg-2"}`}>{note}</p>
                </div>
              ))}
            </dl>
          </div>

          <section aria-labelledby="days" className="mt-6 rounded-3xl border border-line bg-card p-5 md:p-6">
            <h2 id="days" className="text-lg font-semibold text-fg">Visitors, last 14 days</h2>
            <div className="mt-4"><Chart days={s.days} /></div>
          </section>

          <section aria-labelledby="top" className="mt-6 rounded-3xl border border-line bg-card p-5 md:p-6">
            <h2 id="top" className="text-lg font-semibold text-fg">Most visited pages, last 24 hours</h2>
            {s.top_pages.length === 0 ? (
              <p className="mt-3 text-fg-2">No visits recorded yet.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {s.top_pages.map((p, i) => (
                  <li key={p.path}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="w-5 text-fg-2/60 tabular-nums">{i + 1}</span>
                        <code className="truncate text-fg">{p.path}</code>
                      </span>
                      <span className="text-fg-2">{p.views.toLocaleString()} views · {p.visitors.toLocaleString()} people</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/50" aria-hidden="true">
                      <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500" style={{ width: `${Math.max(3, (p.views / topMax) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="src" className="mt-6 rounded-3xl border border-line bg-card p-5 md:p-6">
            <h2 id="src" className="text-lg font-semibold text-fg">Where readers come from, last 14 days</h2>
            <p className="mt-1 text-sm text-fg-2">Counts each visit once, by the platform that sent the reader. Counting began when this section went live, so older days are not included. WhatsApp, TikTok and Instagram often hide where a tap came from, so add <code>?src=whatsapp</code>, <code>?src=tiktok</code> or <code>?src=instagram</code> to the end of links you post there and they are counted correctly.</p>
            {src.sources.length === 0 ? (
              <p className="mt-3 text-fg-2">No visits with a known source yet. Numbers appear as new visitors arrive.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {src.sources.map((x) => (
                  <li key={x.source}>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-fg">{SRC_LABEL[x.source] ?? x.source}</span>
                      <span className="text-fg-2">{x.visits.toLocaleString()} visits · {srcTotal > 0 ? Math.round((x.visits / srcTotal) * 100) : 0}% · {x.people.toLocaleString()} people</span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line/50" aria-hidden="true">
                      <div className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500" style={{ width: `${Math.max(3, (x.visits / srcMax) * 100)}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section aria-labelledby="storysrc" className="mt-6 rounded-3xl border border-line bg-card p-5 md:p-6">
            <h2 id="storysrc" className="text-lg font-semibold text-fg">Which story came from which platform, last 7 days</h2>
            {src.stories.length === 0 ? (
              <p className="mt-3 text-fg-2">No story visits with a known source yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[32rem] text-left text-sm">
                  <thead><tr className="text-xs uppercase tracking-wide text-fg-2"><th className="pb-2 pr-3 font-medium">Story</th><th className="pb-2 pr-3 font-medium">From</th><th className="pb-2 text-right font-medium">Visits</th></tr></thead>
                  <tbody>
                    {src.stories.map((x) => (
                      <tr key={`${x.path}-${x.source}`} className="border-t border-line">
                        <td className="py-2 pr-3 text-fg">{x.title}</td>
                        <td className="py-2 pr-3 text-fg-2">{SRC_LABEL[x.source] ?? x.source}</td>
                        <td className="py-2 text-right tabular-nums text-fg">{x.visits.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </>
  );
}
