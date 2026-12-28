import "server-only";

export type FeedItem = { title: string; url: string; snippet: string; outlet: string };

const FEEDS: Record<string, { outlet: string; url: string }[]> = {
  Technology: [
    { outlet: "BBC News", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
    { outlet: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
  ],
  Science: [
    { outlet: "BBC News", url: "https://feeds.bbci.co.uk/news/science_and_environment/rss.xml" },
    { outlet: "NASA", url: "https://www.nasa.gov/feed/" },
  ],
  Culture: [
    { outlet: "BBC News", url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml" },
    { outlet: "The Guardian", url: "https://www.theguardian.com/culture/rss" },
  ],
  Gaming: [
    { outlet: "Polygon", url: "https://www.polygon.com/rss/index.xml" },
    { outlet: "Eurogamer", url: "https://www.eurogamer.net/feed" },
  ],
  "Big Tech": [
    { outlet: "TechCrunch", url: "https://techcrunch.com/feed/" },
    { outlet: "The Verge", url: "https://www.theverge.com/rss/index.xml" },
  ],
};

const clean = (s: string) =>
  s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();
const tag = (block: string, name: string) => {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? clean(m[1]) : "";
};

/** Real, current headlines from public news feeds. Used when live web search is unavailable. */
export async function fetchTopicFeeds(topicKey: string): Promise<FeedItem[]> {
  const feeds = FEEDS[topicKey] ?? FEEDS.Technology;
  const all = await Promise.all(
    feeds.map(async (f) => {
      try {
        const res = await fetch(f.url, { signal: AbortSignal.timeout(8000), headers: { "user-agent": "NovaPovBot/1.0 (+https://www.novapov.com)" }, cache: "no-store" });
        if (!res.ok) return [] as FeedItem[];
        const xml = await res.text();
        const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/(item|entry)>/gi) ?? [];
        return blocks.slice(0, 8).map((b) => {
          const link = tag(b, "link") || (b.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? "");
          return { title: tag(b, "title"), url: link, snippet: (tag(b, "description") || tag(b, "summary")).slice(0, 300), outlet: f.outlet };
        }).filter((i) => i.title && /^https?:\/\//.test(i.url));
      } catch {
        return [] as FeedItem[];
      }
    }),
  );
  return all.flat().slice(0, 14);
}
