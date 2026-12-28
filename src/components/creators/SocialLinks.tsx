import type { ReactNode } from "react";

const S = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const ICONS: Record<string, { label: string; icon: ReactNode }> = {
  website: { label: "Website", icon: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></> },
  x: { label: "X", icon: <path d="M4 4l16 16M20 4L4 20" /> },
  instagram: { label: "Instagram", icon: <><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5v.01" /></> },
  tiktok: { label: "TikTok", icon: <path d="M14 3v11a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.5 2 4 4.5 4" /> },
  youtube: { label: "YouTube", icon: <><rect x="2.5" y="5.5" width="19" height="13" rx="4" /><path d="M10 9.5v5l4.5-2.5z" /></> },
  facebook: { label: "Facebook", icon: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" /> },
  linkedin: { label: "LinkedIn", icon: <><rect x="3.5" y="3.5" width="17" height="17" rx="3" /><path d="M8 11v6M8 8v.01M12 17v-6M12 13a3 3 0 0 1 6 0v4" /></> },
  telegram: { label: "Telegram", icon: <path d="M21 4 3 11l5 2 2 6 3-4 5 4z" /> },
  whatsapp: { label: "WhatsApp", icon: <path d="M4 20l1.3-4A8 8 0 1 1 8 18.7z" /> },
};
export const SOCIAL_FIELDS = Object.entries(ICONS).map(([key, v]) => ({ key, label: v.label }));

export function SocialLinks({ socials }: { socials: Record<string, string> | null | undefined }) {
  const items = Object.entries(socials ?? {}).filter(([k, v]) => ICONS[k] && /^https:\/\//.test(v));
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap justify-center gap-2">
      {items.map(([k, v]) => (
        <li key={k}>
          <a href={v} target="_blank" rel="noopener noreferrer nofollow ugc" aria-label={ICONS[k].label} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-bg/60 px-3.5 text-sm text-fg hover:border-cyan-400">
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden {...S}>{ICONS[k].icon}</svg>
            {ICONS[k].label}
          </a>
        </li>
      ))}
    </ul>
  );
}
