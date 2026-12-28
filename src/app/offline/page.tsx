import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <section className="container-np flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <div aria-hidden className="relative h-24 w-24">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-cyan-400/40 to-indigo-600/40 blur-xl" />
        <div className="absolute inset-0 flex items-center justify-center rounded-full border border-cyan-400/50 text-4xl text-cyan-300">✓</div>
      </div>
      <h1 className="mt-8 text-3xl font-semibold tracking-[-0.02em] text-fg">You&apos;re offline</h1>
      <p className="mt-3 max-w-sm leading-7 text-fg-2">
        Check your connection and try again. Stories you recently read may still be available from the cache.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/" className="inline-flex min-h-12 items-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-6 font-medium text-white">
          Back to the front page
        </Link>
        <Link href="/account/bookmarks" className="inline-flex min-h-12 items-center rounded-full border border-line px-6 font-medium text-fg hover:border-cyan-400">
          Saved stories
        </Link>
      </div>
    </section>
  );
}
