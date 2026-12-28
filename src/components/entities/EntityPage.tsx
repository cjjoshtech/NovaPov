import Link from "next/link";
import { ArticleCard } from "@/components/news/ArticleCard";
import { Logo } from "@/components/entities/Logo";
import { ConnectionGraph } from "@/components/entities/ConnectionGraph";
import type { Entity, Link as L } from "@/lib/entities/queries";
import type { ArticleSummary } from "@/lib/news/types";

export function EntityPage({ entity, stories, links }: { entity: Entity; stories: ArticleSummary[]; links: L[] }) {
  const ext = [["Website", entity.website_url], ["X", entity.x_url], ["LinkedIn", entity.linkedin_url]].filter((x): x is [string, string] => !!x[1]);
  return (
    <section className="container-np py-12 md:py-16">
      <p className="text-sm text-fg-2"><Link href={entity.kind === "person" ? "/people" : "/companies"} className="hover:text-fg">← {entity.kind === "person" ? "People" : "Companies"}</Link></p>
      <div className="mt-4 flex flex-wrap items-center gap-5">
        <Logo entity={entity} size={72} />
        <div>
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-fg md:text-4xl">{entity.name}</h1>
          {entity.tagline ? <p className="mt-1 text-fg-2">{entity.tagline}</p> : null}
        </div>
      </div>
      {entity.summary ? <p className="mt-6 max-w-3xl whitespace-pre-line text-lg leading-relaxed text-fg-2">{entity.summary}</p> : null}
      {ext.length ? <ul className="mt-4 flex flex-wrap gap-2">{ext.map(([l, u]) => <li key={l}><a href={u} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 items-center rounded-full border border-line px-3 text-sm text-fg-2 hover:text-fg">{l}</a></li>)}</ul> : null}
      {links.length ? <div className="mt-10"><h2 className="text-xl font-semibold text-fg">Connections</h2><div className="mt-4 max-w-3xl"><ConnectionGraph center={entity} links={links} /></div></div> : null}
      <h2 className="mt-12 text-xl font-semibold text-fg">Latest stories</h2>
      {stories.length === 0 ? <p className="mt-3 text-fg-2">No stories yet.</p> : (
        <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{stories.map((a) => <li key={a.id} className="relative"><ArticleCard article={a} /></li>)}</ul>
      )}
    </section>
  );
}
