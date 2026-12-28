"use client";
import { useEffect } from "react";

export function AdTracker({ id, href, headline, body }: { id: string; href: string; headline: string; body: string | null }) {
  useEffect(() => { void fetch("/api/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, kind: "impression" }), keepalive: true }).catch(() => {}); }, [id]);
  return (
    <a href={href} target="_blank" rel="sponsored noopener noreferrer" className="mt-1 block"
       onClick={() => { void fetch("/api/ads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id, kind: "click" }), keepalive: true }).catch(() => {}); }}>
      <p className="font-semibold text-fg hover:underline">{headline}</p>{body ? <p className="mt-1 text-sm text-fg-2">{body}</p> : null}
    </a>
  );
}
