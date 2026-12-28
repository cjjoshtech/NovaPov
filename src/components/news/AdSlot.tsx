"use client";
import { useEffect, useState } from "react";
import { AdTracker } from "@/components/news/AdTracker";
import { AdMedia } from "@/components/news/AdMedia";

type Ad = { id: string; headline: string; body: string | null; target_url: string; sponsored_label: string; media_type: "none" | "image" | "video"; media_url: string | null };

/** Shows the currently-servable ad for a placement, always labelled. Loaded live so pausing an ad is immediate. Renders nothing when there is none. */
export function AdSlot({ placement }: { placement: string }) {
  const [ad, setAd] = useState<Ad | null>(null);
  useEffect(() => {
    let alive = true;
    fetch(`/api/ads?placement=${encodeURIComponent(placement)}`, { cache: "no-store" }).then((r) => r.json()).then((d) => { if (alive) setAd(d.ad); }).catch(() => {});
    return () => { alive = false; };
  }, [placement]);
  if (!ad) return null;
  return (
    <aside aria-label="Sponsored content" className="container-np my-8">
      <div className="max-w-xl rounded-2xl border border-line bg-card p-4">
        <span className="text-[0.6875rem] font-semibold uppercase tracking-wide text-fg-2">{ad.sponsored_label}</span>
        {ad.media_type !== "none" && ad.media_url ? <div className="mt-2"><AdMedia type={ad.media_type} url={ad.media_url} alt={ad.headline} autoPlay={false} /></div> : null}
        <AdTracker id={ad.id} href={ad.target_url} headline={ad.headline} body={ad.body} />
      </div>
    </aside>
  );
}
