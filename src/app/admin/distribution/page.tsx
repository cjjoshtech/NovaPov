import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireStaff } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { prepareDistribution, markPosted } from "@/lib/newsroom/actions";
import { SITE_URL, SOCIAL_LINKS } from "@/lib/site";
import { CopyButton } from "@/components/admin/CopyButton";

export const metadata: Metadata = { title: "Distribution" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function DistributionAdmin({ searchParams }: Props) {
  await requireStaff();
  const q = await searchParams;
  const db = await createClient();
  const [{ data: arts }, { data: pk }] = await Promise.all([
    db.from("articles").select("id,title").eq("lifecycle_state", "published_by_admin").order("published_at", { ascending: false }).limit(50),
    db.from("distribution_packages").select("id,channel,message,link_url,status,posted_at,article:articles(title)").order("created_at", { ascending: false }).limit(50),
  ]);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Distribution</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Manual first. NovaPov prepares the text; you copy it, post it yourself, then record that you did. Nothing is ever posted automatically. Official accounts: {SOCIAL_LINKS.map((s) => <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="mr-3 underline">{s.label}</a>)}</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <section className={`mt-8 ${cardCls}`} aria-labelledby="prep">
        <h2 id="prep" className="text-xl font-semibold text-fg">Prepare a package</h2>
        <form action={prepareDistribution} className="mt-3 grid gap-3 md:grid-cols-3">
          <label className="grid gap-1 text-sm text-fg md:col-span-2">Published story<select name="article_id" required className={inputCls}>{(arts ?? []).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</select></label>
          <label className="grid gap-1 text-sm text-fg">Channel<select name="channel" className={inputCls}>{["whatsapp","x","facebook","linkedin","instagram","tiktok","other"].map((c) => <option key={c}>{c}</option>)}</select></label>
          <div><button className={primaryBtn}>Prepare</button></div>
        </form>
      </section>
      <ul className="mt-8 grid gap-4">
        {(pk ?? []).map((p) => {
          const full = `${p.message}${p.link_url ? `\n${SITE_URL ?? ""}${p.link_url}` : ""}`;
          return (
            <li key={p.id} className={cardCls}>
              <p className="text-xs text-fg-2">{p.channel} · <strong className="text-fg">{p.status}</strong>{p.posted_at ? ` · ${new Date(p.posted_at).toLocaleString()}` : ""} · {(p.article as unknown as { title: string } | null)?.title}</p>
              <pre className="mt-2 whitespace-pre-wrap text-sm text-fg">{full}</pre>
              <div className="mt-3 flex flex-wrap gap-2">
                <CopyButton text={full} />
                {p.channel === "tiktok" ? <a href="https://www.tiktok.com/upload" target="_blank" rel="noopener noreferrer" className={btnCls}>Open TikTok</a> : null}
                {["posted_manually","needs_correction","prepared"].map((st) => <form key={st} action={markPosted}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="status" value={st} /><button className={btnCls}>{st === "posted_manually" ? "I posted it" : st === "needs_correction" ? "Flag for correction" : "Reset"}</button></form>)}
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
