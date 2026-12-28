import { storyPath } from "@/lib/news/paths";
import Image from "next/image";
import Link from "next/link";
import { formatDate, timeAgo } from "@/lib/news/format";
import type { ArticleSummary } from "@/lib/news/types";

export function BreakingBadge() {
  return (
    <span className="inline-flex min-h-6 items-center rounded-full bg-red-600 px-2.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-white">
      Breaking
    </span>
  );
}

export function ArticleCard({ article, priority = false }: { article: ArticleSummary; priority?: boolean }) {
  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-card border border-line bg-card transition-colors hover:border-accent/40 motion-reduce:transition-none">
      {article.cover_image_url ? (
        <div className="relative aspect-video w-full overflow-hidden border-b border-line">
          <Image
            src={(article as { cover_thumb_url?: string | null }).cover_thumb_url || article.cover_image_url}
            alt={article.cover_image_alt ?? ""}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            className="object-cover"
          />
        </div>
      ) : null}
      <div className="flex flex-1 flex-col p-5 md:p-6">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-2">
          {article.is_breaking ? <BreakingBadge /> : null}
          {article.category ? <span className="font-medium uppercase tracking-[0.12em] text-accent-bright">{article.category.name}</span> : null}
          {article.published_at ? (
            <time dateTime={article.published_at} title={formatDate(article.published_at)}>
              {timeAgo(article.published_at)}
            </time>
          ) : null}
          {article.reading_minutes ? <span>{article.reading_minutes} min read</span> : null}
        </div>
        <h3 className="mt-3 text-xl font-semibold leading-snug text-fg">
          <Link href={storyPath(article.kind, article.slug)} className="after:absolute after:inset-0 relative">
            <span className="group-hover:text-accent-bright group-hover:underline underline-offset-4">{article.title}</span>
          </Link>
        </h3>
        {article.author_name ? (
          <p className="mt-2 text-xs text-fg-2">
            By {article.author_name}{article.author_role ? ` · ${article.author_role}` : ""}
          </p>
        ) : null}
        {article.summary ? <p className="mt-3 text-sm leading-6 text-fg-2 md:text-base md:leading-7">{article.summary}</p> : null}
      </div>
    </article>
  );
}
