import Image from "next/image";
import Link from "next/link";
import { BookmarkButton } from "@/components/news/BookmarkButton";
import { ReadTracker } from "@/components/news/ReadTracker";
import { ReadProgress } from "@/components/news/ReadProgress";
import { ListenPlayer } from "@/components/audio/ListenPlayer";
import { getListenEnabled } from "@/lib/settings";
import { Prose, inlineImageIndexes } from "@/components/news/Prose";
import { BreakingBadge } from "@/components/news/ArticleCard";
import { ShareButtons } from "@/components/news/ShareButtons";

import { Reactions } from "@/components/news/Reactions";
import { CommentForm } from "@/components/news/CommentForm";
import { CommentThread } from "@/components/news/CommentThread";
import { SaveOffline } from "@/components/news/SaveOffline";
import { formatDate, timeAgo } from "@/lib/news/format";
import { getApprovedComments, getRelatedArticles } from "@/lib/news/queries";
import { getArticleEntities } from "@/lib/entities/queries";
import { getBylineHandle } from "@/lib/creators/byline";
import type { ArticleFull } from "@/lib/news/types";
import { SITE_NAME, SITE_URL } from "@/lib/site";

function Credit({ credit, url }: { credit?: string | null; url?: string | null }) {
  if (!credit) return null;
  return (
    <span className="block text-[0.6875rem] leading-4 text-fg-2/70">
      Photo: {url ? <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="underline underline-offset-4">{credit}</a> : credit}
    </span>
  );
}

export async function ArticleView({ article, basePath }: { article: ArticleFull; basePath: "/news" | "/articles" | "/explainers" }) {
  const slug = article.slug;
  const path = `${basePath}/${slug}`;
  const [related, entities, comments, authorHandle] = await Promise.all([
    getRelatedArticles(article.id, null),
    getArticleEntities(article.id),
    article.comments_enabled ? getApprovedComments(article.id) : Promise.resolve([]),
    article.author_name ? getBylineHandle(article.author_name) : Promise.resolve(null),
  ]);
  const abs = (u: string) => (/^https?:\/\//i.test(u) ? u : SITE_URL ? `${SITE_URL}${u}` : u);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: article.title,
    description: article.summary ?? undefined,
    datePublished: article.published_at,
    dateModified: article.updated_at,
    author: article.author_name ? { "@type": "Person", name: article.author_name, jobTitle: article.author_role ?? undefined, url: authorHandle && SITE_URL ? `${SITE_URL}/creators/${authorHandle}` : undefined } : undefined,
    image: [article.cover_image_url, ...(Array.isArray(article.images) ? (article.images as { url?: string }[]).map((i) => i?.url) : [])].filter((u): u is string => typeof u === "string" && u.length > 0).slice(0, 6).map((u) => abs(u)),
    publisher: { "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: SITE_URL ? { "@type": "ImageObject", url: `${SITE_URL}/icons/icon-192.png` } : undefined },
    mainEntityOfPage: SITE_URL ? `${SITE_URL}${path}` : undefined,
  };
  const allImages = Array.isArray(article.images) ? article.images : [];
  const used = inlineImageIndexes(article.body);
  const images = allImages.filter((_, i) => !used.has(i + 1));

  return (
    <article className="container-np py-10 md:py-14">
      <ReadProgress />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-2xl">
        
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-fg-2">
          {article.is_breaking ? <BreakingBadge /> : null}
          {article.category ? (
            <Link href={`/categories/${article.category.slug}`} className="rounded-full bg-accent px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white hover:bg-accent-2">{article.category.name}</Link>
          ) : null}
          {article.published_at ? (
            <time dateTime={article.published_at} title={formatDate(article.published_at)}>{timeAgo(article.published_at)}</time>
          ) : null}
          {article.reading_minutes ? <span>{article.reading_minutes} min read</span> : null}
        </div>
        <h1 className="mt-4 text-3xl font-semibold leading-tight tracking-[-0.02em] text-fg text-balance md:text-6xl">{article.title}</h1>
        {article.summary ? <p className="mt-5 text-lg leading-8 text-fg-2">{article.summary}</p> : null}
        {article.author_name ? (
          <div className="mt-5 flex items-center gap-3 rounded-2xl border border-line bg-card p-3 text-sm text-fg-2">
            {article.author_avatar_url ? (
              <Image src={article.author_avatar_url} alt="" width={40} height={40} className="h-10 w-10 rounded-full border border-line object-cover" />
            ) : null}
            <p>
              By{" "}
              {authorHandle ? (
                <Link href={`/creators/${authorHandle}`} className="font-medium text-fg underline-offset-4 hover:underline">{article.author_name}</Link>
              ) : (
                <span className="font-medium text-fg">{article.author_name}</span>
              )}
              {article.author_role ? ` · ${article.author_role}` : ""}
              {article.published_at ? ` · Published ${formatDate(article.published_at)}` : ""}
            </p>
          </div>
        ) : article.published_at ? (
          <p className="mt-4 text-sm text-fg-2">Published {formatDate(article.published_at)}</p>
        ) : null}
        {article.updated_at && article.published_at && article.updated_at.slice(0, 10) !== article.published_at.slice(0, 10) ? (
          <p className="mt-2 text-xs text-fg-2">Updated {formatDate(article.updated_at)}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap gap-3">
          <BookmarkButton articleId={article.id} slug={slug} />
          <ReadTracker articleId={article.id} />
        </div>
        <div className="mt-4"><ShareButtons title={article.title} path={path} /></div>
        <p className="mt-3 text-sm"><Link href={`/report?from=${encodeURIComponent(path)}`} className="text-fg-2 underline underline-offset-4 hover:text-fg">Report a problem with this story</Link></p>

        {article.audio_url ? (
          <div className="mt-8"><ListenPlayer track={{ id: article.id, title: article.title, path, src: article.audio_url }} /></div>
        ) : (await getListenEnabled()) ? <div className="mt-8"><ListenPlayer track={{ id: article.id, title: article.title, path, text: article.body }} /></div> : null}

        {article.cover_image_url ? (
          <figure className="-mx-4 mt-8 sm:mx-0">
            <div className="relative aspect-video w-full overflow-hidden border-y border-line shadow-2xl shadow-black/30 sm:rounded-3xl sm:border">
              <Image src={article.cover_image_url} alt={article.cover_image_alt ?? ""} fill sizes="(max-width: 768px) 100vw, 672px" priority className="object-cover" />
            </div>
            {article.cover_image_alt || article.cover_image_credit ? (
              <figcaption className="mt-1.5 space-y-0 px-4 text-[0.6875rem] leading-4 sm:px-0">
                {article.cover_image_alt ? <span className="block text-fg-2/80">{article.cover_image_alt}</span> : null}
                <Credit credit={article.cover_image_credit} url={article.cover_image_credit_url} />
              </figcaption>
            ) : null}
          </figure>
        ) : null}

        {article.correction_note ? (
          <aside className="mt-8 rounded-xl border border-info/30 bg-info/10 px-4 py-3 text-sm leading-6 text-fg">
            <strong className="font-semibold">Update{article.corrected_at ? ` (${formatDate(article.corrected_at)})` : ""}:</strong> {article.correction_note}
          </aside>
        ) : null}

        <div className="mt-8"><Prose text={article.body} images={allImages} /></div>
        {article.video_url ? (
          <section className="mt-8" aria-label="Video">
            <h2 className="text-lg font-semibold text-fg">Watch</h2>
            <video src={article.video_url} controls playsInline preload="metadata" className="mt-3 w-full rounded-2xl border border-line bg-black" />
          </section>
        ) : null}

        {images.length > 0 ? (
          <div className="mt-10 space-y-8">
            {images.map((img) => (
              <figure key={img.url}>
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-line">
                  <Image src={img.url} alt={img.caption} fill sizes="(max-width: 768px) 100vw, 672px" className="object-cover" />
                </div>
                <figcaption className="mt-1.5 space-y-0 px-4 text-[0.6875rem] leading-4 sm:px-0">
                  <span className="block text-fg-2/80">{img.caption}</span>
                  <Credit credit={img.credit} url={img.creditUrl} />
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}

        {entities.length > 0 ? (
          <section aria-label="In this story" className="mt-8 border-t border-line pt-6">
            {entities.length > 0 ? (
              <>
                <h2 className="text-lg font-semibold text-fg">In this story</h2>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {entities.map((e) => <li key={e.id}><Link href={e.kind === "person" ? `/people/${e.slug}` : `/companies/${e.slug}`} className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-fg-2 hover:text-fg">{e.name}</Link></li>)}
                </ul>
              </>
            ) : null}
          </section>
        ) : null}

        <Reactions articleId={article.id} path={path} />
        {basePath === "/news" ? <SaveOffline title={article.title} path={path} /> : null}

        {article.sources.length > 0 ? (
          <section aria-labelledby="sources" className="mt-12 border-t border-line pt-6">
            <h2 id="sources" className="text-lg font-semibold text-fg">Sources</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-fg-2">
              {article.sources.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer" className="text-accent-bright underline underline-offset-4">{s.title}</a></li>
              ))}
            </ul>
          </section>
        ) : null}

        {article.comments_enabled ? (
          <section aria-labelledby="comments" className="mt-12 border-t border-line pt-6">
            <h2 id="comments" className="text-lg font-semibold text-fg">Comments</h2>
            <CommentThread articleId={article.id} path={path} comments={comments} />
            <CommentForm articleId={article.id} path={path} />
          </section>
        ) : null}

        {related.length > 0 ? (
          <section aria-labelledby="related" className="mt-12 border-t border-line pt-6">
            <h2 id="related" className="text-lg font-semibold text-fg">Related stories</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-3">
              {related.map((r) => (
                <li key={r.id} className="overflow-hidden rounded-xl border border-line bg-card">
                  <Link href={`/news/${r.slug}`} className="group block">
                    {r.cover_image_url ? (
                      <div className="relative aspect-video w-full bg-bg-2">
                        <Image src={r.cover_image_url} alt={r.cover_image_alt ?? ""} fill sizes="(max-width: 640px) 100vw, 220px" className="object-cover" />
                      </div>
                    ) : null}
                    <div className="p-4">
                      <span className="font-medium leading-snug text-fg group-hover:text-accent-bright group-hover:underline underline-offset-4">{r.title}</span>
                      {r.published_at ? <p className="mt-2 text-xs text-fg-2">{timeAgo(r.published_at)}</p> : null}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </article>
  );
}
