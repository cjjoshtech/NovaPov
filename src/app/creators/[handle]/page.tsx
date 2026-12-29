import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FollowButton } from "@/components/creators/FollowButton";
import { formatDate } from "@/lib/news/format";
import { SocialLinks } from "@/components/creators/SocialLinks";
import { Pagination } from "@/components/news/Pagination";
import { PAGE_SIZE } from "@/lib/news/queries";

export const dynamic = "force-dynamic";

type Row = {
  user_id: string;
  handle: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  articles: number;
  followers: number;
  headline: string | null;
  location: string | null;
  socials: Record<string, string> | null;
};
type Story = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  cover_image_url: string | null;
  published_at: string | null;
  category: { name: string } | { name: string }[] | null;
};

type Props = { params: Promise<{ handle: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function load(handle: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_creator", { p_handle: handle });
  const row = ((data ?? []) as Row[])[0];
  return { supabase, row };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params;
  const { row } = await load(handle);
  if (!row) return { title: "Creator not found" };
  return { title: `${row.display_name ?? row.handle} (@${row.handle})`, description: row.bio ?? `Stories by ${row.display_name ?? row.handle} on NovaPov.` };
}

export default async function CreatorPage({ params, searchParams }: Props) {
  const { handle } = await params;
  const query = await searchParams;
  const pageParam = Array.isArray(query.page) ? query.page[0] : query.page;
  const page = Math.max(1, parseInt(pageParam ?? "1", 10) || 1);
  const from = (page - 1) * PAGE_SIZE;
  const { supabase, row } = await load(handle);
  if (!row) notFound();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  let following = false;
  if (user) {
    const { data: f } = await supabase.from("creator_follows").select("creator_id").eq("follower_id", user.id).eq("creator_id", row.user_id).maybeSingle();
    following = Boolean(f);
  }
  // Every published story, a page at a time (the page used to stop at the newest 24 with no way to see older ones).
  const { data: stories, count } = await supabase
    .from("articles")
    .select("id, slug, title, summary, cover_image_url, published_at, category:categories!articles_category_id_fkey(name)", { count: "exact" })
    .eq("created_by", row.user_id)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);
  const list = (stories ?? []) as unknown as Story[];
  const catName = (c: Story["category"]) => (Array.isArray(c) ? c[0]?.name : c?.name);
  const isMe = user?.id === row.user_id;

  return (
    <section className="container-np py-10 md:py-14">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-card p-6 text-center md:p-10">
        <div aria-hidden className="pointer-events-none absolute -top-20 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="relative flex flex-col items-center">
          {row.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.avatar_url} alt="" className="h-28 w-28 rounded-full object-cover ring-4 ring-cyan-400/50" />
          ) : (
            <span aria-hidden className="flex h-28 w-28 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-indigo-500 text-4xl font-bold text-white">{(row.display_name ?? "?").slice(0, 1).toUpperCase()}</span>
          )}
          <h1 className="mt-4 text-3xl font-semibold tracking-[-0.02em] text-fg">{row.display_name ?? row.handle}</h1>
          <p className="text-sm text-fg-2">@{row.handle}</p>
          {row.headline ? <p className="mt-2 font-medium text-fg">{row.headline}</p> : null}
          {row.location ? <p className="text-sm text-fg-2">{row.location}</p> : null}
          {row.bio ? <p className="mt-3 max-w-md text-fg-2">{row.bio}</p> : null}
          <div className="mt-4"><SocialLinks socials={row.socials} /></div>
          <dl className="mt-6 flex gap-10">
            <div><dd className="text-2xl font-semibold tabular-nums text-fg">{row.articles}</dd><dt className="text-sm text-fg-2">Articles</dt></div>
            <div><dd className="text-2xl font-semibold tabular-nums text-fg">{row.followers}</dd><dt className="text-sm text-fg-2">Followers</dt></div>
          </dl>
          <div className="mt-6">
            {isMe ? (
              <Link href="/creator/profile" className="inline-flex min-h-11 items-center rounded-full border border-line px-6 text-sm font-medium text-fg hover:border-cyan-400">Edit my profile</Link>
            ) : (
              <FollowButton creatorId={row.user_id} handle={row.handle} initialFollowing={following} />
            )}
          </div>
        </div>
      </div>

      <h2 className="mt-10 text-xl font-semibold text-fg">Stories</h2>
      {list.length === 0 ? (
        <p className="mt-3 text-fg-2">No published stories yet.</p>
      ) : (
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => (
            <li key={s.id}>
              <Link href={`/news/${s.slug}`} className="group block overflow-hidden rounded-3xl border border-line bg-card transition-all hover:-translate-y-0.5 hover:border-cyan-400/50">
                {s.cover_image_url ? (
                  <div className="relative aspect-video w-full">
                    <Image src={s.cover_image_url} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
                  </div>
                ) : null}
                <div className="p-4">
                  <p className="text-xs text-fg-2">
                    {catName(s.category) ? <span className="font-medium uppercase tracking-wider text-accent-bright">{catName(s.category)}</span> : null}
                    {s.published_at ? <span>{catName(s.category) ? " · " : ""}{formatDate(s.published_at)}</span> : null}
                  </p>
                  <h3 className="mt-1.5 line-clamp-3 font-semibold leading-snug text-fg group-hover:underline">{s.title}</h3>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Pagination basePath={`/creators/${row.handle}`} page={page} total={count ?? list.length} />
    </section>
  );
}
