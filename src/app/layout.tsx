import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Snow } from "@/components/ui/Snow";
import { PopupHost } from "@/components/layout/PopupHost";
import { AdPopup } from "@/components/news/AdPopup";
import { SitePing } from "@/components/analytics/SitePing";
import { AudioProvider } from "@/components/audio/AudioProvider";
import { StructuredData } from "@/components/StructuredData";
import { ServiceWorkerRegister } from "@/components/pwa/InstallPrompt";
import { Onboarding } from "@/components/layout/Onboarding";
import { SignupPrompt } from "@/components/layout/SignupPrompt";
import { AdminAlerts } from "@/components/admin/AdminAlerts";
import { PrefsApplier } from "@/components/layout/PrefsApplier";
import { BottomTabBar } from "@/components/layout/BottomTabBar";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import { getSizeSettings } from "@/lib/settings";
import "./globals.css";
import "@/components/layout/headline.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  fallback: ["system-ui", "Segoe UI", "Roboto", "Arial", "sans-serif"],
});

// Every page is rendered on request: data comes from Appwrite with the per-request key.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#0B0D12",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  // Only set once a real domain is provided; nothing is guessed.
  ...(SITE_URL ? { metadataBase: new URL(SITE_URL) } : {}),
  title: {
    default: SITE_TITLE,
    template: `%s — ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: SITE_NAME },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ? { verification: { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION } } : {}),
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    locale: "en",
    ...(SITE_URL ? { url: "/" } : {}),
  },
  twitter: {
    card: SITE_URL ? "summary_large_image" : "summary",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  robots: { index: true, follow: true },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const sizes = await getSizeSettings();
  return (
    <html lang="en" className={inter.variable} data-hl={sizes.headline} data-body={sizes.body} data-cap={sizes.caption} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("novapov-theme");if(t!=="light"&&t!=="dark"){t="dark"}document.documentElement.dataset.theme=t}catch(e){}`,
          }}
        />
      </head>
      <body>
        <Snow />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-accent focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-white"
        >
          Skip to main content
        </a>
        <Onboarding />
        <SignupPrompt />
        <AdminAlerts />
        <PrefsApplier />
        <AudioProvider>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <div aria-hidden className="h-24 md:hidden" />
        </AudioProvider>
        <StructuredData />
        <PopupHost />
        <BottomTabBar />
        <AdPopup />
        <SitePing />
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
