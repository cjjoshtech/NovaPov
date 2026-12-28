"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { addComment, toggleCommentLike } from "@/lib/comments/actions";
import { FormMessage } from "@/components/auth/FormMessage";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { timeAgo } from "@/lib/news/format";

type C = { id: string; author_name: string; body: string; created_at: string; parent_id: string | null };
type Info = Record<string, { likes: number; liked: boolean }>;

function ReplyForm({ articleId, parentId, onDone }: { articleId: string; parentId: string; onDone: () => void }) {
  const [state, action] = useActionState(addComment, undefined);
  useEffect(() => {
    if (state?.status === "success") {
      const t = window.setTimeout(onDone, 0);
      return () => window.clearTimeout(t);
    }
  }, [state, onDone]);
  return (
    <form action={action} className="mt-3 space-y-2">
      <input type="hidden" name="articleId" value={articleId} />
      <input type="hidden" name="parentId" value={parentId} />
      <label className="sr-only" htmlFor={`r-${parentId}`}>Your reply</label>
      <textarea id={`r-${parentId}`} name="body" rows={3} maxLength={2000} defaultValue={state?.status === "error" ? state.values?.body : ""} className="w-full rounded-2xl border border-line bg-bg px-4 py-3 text-base text-fg" />
      <FormMessage state={state} />
      <div className="flex gap-2">
        <SubmitButton pendingLabel="Sending…">Reply</SubmitButton>
        <button type="button" onClick={onDone} className="min-h-11 rounded-full border border-line px-5 text-sm text-fg-2">Cancel</button>
      </div>
    </form>
  );
}

export function CommentThread({ articleId, path, comments }: { articleId: string; path: string; comments: C[] }) {
  const [info, setInfo] = useState<Info>({});
  const [signedIn, setSignedIn] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [, start] = useTransition();
  const ids = comments.map((c) => c.id).join(",");

  useEffect(() => {
    if (!ids) return;
    let alive = true;
    fetch(`/api/comment-likes?ids=${ids}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { signedIn: boolean; items: { comment_id: string; likes: number; liked: boolean }[] }) => {
        if (!alive) return;
        setSignedIn(d.signedIn);
        setInfo(Object.fromEntries(d.items.map((i) => [i.comment_id, { likes: Number(i.likes), liked: i.liked }])));
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [ids]);

  const like = (id: string) =>
    start(async () => {
      const r = await toggleCommentLike(id);
      if (r) setInfo((p) => ({ ...p, [id]: r }));
    });

  const tops = comments.filter((c) => !c.parent_id);
  const repliesOf = (id: string) => comments.filter((c) => c.parent_id === id);

  const row = (c: C, isReply?: boolean) => {
    const i = info[c.id];
    const loginHref = `/login?next=${encodeURIComponent(path)}`;
    return (
      <div className={isReply ? "rounded-xl border border-line bg-bg/60 p-3" : "rounded-2xl border border-line bg-card p-4"}>
        <p className="text-sm font-medium text-fg">{c.author_name} <span className="ml-1 font-normal text-fg-2">· {timeAgo(c.created_at)}</span></p>
        <p className="mt-2 whitespace-pre-line break-words text-sm leading-6 text-fg-2">{c.body}</p>
        <div className="mt-3 flex items-center gap-2">
          {signedIn ? (
            <button type="button" onClick={() => like(c.id)} aria-pressed={i?.liked ?? false} className={`min-h-9 rounded-full border px-3 text-sm ${i?.liked ? "border-cyan-400/60 text-accent-bright" : "border-line text-fg-2"}`}>{i?.liked ? "♥" : "♡"} {i?.likes ?? 0}</button>
          ) : (
            <Link href={loginHref} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-fg-2">♡ {i?.likes ?? 0}</Link>
          )}
          {signedIn ? <button type="button" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)} className="min-h-9 rounded-full border border-line px-3 text-sm text-fg-2">Reply</button> : <Link href={loginHref} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-fg-2">Reply</Link>}
        </div>
        {replyTo === c.id ? <ReplyForm articleId={articleId} parentId={c.id} onDone={() => setReplyTo(null)} /> : null}
      </div>
    );
  };

  if (tops.length === 0) return <p className="mt-3 text-sm text-fg-2">No comments yet. Be the first.</p>;
  return (
    <ul className="mt-4 space-y-4">
      {tops.map((c) => (
        <li key={c.id}>
          {row(c)}
          {repliesOf(c.id).length > 0 ? (
            <ul className="ml-4 mt-2 space-y-2 border-l border-line pl-3">
              {repliesOf(c.id).map((r) => <li key={r.id}>{row(r, true)}</li>)}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
