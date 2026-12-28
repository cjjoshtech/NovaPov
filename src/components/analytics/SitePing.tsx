"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const KEY = "novapov-visitor";
const SRC_KEY = "novapov-source";

/** Works out which platform sent the reader. Only a short label is kept: never the full link, name or address. */
function detectSource(): string {
  try {
    const q = new URLSearchParams(window.location.search);
    const tag = (q.get("src") || q.get("utm_source") || q.get("ref") || "").toLowerCase();
    if (/whatsapp|^wa$/.test(tag)) return "whatsapp";
    if (/tiktok/.test(tag)) return "tiktok";
    if (/instagram|^ig$/.test(tag)) return "instagram";
    if (/facebook|^fb$/.test(tag)) return "facebook";
    if (/twitter|^x$/.test(tag)) return "x";
    if (/youtube|^yt$/.test(tag)) return "youtube";
    if (/telegram/.test(tag)) return "telegram";
    if (/linkedin/.test(tag)) return "linkedin";
    if (/reddit/.test(tag)) return "reddit";
    if (/newsletter|email|mail/.test(tag)) return "email";
    if (/threads/.test(tag)) return "threads";
    if (/snapchat/.test(tag)) return "snapchat";
    if (/pinterest/.test(tag)) return "pinterest";
    if (q.has("fbclid")) return "facebook";
    if (q.has("ttclid")) return "tiktok";
    if (q.has("twclid")) return "x";
    if (q.has("igshid") || q.has("igsh")) return "instagram";
    let host = "";
    try { host = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch { host = ""; }
    if (host && host !== window.location.hostname) {
      if (/(^|\.)(t\.co|twitter\.com|x\.com)$/.test(host)) return "x";
      if (/facebook\.com|fb\.com|fb\.me/.test(host)) return "facebook";
      if (/instagram\.com/.test(host)) return "instagram";
      if (/tiktok\.com/.test(host)) return "tiktok";
      if (/whatsapp\.com|wa\.me/.test(host)) return "whatsapp";
      if (/youtube\.com|youtu\.be/.test(host)) return "youtube";
      if (/(^|\.)t\.me$|telegram/.test(host)) return "telegram";
      if (/linkedin\.com|lnkd\.in/.test(host)) return "linkedin";
      if (/reddit\.com|redd\.it/.test(host)) return "reddit";
      if (/threads\.net|threads\.com/.test(host)) return "threads";
      if (/snapchat\.com/.test(host)) return "snapchat";
      if (/pinterest\./.test(host)) return "pinterest";
      if (/google\./.test(host)) return "google";
      if (/bing\.com|duckduckgo\.com|yahoo\.com|ecosia\.org|brave\.com|yandex\./.test(host)) return "search";
      return "other";
    }
    const ua = navigator.userAgent;
    if (/FBAN|FBAV|FB_IAB/.test(ua)) return "facebook";
    if (/Instagram/.test(ua)) return "instagram";
    if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return "tiktok";
    if (/Twitter/.test(ua)) return "x";
  } catch { /* fall through */ }
  return "direct";
}

/** The source is decided once when a visit starts (first page), then kept for the whole visit. */
function visitSource(): { s: string; first: boolean } {
  try {
    const saved = sessionStorage.getItem(SRC_KEY);
    if (saved) return { s: saved, first: false };
    const s = detectSource();
    sessionStorage.setItem(SRC_KEY, s);
    return { s, first: true };
  } catch { return { s: "direct", first: false }; }
}

function visitorId(): string | null {
  try {
    let v = localStorage.getItem(KEY);
    if (!v || !/^[A-Za-z0-9-]{16,64}$/.test(v)) { v = crypto.randomUUID(); localStorage.setItem(KEY, v); }
    return v;
  } catch { return null; }
}

/** Counts anonymous visits so the owner can see how many people are on the site. Skips admin pages and visitors who send Do Not Track. */
export function SitePing() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname.startsWith("/admin") || navigator.doNotTrack === "1") return;
    const v = visitorId();
    if (!v) return;
    const vs = visitSource();
    let entry = vs.first;
    const send = () => { if (document.visibilityState === "visible") { const e = entry; entry = false; void fetch("/api/ping", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ v, p: pathname, s: vs.s, e }), keepalive: true }).catch(() => {}); } };
    send();
    const t = window.setInterval(send, 60000);
    return () => window.clearInterval(t);
  }, [pathname]);
  return null;
}
