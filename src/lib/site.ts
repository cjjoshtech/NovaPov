/**
 * Single source of truth for NovaPov site configuration.
 * Nothing in here is invented: the domain and newsletter endpoint come from
 * environment variables and are simply absent until they exist.
 */

export const SITE_NAME = "NovaPov";
export const SITE_TAGLINE = "Technology, Science, Culture & Gaming";
export const SITE_TITLE = `${SITE_NAME} — ${SITE_TAGLINE}`;
export const SITE_PROMISE = "Understand the world. Faster.";
export const SITE_DESCRIPTION =
  "NovaPov brings you news on technology, science, culture and gaming, written to help you understand what matters.";

const rawUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
export const SITE_URL: string = rawUrl || "https://www.novapov.com";

export const NEWSLETTER_ENDPOINT: string | undefined =
  process.env.NEXT_PUBLIC_NEWSLETTER_ENDPOINT?.trim() || undefined;

/** Routes. Destinations that are not built yet resolve to honest placeholder pages. */
export const ROUTES = {
  home: "/",
  news: "/news",
  categories: "/#sections",
  search: "/search",
  login: "/login",
  getStarted: "/register",
  about: "/about",
  editorialStandards: "/editorial-standards",
  privacy: "/privacy",
  terms: "/terms",
  contact: "/contact",
  account: "/account",
  saved: "/account/bookmarks",
  admin: "/admin",
} as const;

/** Social links. Adding a network is one line here. */
export const SOCIAL_LINKS = [
  { label: "X", href: "https://x.com/NovaPovNP" },
  { label: "WhatsApp", href: "https://whatsapp.com/channel/0029VbEXBWD4dTnHcLF4hw2c" },
  { label: "TikTok", href: "https://www.tiktok.com/@novapovmedia" },
  { label: "Telegram", href: "https://t.me/novapov" },
  { label: "Quora", href: "https://www.quora.com/profile/NovaPov-Understand-the-World-Faster" },
] as const;

export const PRIMARY_NAV = [
  { label: "Home", href: ROUTES.home },
  { label: "News", href: ROUTES.news },
  { label: "Big Tech", href: "/big-tech" },
  { label: "Companies", href: "/companies" },
  { label: "People", href: "/people" },
  { label: "Search", href: ROUTES.search },
  { label: "Join NovaPov", href: "/join" },
  { label: "Links", href: "/links" },
] as const;

export const CATEGORIES = ["Technology", "Science", "Culture", "Gaming"] as const;

export const AUTHOR_ROLES = [
  "Reporter",
  "Editor",
  "Senior editor",
  "Guest writer",
  "Staff",
] as const;
