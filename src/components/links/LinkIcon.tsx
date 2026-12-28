const P: Record<string, string> = {
  link: "M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1",
  news: "M5 4h11v16H7a2 2 0 0 1-2-2zM16 8h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h5",
  brief: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6",
  video: "M5 4l14 8-14 8z",
  mail: "M3 6h18v12H3zM3 7l9 7 9-7",
  users: "M16 8a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0",
  megaphone: "M3 11v3a1 1 0 0 0 1 1h2l5 4V6L6 10H4a1 1 0 0 0-1 1zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12",
  star: "M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.9 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v6M12 7.5v.01",
  contact: "M4 5h16v11H8l-4 4z",
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5v.01",
  facebook: "M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8.6c0-.4.2-.6.6-.6z",
  linkedin: "M5 9v11M5 4.5v.01M10 20V9m0 4a4 4 0 0 1 8 0v7",
  tiktok: "M14 4v10.5a3.5 3.5 0 1 1-3.5-3.5M14 4c.4 2.6 2.1 4.1 5 4.3",
  youtube: "M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM10 9l5 3-5 3z",
  threads: "M17.5 9.5C16.8 6.5 14.7 5 12 5c-3.3 0-5.5 2.5-5.5 7s2.2 7 5.5 7c2.6 0 4.5-1.3 4.5-3.5 0-2.2-2-3-4-3s-3 .9-3 2 1 1.8 2.3 1.8c2 0 3.2-1.4 3.2-4.3",
  telegram: "M21 4L3 11l6 2 2 6 3-4 4 3zM9 13l8-6",
  quora: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM13 14.5l3.5 4.5",
  whatsapp: "M3 21l1.6-4.7A8.5 8.5 0 1 1 8 19.5zM9 9.5c0 3 2.5 5.5 5.5 5.5l1-1.5-2-1-1 .7a4 4 0 0 1-1.7-1.7l.7-1-1-2z",
};
const X_PATH = "M18.9 1.2h3.7l-8 9.2L24 22.8h-7.4l-5.8-7.6-6.6 7.6H.5l8.6-9.8L0 1.2h7.6l5.2 6.9zM17.6 20.6h2L6.5 3.2H4.3z";

export const ICON_LABELS: Record<string, string> = {
  none: "No icon", link: "Link", news: "News", brief: "Brief", video: "Video", mail: "Email", users: "People", megaphone: "Megaphone", star: "Star", info: "Info", contact: "Chat",
  instagram: "Instagram", facebook: "Facebook", x: "X", linkedin: "LinkedIn", tiktok: "TikTok", youtube: "YouTube", threads: "Threads", whatsapp: "WhatsApp", telegram: "Telegram", quora: "Quora",
};

export function LinkIcon({ name, size = 24 }: { name: string; size?: number }) {
  if (name === "x") return <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" aria-hidden><path d={X_PATH} /></svg>;
  const d = P[name];
  if (!d) return null;
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
