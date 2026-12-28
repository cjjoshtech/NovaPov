"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("page error", error.digest ?? error.message);
    // After an update the open page can be out of date. One automatic reload loads the new version.
    let t: number | undefined;
    try {
      if (!sessionStorage.getItem("np-reloaded")) {
        sessionStorage.setItem("np-reloaded", "1");
        t = window.setTimeout(() => window.location.reload(), 400);
      }
    } catch {}
    return () => { if (t) window.clearTimeout(t); };
  }, [error]);
  return (
    <div className="container-np py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Something went wrong on our side.</h1>
      <p className="mx-auto mt-4 max-w-md text-fg-2">This is usually brief. Try again, or go back to the home page.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="min-h-11 rounded-full bg-accent px-6 text-sm font-medium text-white hover:bg-accent-2">Try again</button>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-full border border-line px-6 text-sm font-medium text-fg">Go to home</Link>
      </div>
      {error.digest ? <p className="mt-6 text-xs text-fg-2">Reference: {error.digest}</p> : null}
    </div>
  );
}
