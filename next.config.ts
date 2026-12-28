import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // NovaPov runs on Appwrite. Browser code that still imports "@supabase/supabase-js"
  // gets a tiny stand-in (src/shim/browser.ts) instead of the real package.
  turbopack: { resolveAlias: { "@supabase/supabase-js": "./src/shim/browser.ts" } },
  poweredByHeader: false,
  images: {
    // Serve Supabase images straight from Supabase's CDN. Vercel's image optimizer has a monthly quota; when it runs out, every image breaks.
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "**.appwrite.io" }, { protocol: "https", hostname: "**.novapov.com" }],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Public news pages look the same for every visitor, so the shared edge may keep each copy for 30 seconds.
      { source: "/", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=30" }] },
      { source: "/news/:slug*", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=30" }] },
      { source: "/categories/:slug*", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=30" }] },
      { source: "/articles/:slug*", headers: [{ key: "Cache-Control", value: "public, max-age=0, s-maxage=30" }] },
      {
        source: "/:all*(svg|jpg|jpeg|png|webp|avif|woff2)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
  async redirects() {
    // Earlier landing-page links pointed here before accounts existed.
    return [
      // The bare domain goes to www so there is only one address.
      { source: "/get-started", destination: "/register", permanent: false },
      { source: "/signup", destination: "/register", permanent: true },
      { source: "/signup", destination: "/register", permanent: false },
      // Bare domain keeps the full path and goes to www (301).
      { source: "/:path*", has: [{ type: "host", value: "novapov.com" }], destination: "https://www.novapov.com/:path*", permanent: true },
    ];
  },
};

export default nextConfig;
