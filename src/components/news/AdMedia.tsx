"use client";

import Image from "next/image";

/** The picture or video of an ad. Video starts muted (browsers require it) with controls to unmute, and does not autoplay for people who asked for reduced motion. */
export function AdMedia({ type, url, alt, autoPlay = true, onEnded }: { type: "image" | "video"; url: string; alt: string; autoPlay?: boolean; onEnded?: () => void }) {
  // Only ever rendered after the ad is fetched in the browser, so reading the setting here is safe.
  const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (type === "video") {
    return (
      <video src={url} muted playsInline controls preload="metadata" autoPlay={autoPlay && !reduced} onEnded={onEnded} aria-label={alt} className="aspect-video w-full rounded-xl bg-black object-contain" />
    );
  }
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-bg-2">
      <Image src={url} alt={alt} fill sizes="(max-width: 640px) 100vw, 384px" className="object-cover" />
    </div>
  );
}
