import { ImageResponse } from "next/og";

export const dynamic = "force-static";

/** Browsers and Google ask for /favicon.ico by default, so it is served here. */
export async function GET() {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#0B1020" }}>
        <svg width="64" height="64" viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx="7" fill="#0B1020" />
          <circle cx="16" cy="16" r="11" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.4" />
          <path d="M6.6 20.6C10 12.9 18.6 9.2 25.4 11.2" stroke="#00D9FF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2.9" fill="#ffffff" />
        </svg>
      </div>
    ),
    { width: 64, height: 64 },
  );
}
