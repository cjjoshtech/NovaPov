import type { Metadata } from "next";
import Link from "next/link";
import { deleteComment } from "@/lib/comments/actions";
import { requireEditor } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/news/format";

export const metadata: Metadata = { title: "Comments" };
export const dynamic = "force-dynamic";

type Row = {
  id: string;
  author_name: string;
  body: string;
  created_at: string;
  article: { title: string; slug: string; kind: string; category: { name: string } | null } | null;
};

export default async function CommentsAdmin() {
  await requireEditor();
  const supabase = await createClient();
  const { data } = await supabase
    .from("comments")
    .select("id, author_name, body, created_at, article:articles(title, slug, kind, category:categories!articles_category_id_fkey(name))")
    .order("created_at", { ascending: false })
    .limit(200);
  const rows = (data ?? []) as unknown as Row[];

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg">Comments</h1>
      <p className="mt-2 text-sm text-fg-2">
        Comments appear on the story straight away (when its &quot;Allow comments&quot; box is ticked). Insults and bad words are blocked automatically. Delete anything that breaks the rules.
      </p>
      {rows.length === 0 ? (
        <p className="mt-8 text-fg-2">No comments yet.</p>
      ) : (
        <ul className="mt-6 space-y-4">
          {rows.map((c) => (
            <li key={c.id} className="rounded-2xl border border-line bg-card p-4">
              <p className="text-sm text-fg-2">
                <span className="font-medium text-fg">{c.author_name}</span> · {formatDate(c.created_at)}
              </p>
              <p className="mt-1 text-sm text-fg-2">
                On{" "}
                {c.article ? (
                  <Link href={`/${c.article.kind === "article" ? "articles" : "news"}/${c.article.slug}`} className="text-accent-bright underline underline-offset-4">
                    {c.article.title}
                  </Link>
                ) : (
                  "a story"
                )}
                {c.article?.category ? <span className="ml-2 rounded-full border border-line px-2 py-0.5 text-xs text-fg">{c.article.category.name}</span> : null}
              </p>
              <p className="mt-3 whitespace-pre-line text-fg">{c.body}</p>
              <form action={deleteComment} className="mt-3">
                <input type="hidden" name="id" value={c.id} />
                <button className="min-h-10 rounded-full border border-red-400/40 px-4 text-sm font-medium text-red-300">Delete</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
