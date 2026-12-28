"use client";

import { useState, useSyncExternalStore } from "react";
import { SITE_NAME, SOCIAL_LINKS } from "@/lib/site";
import { FacebookIcon, LinkIcon, LinkedInIcon, ShareIcon, TelegramIcon, TikTokIcon, WhatsAppIcon, XIcon } from "@/components/ui/Icons";

export function ShareButtons({ title, path }: { title: string; path: string }) {
  const [copied, setCopied] = useState(false);
  const [tiktok, setTiktok] = useState(false);
  const [nativeFailed, setNativeFailed] = useState(false);

  // Read in the browser only (empty while the page is built on the server), so the
  // link always matches the live domain and nothing touches `window` on the server.
  const noop = () => () => {};
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const native = useSyncExternalStore(noop, () => "share" in navigator, () => false) && !nativeFailed;
  const url = () => `${origin}${path}`;
  const encoded = (s: string) => encodeURIComponent(s);

  const links = [
    { label: "X", Icon: XIcon, href: () => `https://twitter.com/intent/tweet?text=${encoded(title)}&url=${encoded(url())}` },
    { label: "Facebook", Icon: FacebookIcon, href: () => `https://www.facebook.com/sharer/sharer.php?u=${encoded(url())}` },
    { label: "WhatsApp", Icon: WhatsAppIcon, href: () => `https://wa.me/?text=${encoded(`${title} ${url()}`)}` },
    { label: "LinkedIn", Icon: LinkedInIcon, href: () => `https://www.linkedin.com/sharing/share-offsite/?url=${encoded(url())}` },
    { label: "Telegram", Icon: TelegramIcon, href: () => `https://t.me/share/url?url=${encoded(url())}&text=${encoded(title)}` },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-medium text-fg-2">Share</span>
      {links.map((l) => (
        <a
          key={l.label}
          href={l.href()}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            const w = window.open(l.href(), "share", "width=600,height=540,noopener");
            if (w) e.preventDefault();
          }}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-fg transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-[0_0_16px_-4px_rgba(0,217,255,.6)]"
        >
          <l.Icon className="h-4 w-4" />
          <span className="sr-only">{l.label}</span>
        </a>
      ))}
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(`${title} ${url()}`);
            setTiktok(true);
            setTimeout(() => setTiktok(false), 4000);
          } catch { /* ignore */ }
          window.open("https://www.tiktok.com/", "_blank", "noopener,noreferrer");
        }}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-fg transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-[0_0_16px_-4px_rgba(0,217,255,.6)]"
      >
        <span aria-hidden>{tiktok ? "✓" : <TikTokIcon className="h-4 w-4" />}</span><span className="sr-only">{tiktok ? "Link copied, paste it in TikTok" : "TikTok"}</span>
      </button>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url());
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopied(false);
          }
        }}
        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-fg transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-[0_0_16px_-4px_rgba(0,217,255,.6)]"
      >
        {copied ? <span aria-hidden>✓</span> : <LinkIcon className="h-4 w-4" />}<span className="sr-only">{copied ? "Copied" : "Copy link"}</span>
      </button>
      {native ? (
        <button
          type="button"
          onClick={() => navigator.share({ title: `${title} — ${SITE_NAME}`, text: title, url: url() }).catch(() => setNativeFailed(true))}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-fg transition-all hover:-translate-y-0.5 hover:border-cyan-400 hover:shadow-[0_0_16px_-4px_rgba(0,217,255,.6)]"
        >
          <ShareIcon className="h-4 w-4" /><span className="sr-only">More</span>
        </button>
      ) : null}
      <a
        href={SOCIAL_LINKS[0].href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-10 items-center rounded-full bg-accent px-4 text-sm font-medium text-white hover:bg-accent-2"
      >
        <XIcon className="mr-2 h-4 w-4" />Follow on X
      </a>
    </div>
  );
}
