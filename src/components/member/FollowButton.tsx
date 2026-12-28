"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { toggleFollow } from "@/lib/member/actions";

export function FollowButton({ categoryId, initial, signedIn, next }: { categoryId: string; initial: boolean; signedIn: boolean; next: string }) {
  const [following, setFollowing] = useState(initial);
  const [pending, start] = useTransition();
  const cls = "inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm font-medium text-fg hover:border-fg-2/50";
  if (!signedIn) return <Link href={`/login?next=${encodeURIComponent(next)}`} className={cls}>Sign in to follow</Link>;
  return (
    <button type="button" disabled={pending} aria-pressed={following} className={cls}
      onClick={() => start(async () => { const r = await toggleFollow(categoryId); if (r.ok) setFollowing(r.following); })}>
      {following ? "✓ Following" : "+ Follow topic"}
    </button>
  );
}
