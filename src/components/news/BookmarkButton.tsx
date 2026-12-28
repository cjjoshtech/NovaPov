"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { toggleBookmark } from "@/lib/news/bookmarks";

type Props = { articleId: string; slug: string };

/** Story pages are cached for everyone, so "saved or not" is looked up after the page loads. */
export function BookmarkButton({ articleId, slug }: Props) {
  const [state, setState] = useState<{ loaded: boolean; signedIn: boolean; saved: boolean }>({ loaded: false, signedIn: false, saved: false });
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/bookmarks", { credentials: "same-origin" })
      .then((response) => response.json())
      .then((data: { signedIn: boolean; ids: string[] }) => {
        if (!cancelled) setState({ loaded: true, signedIn: data.signedIn, saved: data.ids.includes(articleId) });
      })
      .catch(() => {
        if (!cancelled) setState({ loaded: true, signedIn: false, saved: false });
      });
    return () => {
      cancelled = true;
    };
  }, [articleId]);

  const cls = "inline-flex min-h-11 items-center rounded-full border border-line bg-elevated/60 px-5 text-[0.9375rem] font-medium text-fg transition-colors hover:border-fg-2/50 disabled:opacity-60";

  if (state.loaded && !state.signedIn) {
    return <Link href={`/login?next=${encodeURIComponent(`/news/${slug}`)}`} className={cls}>Log in to save</Link>;
  }

  return (
    <div>
      <button
        type="button"
        className={cls}
        aria-pressed={state.saved}
        disabled={!state.loaded || pending}
        onClick={() =>
          startTransition(async () => {
            setFailed(false);
            const result = await toggleBookmark(articleId);
            if (result.ok) setState((s) => ({ ...s, saved: result.saved }));
            else setFailed(true);
          })
        }
      >
        {state.saved ? "Saved ✓" : "Save for later"}
      </button>
      {failed ? <p role="alert" className="mt-2 text-sm text-red-300">Couldn&apos;t update. Please try again.</p> : null}
    </div>
  );
}
