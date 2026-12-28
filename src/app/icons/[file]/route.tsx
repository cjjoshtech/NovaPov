import { ImageResponse } from "next/og";

export const dynamic = "force-static";
const FILES = ["icon-192.png", "icon-512.png", "icon-maskable.png"];

export function generateStaticParams() {
  return FILES.map((file) => ({ file }));
}

/** App icons and the website icon. Drawn here so they always match the NovaPov logo. */
export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (!FILES.includes(file)) return new Response(null, { status: 404 });
  const size = file === "icon-192.png" ? 192 : 512;
  const maskable = file === "icon-maskable.png";
  const inner = Math.round(size * (maskable ? 0.62 : 1));
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#0B1020" }}>
        <svg width={inner} height={inner} viewBox="0 0 32 32" fill="none">
          <rect width="32" height="32" rx={maskable ? 0 : 7} fill="#0B1020" />
          <circle cx="16" cy="16" r="11" stroke="#ffffff" strokeOpacity="0.3" strokeWidth="1.4" />
          <path d="M6.6 20.6C10 12.9 18.6 9.2 25.4 11.2" stroke="#00D9FF" strokeWidth="2" strokeLinecap="round" />
          <circle cx="16" cy="16" r="2.9" fill="#ffffff" />
        </svg>
      </div>
    ),
    { width: size, height: size },
  );
}
