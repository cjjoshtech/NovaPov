export type LinkItem = { id: string; type: "link" | "heading"; label: string; url: string; icon: string; imageUrl: string; on: boolean };
export type Social = { kind: string; url: string; on: boolean };
export type LinkConfig = {
  title: string; bio: string; logoUrl: string;
  gradFrom: string; gradTo: string; pageBg: string; textColor: string;
  btnBorder: string; btnFill: string; btnText: string;
  socials: Social[]; items: LinkItem[];
};

export const SOCIAL_KINDS = ["instagram", "facebook", "x", "linkedin", "tiktok", "youtube", "threads", "whatsapp", "telegram", "quora"] as const;
export const BUTTON_ICONS = ["none", "link", "news", "brief", "video", "mail", "users", "megaphone", "star", "info", "contact", ...SOCIAL_KINDS] as const;

export const DEFAULT_CONFIG: LinkConfig = {
  title: "NovaPov",
  bio: "NovaPov is a news site covering technology, science, culture and gaming. We help you find the developments that matter.",
  logoUrl: "/logo.svg",
  gradFrom: "#2b1d7a", gradTo: "#05060f", pageBg: "#05060f", textColor: "#ffffff",
  btnBorder: "#00d9ff", btnFill: "#0b0e1f", btnText: "#ffffff",
  socials: [
    { kind: "instagram", url: "", on: false },
    { kind: "facebook", url: "", on: false },
    { kind: "x", url: "https://x.com/NovaPovNP", on: true },
    { kind: "linkedin", url: "", on: false },
    { kind: "tiktok", url: "https://www.tiktok.com/@novapovmedia", on: true },
    { kind: "youtube", url: "", on: false },
    { kind: "threads", url: "", on: false },
    { kind: "whatsapp", url: "https://whatsapp.com/channel/0029VbEXBWD4dTnHcLF4hw2c", on: true },
    { kind: "telegram", url: "https://t.me/novapov", on: true },
    { kind: "quora", url: "https://www.quora.com/profile/NovaPov-Understand-the-World-Faster", on: true },
  ],
  items: [
    { id: "w1", type: "link", label: "novapov.com", url: "https://www.novapov.com", icon: "link", imageUrl: "", on: true },
    { id: "i1", type: "link", label: "Read today's top stories", url: "/news", icon: "news", imageUrl: "", on: true },
    { id: "i2", type: "link", label: "Your NovaPov Brief", url: "/brief", icon: "brief", imageUrl: "", on: true },
    { id: "h1", type: "heading", label: "Explore", url: "", icon: "none", imageUrl: "", on: true },
    { id: "i3", type: "link", label: "Technology", url: "/categories/technology", icon: "news", imageUrl: "", on: true },
    { id: "i4", type: "link", label: "Science", url: "/categories/science", icon: "news", imageUrl: "", on: true },
    { id: "i5", type: "link", label: "Culture", url: "/categories/culture", icon: "news", imageUrl: "", on: true },
    { id: "i6", type: "link", label: "Gaming", url: "/categories/gaming", icon: "news", imageUrl: "", on: true },
    { id: "i7", type: "link", label: "Videos", url: "/videos", icon: "video", imageUrl: "", on: true },
    { id: "h2", type: "heading", label: "Join", url: "", icon: "none", imageUrl: "", on: true },
    { id: "i8", type: "link", label: "Join NovaPov", url: "/join", icon: "users", imageUrl: "", on: true },
    { id: "i9", type: "link", label: "Become a creator", url: "/creators", icon: "megaphone", imageUrl: "", on: true },
    { id: "h3", type: "heading", label: "Follow us", url: "", icon: "none", imageUrl: "", on: true },
    { id: "t1", type: "link", label: "Join us on Telegram", url: "https://t.me/novapov", icon: "telegram", imageUrl: "", on: true },
    { id: "q1", type: "link", label: "NovaPov on Quora", url: "https://www.quora.com/profile/NovaPov-Understand-the-World-Faster", icon: "quora", imageUrl: "", on: true },
  ],
};

const txt = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const col = (v: unknown, d: string) => (typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v) ? v : d);
const safeUrl = (v: unknown) => {
  const s = txt(v, 500);
  return /^(https?:\/\/|\/(?!\/)|mailto:)/i.test(s) ? s : "";
};
const ICONS: readonly string[] = BUTTON_ICONS;

/** Turns anything into a safe, complete page setup (colours, links and text are all checked). */
export function cleanConfig(raw: unknown): LinkConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_CONFIG;
  const socialsIn = Array.isArray(r.socials) ? (r.socials as Record<string, unknown>[]) : [];
  const socials: Social[] = SOCIAL_KINDS.map((kind) => {
    const found = socialsIn.find((s) => s && s.kind === kind);
    const url = safeUrl(found?.url);
    return { kind, url, on: Boolean(found?.on) && url !== "" };
  });
  const itemsIn = Array.isArray(r.items) ? (r.items as Record<string, unknown>[]) : [];
  const items: LinkItem[] = itemsIn.slice(0, 60).map((it, n) => {
    const type = it?.type === "heading" ? "heading" : "link";
    const icon = typeof it?.icon === "string" && ICONS.includes(it.icon) ? it.icon : "none";
    return {
      id: txt(it?.id, 20) || `n${n}`,
      type,
      label: txt(it?.label, 80),
      url: type === "link" ? safeUrl(it?.url) : "",
      icon: type === "link" ? icon : "none",
      imageUrl: type === "link" ? safeUrl(it?.imageUrl) : "",
      on: it?.on !== false,
    };
  });
  return {
    title: txt(r.title, 60) || d.title,
    bio: txt(r.bio, 200),
    logoUrl: safeUrl(r.logoUrl) || d.logoUrl,
    gradFrom: col(r.gradFrom, d.gradFrom), gradTo: col(r.gradTo, d.gradTo), pageBg: col(r.pageBg, d.pageBg), textColor: col(r.textColor, d.textColor),
    btnBorder: col(r.btnBorder, d.btnBorder), btnFill: col(r.btnFill, d.btnFill), btnText: col(r.btnText, d.btnText),
    socials, items,
  };
}
