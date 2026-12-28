import { ImageResponse } from "next/og";

export const dynamic = "force-static";

/** The picture at the top of every NovaPov email. */
export async function GET() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", position: "relative", background: "linear-gradient(135deg, #1b1566 0%, #3b2a9a 60%, #4a30b0 100%)" }}>
        <div style={{ position: "absolute", left: 20, top: 220, width: 360, height: 360, borderRadius: 360, border: "6px solid #3a9aa8", display: "flex" }} />
        <div style={{ position: "absolute", left: 1090, top: -120, width: 440, height: 440, borderRadius: 440, border: "6px solid #3aa0b8", display: "flex" }} />
        <div style={{ position: "absolute", left: 1150, top: -60, width: 300, height: 300, borderRadius: 300, border: "10px solid #2fd8c0", display: "flex" }} />
        <div style={{ display: "flex", fontSize: 190, fontWeight: 700, color: "#ffffff", letterSpacing: -4 }}>NovaPov</div>
      </div>
    ),
    { width: 1500, height: 500 },
  );
}
