"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { rateStory, toggleLike } from "@/lib/reactions/actions";

type State = { signedIn: boolean; likes: number; ratings: number; average: number | null; myLiked: boolean; myStars: number };

/** Like and 1-5 star rating for a story. Only logged-in readers can vote, once per story. */
export function Reactions({ articleId, path }: { articleId: string; path: string }) {
  const [state, setState] = useState<State | null>(null);
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/reactions?article=${articleId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: State) => {
        if (alive) setState(d);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [articleId]);

  if (failed) return null;
  const loginHref = `/login?next=${encodeURIComponent(path)}`;
  const s = state;

  return (
    <section aria-label="Like and rate this story" className="mt-10 rounded-2xl border border-line bg-card p-4 md:p-5">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
        <button
          type="button"
          disabled={!s?.signedIn || pending}
          aria-pressed={s?.myLiked ?? false}
          onClick={() => start(async () => { const next = await toggleLike(articleId); if (next) setState(next); })}
          className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-5 text-sm font-medium transition-colors disabled:cursor-not-allowed ${s?.myLiked ? "border-accent bg-accent/10 text-fg" : "border-line text-fg-2"}`}
        >
          <span aria-hidden="true">{s?.myLiked ? "♥" : "♡"}</span> {s?.myLiked ? "Liked" : "Like"}
          <span className="text-fg-2">· {s?.likes ?? 0}</span>
        </button>

        <div>
          <div role="group" aria-label="Rate this story" className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                disabled={!s?.signedIn || pending}
                aria-label={`${n} star${n === 1 ? "" : "s"}`}
                aria-pressed={(s?.myStars ?? 0) === n}
                onClick={() => start(async () => { const next = await rateStory(articleId, s?.myStars === n ? 0 : n); if (next) setState(next); })}
                className={`h-11 w-9 text-2xl leading-none disabled:cursor-not-allowed ${(s?.myStars ?? 0) >= n ? "text-amber-400" : "text-fg-2/50"}`}
              >
                ★
              </button>
            ))}
          </div>
          <p className="mt-1 text-xs text-fg-2">
            {s && s.average !== null ? `${s.average.toFixed(1)} from ${s.ratings} ratings` : s && s.ratings > 0 ? `${s.ratings} ${s.ratings === 1 ? "rating" : "ratings"} so far` : "No ratings yet"}
          </p>
        </div>
      </div>
      {s && !s.signedIn ? (
        <p className="mt-3 text-sm text-fg-2">
          <Link href={loginHref} className="text-accent-bright underline underline-offset-4">Log in</Link> to like or rate this story. You need an account, and you can vote once per story.
        </p>
      ) : null}
    </section>
  );
}
