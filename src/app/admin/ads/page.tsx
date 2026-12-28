import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { firstParam } from "@/lib/auth/redirect";
import { Notice, inputCls, btnCls, primaryBtn, cardCls } from "@/components/admin/Notice";
import { AdMediaField } from "@/components/admin/AdMediaField";
import { AdMedia } from "@/components/news/AdMedia";
import { saveAdvertiser, setEntitlement, savePlacement, saveCampaign, setAdStatus } from "@/lib/newsroom/actions";

export const metadata: Metadata = { title: "Ad Manager" };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function AdsAdmin({ searchParams }: Props) {
  await requireAdmin();
  const q = await searchParams;
  const db = await createClient();
  const [{ data: advs }, { data: ents }, { data: places }, { data: camps }, { data: ev }] = await Promise.all([
    db.from("advertisers").select("id,name,website").order("created_at", { ascending: false }),
    db.from("ad_entitlements").select("advertiser_id,tier,max_active_campaigns"),
    db.from("ad_placements").select("id,slug,name"),
    db.from("ad_campaigns").select("id,name,headline,body,image_url,media_type,media_url,show_every_minutes,max_per_visit,target_url,sponsored_label,status,starts_at,ends_at,advertiser:advertisers(name),placement:ad_placements(slug)").order("created_at", { ascending: false }),
    db.from("ad_events").select("campaign_id,kind"),
  ]);
  const tally = new Map<string, { i: number; c: number }>();
  for (const e of ev ?? []) { const t = tally.get(e.campaign_id) ?? { i: 0, c: 0 }; if (e.kind === "impression") t.i++; else t.c++; tally.set(e.campaign_id, t); }
  const tier = (id: string) => ents?.find((e) => e.advertiser_id === id);
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Ad Manager</h1>
      <p className="mt-3 max-w-2xl text-fg-2">Every ad is labelled as sponsored. New advertisers are on the free tier (one active ad). Paid tier is recorded by you only after you have confirmed payment yourself; NovaPov does not take payments. Only a signed-in human admin can switch an ad on.</p>
      <Notice notice={firstParam(q.notice)} error={firstParam(q.error)} />
      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section className={cardCls} aria-labelledby="adv"><h2 id="adv" className="text-xl font-semibold text-fg">Advertisers</h2>
          <form action={saveAdvertiser} className="mt-3 grid gap-2">
            <label className="grid gap-1 text-sm text-fg">Name<input name="name" required className={inputCls} /></label>
            <label className="grid gap-1 text-sm text-fg">Contact email<input name="contact_email" type="email" className={inputCls} /></label>
            <label className="grid gap-1 text-sm text-fg">Website<input name="website" type="url" className={inputCls} /></label>
            <div><button className={primaryBtn}>Add advertiser</button></div></form>
          <ul className="mt-4 divide-y divide-line">{(advs ?? []).map((a) => { const t = tier(a.id); return (
            <li key={a.id} className="py-3"><p className="font-medium text-fg">{a.name} <span className="text-xs text-fg-2">· {t?.tier ?? "free"} (max {t?.max_active_campaigns ?? 1} active)</span></p>
              <form action={setEntitlement} className="mt-2 flex flex-wrap items-center gap-2"><input type="hidden" name="advertiser_id" value={a.id} />
                <label className="sr-only" htmlFor={`t-${a.id}`}>Tier</label><select id={`t-${a.id}`} name="tier" defaultValue={t?.tier ?? "free"} className="rounded-xl border border-line bg-bg px-2 py-2 text-sm text-fg"><option>free</option><option>paid</option></select>
                <input name="payment_reference" placeholder="Payment reference (paid only)" className="min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 py-2 text-sm text-fg" />
                <input name="max" type="number" min={1} defaultValue={5} className="w-20 rounded-xl border border-line bg-bg px-2 py-2 text-sm text-fg" aria-label="Max active ads" />
                <button className={btnCls}>Save</button></form></li>); })}</ul></section>
        <section className={cardCls} aria-labelledby="pl"><h2 id="pl" className="text-xl font-semibold text-fg">Placements</h2>
          <form action={savePlacement} className="mt-3 flex flex-wrap items-end gap-2">
            <label className="grid gap-1 text-sm text-fg">Code<input name="slug" placeholder="home-banner" required className={inputCls} /></label>
            <label className="grid gap-1 text-sm text-fg">Name<input name="name" required className={inputCls} /></label>
            <button className={primaryBtn}>Add</button></form>
          <ul className="mt-4 text-sm text-fg-2">{(places ?? []).map((p) => <li key={p.id}>{p.name} <code>({p.slug})</code></li>)}</ul></section>
      </div>
      <section className={`mt-8 ${cardCls}`} aria-labelledby="nc"><h2 id="nc" className="text-xl font-semibold text-fg">New ad</h2>
        <form action={saveCampaign} className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="grid gap-1 text-sm text-fg">Advertiser<select name="advertiser_id" required className={inputCls}>{(advs ?? []).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <label className="grid gap-1 text-sm text-fg">Placement<select name="placement_id" required className={inputCls}>{(places ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
          <label className="grid gap-1 text-sm text-fg">Internal name<input name="name" required className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Headline<input name="headline" required className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg md:col-span-2">Text<input name="body" className={inputCls} /></label>
          <AdMediaField />
          <label className="grid gap-1 text-sm text-fg">Pop-up: show every<select name="show_every_minutes" defaultValue="5" className={inputCls}><option value="3">3 minutes</option><option value="5">5 minutes</option><option value="10">10 minutes</option><option value="15">15 minutes</option></select></label>
          <label className="grid gap-1 text-sm text-fg">Pop-up: most times per visit<input name="max_per_visit" type="number" min={1} max={20} defaultValue={5} className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Destination link<input name="target_url" type="url" required className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Label<input name="sponsored_label" defaultValue="Sponsored" className={inputCls} /></label>
          <span />
          <label className="grid gap-1 text-sm text-fg">Starts<input name="starts_at" type="datetime-local" className={inputCls} /></label>
          <label className="grid gap-1 text-sm text-fg">Ends<input name="ends_at" type="datetime-local" className={inputCls} /></label>
          <div><button className={primaryBtn}>Save draft</button></div></form></section>
      <ul className="mt-8 grid gap-4">
        {(camps ?? []).map((c) => { const t = tally.get(c.id) ?? { i: 0, c: 0 }; return (
          <li key={c.id} className={cardCls}>
            <p className="text-xs text-fg-2">{(c.advertiser as unknown as { name: string } | null)?.name} · {(c.placement as unknown as { slug: string } | null)?.slug} · <strong className="text-fg">{c.status}</strong> · {t.i} impressions · {t.c} clicks · CTR {t.i ? ((t.c / t.i) * 100).toFixed(1) : "0.0"}%</p>
            <aside aria-label="Preview" className="mt-3 max-w-sm rounded-xl border border-line bg-bg p-4">
              <span className="text-[0.6875rem] font-semibold uppercase tracking-wide text-fg-2">{c.sponsored_label}</span>
              {c.media_type !== "none" && c.media_url ? <div className="mt-2"><AdMedia type={c.media_type as "image" | "video"} url={c.media_url} alt={c.headline} autoPlay={false} /></div> : null}<p className="mt-1 font-semibold text-fg">{c.headline}</p>{c.body ? <p className="mt-1 text-sm text-fg-2">{c.body}</p> : null}</aside>
            {(c.placement as unknown as { slug: string } | null)?.slug === "popup" ? <p className="mt-2 text-xs text-fg-2">Pop-up: shows every {c.show_every_minutes} minutes, up to {c.max_per_visit} times per visit.</p> : null}
            {c.ends_at ? <p className="mt-1 text-xs text-fg-2">Runs until {new Date(c.ends_at).toLocaleString("en-GB", { timeZone: "Africa/Lagos" })} (Lagos time).</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">{["pending_review","active","paused","ended"].map((st) => <form key={st} action={setAdStatus}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="status" value={st} /><button className={btnCls}>{st === "active" ? "Activate" : st === "paused" ? "Pause" : st === "ended" ? "End" : "Send for review"}</button></form>)}</div>
          </li>); })}
      </ul>
    </>
  );
}
