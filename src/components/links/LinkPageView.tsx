"use client";

import Link from "next/link";
import { LinkIcon, ICON_LABELS } from "@/components/links/LinkIcon";
import type { LinkConfig } from "@/lib/links/config";

function Anchor({ href, className, style, label, children }: { href: string; className?: string; style?: React.CSSProperties; label?: string; children: React.ReactNode }) {
  if (href.startsWith("/")) return <Link href={href} className={className} style={style} aria-label={label}>{children}</Link>;
  return <a href={href} target="_blank" rel="noopener noreferrer" className={className} style={style} aria-label={label}>{children}</a>;
}

/** The public link page. The admin editor shows the same view as a live preview. */
export function LinkPageView({ config: c, preview = false }: { config: LinkConfig; preview?: boolean }) {
  const share = async () => {
    if (preview) return;
    const url = `${window.location.origin}/links`;
    try {
      if (navigator.share) await navigator.share({ title: c.title, url });
      else await navigator.clipboard.writeText(url);
    } catch { /* cancelled */ }
  };
  const socials = c.socials.filter((s) => s.on && s.url);
  return (
    <div className="min-h-full w-full" style={{ backgroundColor: c.pageBg, backgroundImage: `linear-gradient(to bottom, ${c.gradFrom} 0%, ${c.gradTo} 340px)`, backgroundRepeat: "no-repeat", color: c.textColor }}>
      <div className="mx-auto w-full max-w-md px-5 pb-12 pt-10">
        <div className="flex justify-end">
          <button type="button" onClick={share} aria-label="Share this page" className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-black/10">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="18" cy="5" r="2.5" /><circle cx="6" cy="12" r="2.5" /><circle cx="18" cy="19" r="2.5" /><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4" /></svg>
          </button>
        </div>
        <div className="mt-2 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.logoUrl} alt={c.title} width={96} height={96} className="mx-auto h-24 w-24 rounded-full bg-[#05060f] object-cover" />
          <h1 className="mt-4 text-3xl font-bold tracking-tight">{c.title}</h1>
          {c.bio ? <p className="mx-auto mt-2 max-w-xs text-base opacity-80">{c.bio}</p> : null}
        </div>
        {socials.length > 0 ? (
          <ul className="mt-6 flex flex-wrap justify-center gap-5">
            {socials.map((s) => (
              <li key={s.kind}>
                <Anchor href={s.url} label={ICON_LABELS[s.kind] ?? s.kind} className="inline-flex h-9 w-9 items-center justify-center">
                  <LinkIcon name={s.kind} size={28} />
                </Anchor>
              </li>
            ))}
          </ul>
        ) : null}
        <ul className="mt-7 grid gap-3.5">
          {c.items.filter((it) => it.on && it.label).map((it) =>
            it.type === "heading" ? (
              <li key={it.id} className="pt-3 text-center text-xs font-semibold uppercase tracking-[0.14em] opacity-60">{it.label}</li>
            ) : it.url ? (
              <li key={it.id}>
                <Anchor
                  href={it.url}
                  className="relative flex min-h-[3.75rem] items-center justify-center rounded-full px-14 py-3 text-center text-base font-semibold transition-transform active:scale-[0.98]"
                  style={{ border: `3px solid ${c.btnBorder}`, backgroundColor: c.btnFill, color: c.btnText }}
                >
                  {it.imageUrl || it.icon !== "none" ? (
                    <span className="absolute left-3 inline-flex h-10 w-10 items-center justify-center overflow-hidden rounded-full">
                      {it.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={it.imageUrl} alt="" className="h-10 w-10 object-cover" />
                      ) : (
                        <LinkIcon name={it.icon} size={24} />
                      )}
                    </span>
                  ) : null}
                  {it.label}
                </Anchor>
              </li>
            ) : null,
          )}
        </ul>
        <p className="mt-10 text-center text-xs opacity-60">Understand the world. Faster.</p>
      </div>
    </div>
  );
}
