import Image from "next/image";
import { Fragment, type ReactNode } from "react";
import type { ArticleImage } from "@/lib/news/types";

/**
 * Renders story text written in a small, safe subset of Markdown:
 *   ## Heading, ### Subheading, - list item, > quote, blank line = new paragraph,
 *   **bold**, *italic*, ++larger text++, [[image:2]] (puts gallery image 2 here), [link text](https://example.com)
 * Everything becomes React elements (never raw HTML), so story text can't inject
 * scripts, and only http(s) links are allowed.
 */

const INLINE = /(\+\+[^+\n]+\+\+|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\(https?:\/\/[^\s)]+\))/g;

function renderInline(text: string): ReactNode[] {
  return text.split(INLINE).map((part, index) => {
    if (part.startsWith("++") && part.endsWith("++") && part.length > 4) {
      return <span key={index} className="text-[1.3em] font-semibold leading-snug text-fg">{part.slice(2, -2)}</span>;
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    const link = /^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/.exec(part);
    if (link) {
      return (
        <a key={index} href={link[2]} rel="noopener noreferrer nofollow" target="_blank">
          {link[1]}
        </a>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function Embed({ url, caption }: { url: string; caption?: string }) {
  let host = "link";
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { /* keep default */ }
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([A-Za-z0-9_-]{11})/);
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/);
  const tt = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  let inner: ReactNode;
  if (yt) {
    inner = <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-card"><iframe src={`https://www.youtube-nocookie.com/embed/${yt[1]}`} title={caption || "YouTube video"} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full" /></div>;
  } else if (vimeo) {
    inner = <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-card"><iframe src={`https://player.vimeo.com/video/${vimeo[1]}`} title={caption || "Vimeo video"} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen className="absolute inset-0 h-full w-full" /></div>;
  } else if (tt) {
    inner = <div className="mx-auto h-[44rem] max-h-[80vh] w-full max-w-[20rem] overflow-hidden rounded-2xl border border-line bg-card"><iframe src={`https://www.tiktok.com/embed/v2/${tt[1]}`} title={caption || "TikTok video"} loading="lazy" allow="encrypted-media; fullscreen" allowFullScreen className="h-full w-full" /></div>;
  } else if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) {
    inner = <video controls preload="metadata" playsInline src={url} className="aspect-video w-full rounded-2xl border border-line bg-black" />;
  } else if (/\.(mp3|m4a|aac|wav|ogg)(\?|$)/i.test(url)) {
    inner = <audio controls preload="none" src={url} className="w-full" />;
  } else {
    inner = (
      <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="flex min-h-11 items-center justify-between gap-3 rounded-2xl border border-line bg-card px-4 py-3 text-fg no-underline hover:border-fg-2/50">
        <span className="min-w-0"><span className="block truncate text-sm font-medium">{caption || host}</span><span className="block truncate text-xs text-fg-2">{host}</span></span>
        <span aria-hidden="true" className="text-fg-2">↗</span>
      </a>
    );
  }
  return (
    <figure className="not-prose my-8">
      {inner}
      {caption && (yt || vimeo || tt) ? <figcaption className="mt-1.5 text-[0.6875rem] leading-4 text-fg-2">{caption}</figcaption> : null}
      {yt || vimeo || tt ? <p className="mt-1 text-[0.6875rem] text-fg-2"><a href={url} target="_blank" rel="noopener noreferrer nofollow">Watch on {host} ↗</a></p> : null}
    </figure>
  );
}

export function inlineImageIndexes(text: string): Set<number> {
  return new Set([...text.matchAll(/\[\[image:(\d{1,2})\]\]/g)].map((m) => Number(m[1])));
}

function splitLong(t: string): string[] {
  if (t.length <= 500) return [t];
  const out: string[] = [];
  let cur = "";
  for (const w of t.split(/\s+/)) {
    cur = cur ? `${cur} ${w}` : w;
    if ((cur.length >= 300 && /[.!?]["')]?$/.test(w)) || cur.length >= 450) { out.push(cur); cur = ""; }
  }
  if (cur) out.push(cur);
  return out;
}

export function Prose({ text, images = [] }: { text: string; images?: ArticleImage[] }) {
  const tidy = text
    .replace(/\r\n/g, "\n")
    .replace(/\+\+([^+]+?)\+\+/g, (_m, a: string) => `++${a.replace(/\s*\n\s*/g, " ").trim()}++`)
    .replace(/^(\+\+[^+\n]+\+\+)[ \t]+(?=\S)/gm, "$1\n\n");
  const blocks = tidy.split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);

  return (
    <div className="prose-np">
      {blocks.map((block, index) => {
        const imgMatch = /^\[\[image:(\d{1,2})\]\]$/.exec(block);
        if (imgMatch) {
          const img = images[Number(imgMatch[1]) - 1];
          if (!img) return null;
          return (
            <figure key={index} className="not-prose my-8">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-line">
                <Image src={img.url} alt={img.caption} fill sizes="(max-width: 768px) 100vw, 672px" className="object-cover" />
              </div>
              <figcaption className="mt-1.5 space-y-0 text-[0.6875rem] leading-4 text-fg-2">
                <span className="block">{img.caption}</span>
                {img.credit ? <span className="block text-fg-2/80">Photo: {img.credit}</span> : null}
              </figcaption>
            </figure>
          );
        }
        const emb = /^\[\[embed:(https?:\/\/[^\s\]|]+)(?:\|([^\]]{1,160}))?\]\]$/.exec(block) ?? /^()(https?:\/\/\S+)$/.exec(block);
        if (emb) {
          const bare = emb[1] === "";
          return <Embed key={index} url={bare ? emb[2] : emb[1]} caption={bare ? undefined : emb[2]} />;
        }
        if (block.startsWith("### ")) return <h3 key={index}>{renderInline(block.slice(4))}</h3>;
        if (block.startsWith("## ")) return <h2 key={index}>{renderInline(block.slice(3))}</h2>;

        const lines = block.split("\n");
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={index}>
              {lines.map((line, i) => (
                <li key={i}>{renderInline(line.slice(2))}</li>
              ))}
            </ul>
          );
        }
        if (lines.every((line) => line.startsWith("> "))) {
          return <blockquote key={index}>{renderInline(lines.map((l) => l.slice(2)).join(" "))}</blockquote>;
        }
        const paras = lines.length > 1 ? lines : splitLong(lines[0]);
        return paras.map((p, i) => <p key={`${index}-${i}`}>{renderInline(p)}</p>);
      })}
    </div>
  );
}
