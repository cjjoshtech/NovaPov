import { ImageResponse } from "next/og";
import { getPublishedArticle } from "@/lib/news/queries";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function StoryOpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await getPublishedArticle(slug).catch(() => null);
  const title = article?.title ?? "NovaPov";
  const short = title.length > 110 ? `${title.slice(0, 107)}…` : title;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#05070D", color: "#F4F7FB" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="84" height="84" viewBox="0 0 32 32" fill="none">
            <rect width="32" height="32" rx="7" fill="#0B1020" />
            <circle cx="16" cy="16" r="11" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.4" />
            <path d="M6.6 20.6C10 12.9 18.6 9.2 25.4 11.2" stroke="#00D9FF" strokeWidth="2" strokeLinecap="round" />
            <circle cx="16" cy="16" r="2.9" fill="#ffffff" />
          </svg>
          <div style={{ display: "flex", fontSize: 44, fontWeight: 700, color: "#9FB0C8" }}>NovaPov</div>
        </div>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.15, marginTop: 24 }}>{short}</div>
        <div style={{ fontSize: 32, marginTop: 24, color: "#9FB0C8" }}>Understand the world. Faster.</div>
      </div>
    ),
    size,
  );
}
