/* eslint-disable @next/next/no-img-element */
import type { Entity } from "@/lib/entities/queries";

/** Photo or logo for a company or person. Falls back to the company's own website icon, then to the first letter. */
export function entityLogo(e: Pick<Entity, "image_url" | "website_url" | "kind">): string | null {
  if (e.image_url) return e.image_url;
  if (e.kind === "company" && e.website_url) return `https://www.google.com/s2/favicons?sz=128&domain_url=${encodeURIComponent(e.website_url)}`;
  return null;
}

export function Logo({ entity, size = 40 }: { entity: Pick<Entity, "image_url" | "website_url" | "kind" | "name">; size?: number }) {
  const src = entityLogo(entity);
  const style = { width: size, height: size };
  return src ? (
    <img src={src} alt="" loading="lazy" style={style} className={entity.image_url ? "shrink-0 rounded-xl border border-line object-cover" : "shrink-0 rounded-xl border border-line bg-white object-contain p-1"} />
  ) : (
    <span aria-hidden style={style} className="flex shrink-0 items-center justify-center rounded-xl border border-line bg-elevated text-sm font-semibold text-fg-2">{entity.name.slice(0, 1)}</span>
  );
}
