import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Unsubscribed" };

export default function UnsubscribedPage() {
  return (
    <section className="container-np py-16">
      <h1 className="text-3xl font-semibold text-fg">You&apos;re unsubscribed</h1>
      <p className="mt-4 text-fg-2">You won&apos;t get newsletter emails any more.</p>
      <Link href="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-accent px-6 font-medium text-white hover:bg-accent-2">
        Back to the front page
      </Link>
    </section>
  );
}
