"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { addComment } from "@/lib/comments/actions";
import { FormMessage } from "@/components/auth/FormMessage";
import { SubmitButton } from "@/components/auth/SubmitButton";

export function CommentForm({ articleId, path }: { articleId: string; path: string }) {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [state, action] = useActionState(addComment, undefined);

  useEffect(() => {
    let alive = true;
    fetch("/api/me", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { signedIn: boolean }) => alive && setSignedIn(!!d.signedIn))
      .catch(() => alive && setSignedIn(false));
    return () => {
      alive = false;
    };
  }, []);

  if (signedIn === null) return null;
  if (!signedIn) {
    return (
      <p className="mt-4 text-sm text-fg-2">
        <Link href={`/login?next=${encodeURIComponent(path)}`} className="text-accent-bright underline underline-offset-4">Log in</Link> to leave a comment.
      </p>
    );
  }
  return (
    <form action={action} key={state?.status === "success" ? "sent" : "form"} className="mt-4 space-y-3">
      <input type="hidden" name="articleId" value={articleId} />
      <label htmlFor="comment-body" className="block text-sm font-medium text-fg">Your comment</label>
      <textarea
        id="comment-body"
        name="body"
        rows={4}
        maxLength={2000}
        defaultValue={state?.status === "error" ? state.values?.body : ""}
        className="w-full rounded-2xl border border-line bg-bg px-5 py-3 text-base text-fg"
      />
      {state?.fieldErrors?.body?.[0] ? <p className="text-sm text-red-300">{state.fieldErrors.body[0]}</p> : null}
      <FormMessage state={state} />
      <SubmitButton pendingLabel="Sending…">Post comment</SubmitButton>
    </form>
  );
}
