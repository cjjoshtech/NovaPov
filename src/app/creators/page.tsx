import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/news/format";

export const metadata: Metadata = { title: "Creators", description: "Meet the people who write on NovaPov and follow the ones you like." };
export const dynamic = "force-dynamic";

type CreatorRow = {
  user_id: string;
  handle: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  articles: number;
  followers: number;
};
type FeedItem = { id: string; slug: string; title: string; published_at: string | null; author_name: string | null };

export default async function CreatorsPage() {
  const supabase = await createClient();
  const [{ data }, { data: auth }] = await Promise.all([supabase.rpc("list_creators"), supabase.auth.getUser()]);
  const rows = (data ?? []) as CreatorRow[];
  const user = auth.user;

  let feed: FeedItem[] = [];
  if (user) {
    const { data: f } = await supabase.from("creator_follows").select("creator_id").eq("follower_id", user.id);
    const ids = (f ?? []).map((x: { creator_id: string }) => x.creator_id);
    if (ids.length) {
      const { data: s } = await supabase
        .from("articles")
        .select("id, slug, title, published_at, author_name")
        .in("created_by", ids)
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(6);
      feed = (s ?? []) as FeedItem[];
    }
  }

  return (
    <section className="container-np py-10 md:py-14">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-card p-6 md:p-10">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-cyan-400/20 blur-3xl" />
        <h1 className="relative text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">Creators</h1>
        <p className="relative mt-3 max-w-xl text-fg-2">The people who write on NovaPov. Follow the ones you like to see their stories first.</p>
        <Link href="/creators/apply" className="relative mt-6 inline-flex min-h-11 items-center rounded-full bg-gradient-to-r from-cyan-400 to-indigo-500 px-6 text-sm font-semibold text-white shadow-[0_0_24px_-6px_rgba(0,217,255,.7)]">
          Apply to become a creator
        </Link>
      </div>

      {feed.length > 0 ? (
        <div className="mt-8 rounded-3xl border border-line bg-card p-5">
          <h2 className="text-lg font-semibold text-fg">From creators you follow</h2>
          <ul className="mt-3 divide-y divide-line">
            {feed.map((s) => (
              <li key={s.id} className="py-3">
                <Link href={`/news/${s.slug}`} className="font-medium text-fg hover:underline">{s.title}</Link>
                <p className="mt-1 text-xs text-fg-2">{s.author_name}{s.published_at ? ` · ${formatDate(s.published_at)}` : ""}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="mt-10 text-fg-2">No creators yet.</p>
      ) : (
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((c) => (
            <li key={c.user_id}>
              <Link href={`/creators/${c.handle}`} className="group block rounded-3xl border border-line bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-cyan-400/50">
                <div className="flex items-center gap-4">
                  {c.avatar_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.avatar_url} alt="" className="h-16 w-16 rounded-full object-cover ring-2 ring-cyan-400/50" />
                  ) : (
                    <span aria-hidden className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-2xl font-bold text-white">{(c.display_name ?? "?").slice(0, 1).toUpperCase()}</span>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold text-fg">{c.display_name ?? c.handle}</p>
                    <p className="truncate text-sm text-fg-2">@{c.handle}</p>
                  </div>
                </div>
                {c.bio ? <p className="mt-4 line-clamp-2 text-sm text-fg-2">{c.bio}</p> : null}
                <dl className="mt-4 flex items-end justify-between text-sm">
                  <div className="flex gap-6">
                    <div><dt className="text-fg-2">Articles</dt><dd className="text-xl font-semibold tabular-nums text-fg">{c.articles}</dd></div>
                    <div><dt className="text-fg-2">Followers</dt><dd className="text-xl font-semibold tabular-nums text-fg">{c.followers}</dd></div>
                  </div>
                  <span className="rounded-full border border-cyan-400/40 px-4 py-1.5 text-xs font-semibold text-accent-bright">Follow</span>
                </dl>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
