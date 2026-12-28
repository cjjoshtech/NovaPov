import { ImageResponse } from "next/og";

export const alt = "NovaPov — Understand the world. Faster.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg, #2b1d7a 0%, #05060f 70%)", color: "#ffffff" }}>
        <svg width="260" height="260" viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx="7" fill="#0B1020" />
          <circle cx="16" cy="16" r="11" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.4" />
          <path d="M6.6 20.6C10 12.9 18.6 9.2 25.4 11.2" stroke="#00D9FF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2.9" fill="#ffffff" />
        </svg>
        <div style={{ display: "flex", fontSize: 110, fontWeight: 700, letterSpacing: -3, marginTop: 28 }}>NovaPov</div>
        <div style={{ display: "flex", fontSize: 44, marginTop: 12, color: "#a9b4ff" }}>Understand the world. Faster.</div>
      </div>
    ),
    size,
  );
}
