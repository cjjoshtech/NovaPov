/** Plays a library item: YouTube and TikTok links embed, direct files play in the browser. */
export function MediaEmbed({ url, kind, title }: { url: string; kind: "video" | "podcast"; title: string }) {
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/);
  if (yt) {
    return (
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-card">
        <iframe src={`https://www.youtube-nocookie.com/embed/${yt[1]}`} title={title} loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="absolute inset-0 h-full w-full" />
      </div>
    );
  }
  const tt = url.match(/tiktok\.com\/@[^/]+\/video\/(\d+)/);
  if (tt) {
    return (
      <div className="mx-auto h-[44rem] max-h-[80vh] w-full max-w-[20rem] overflow-hidden rounded-2xl border border-line bg-card">
        <iframe src={`https://www.tiktok.com/embed/v2/${tt[1]}`} title={title} loading="lazy" allow="encrypted-media; fullscreen" allowFullScreen className="h-full w-full" />
      </div>
    );
  }
  if (/\.(mp3|m4a|aac|wav|ogg)(\?|$)/i.test(url) || (kind === "podcast" && !/\.(mp4|webm|mov)(\?|$)/i.test(url) && url.includes("/storage/v1/object/public/"))) {
    return <audio controls preload="none" src={url} className="w-full" />;
  }
  if (/\.(mp4|webm|mov)(\?|$)/i.test(url)) {
    return <video controls preload="metadata" playsInline src={url} className="aspect-video w-full rounded-2xl border border-line bg-black" />;
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center rounded-full border border-line px-5 text-sm text-fg hover:border-fg-2/50">
      Open {kind === "podcast" ? "episode" : "video"}
    </a>
  );
}
