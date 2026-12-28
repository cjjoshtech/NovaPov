"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleFollow } from "@/lib/creators/actions";

export function FollowButton({ creatorId, handle, initialFollowing }: { creatorId: string; handle: string; initialFollowing: boolean }) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, start] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      aria-pressed={following}
      onClick={() =>
        start(async () => {
          const r = await toggleFollow(creatorId, handle);
          if (r.needsLogin) {
            router.push(`/login?next=${encodeURIComponent(`/creators/${handle}`)}`);
            return;
          }
          if (r.ok) {
            setFollowing(r.following);
            router.refresh();
          }
        })
      }
      className={`inline-flex min-h-11 min-w-32 items-center justify-center rounded-full px-6 text-sm font-semibold transition-all disabled:opacity-60 ${following ? "border border-line text-fg hover:border-rose-400" : "bg-gradient-to-r from-cyan-400 to-indigo-500 text-white shadow-[0_0_24px_-6px_rgba(0,217,255,.7)] hover:scale-[1.03]"}`}
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
