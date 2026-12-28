"use client";

import { useMemo, useRef, useState } from "react";
import type { VStory } from "@/components/admin/VideoMaker";

const btn = "inline-flex min-h-11 items-center justify-center rounded-full border border-line px-5 text-sm font-medium text-fg disabled:opacity-50";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const words = (t: string) => t.split(/\s+/).filter(Boolean).map((w) => `<span class="w">${esc(w)}</span>`).join(" ");

const LOGO = '<svg class="logo" viewBox="0 0 32 32" fill="none"><rect width="32" height="32" rx="7" fill="#0B1020"/><circle cx="16" cy="16" r="11" stroke="#fff" stroke-opacity=".3" stroke-width="1.4"/><path d="M6.6 20.6C10 12.9 18.6 9.2 25.4 11.2" stroke="#00D9FF" stroke-width="2" stroke-linecap="round"/><circle cx="16" cy="16" r="2.9" fill="#fff"/></svg>';

/** Builds a HyperFrames project (one index.html: HTML + CSS + GSAP) for a vertical 1080x1920 news video. */
export function buildComposition(s: { title: string; points: string[]; cover: string }): string {
  const pts = s.points.slice(0, 4);
  const sc: { kind: "intro" | "head" | "point" | "outro"; dur: number; html: string }[] = [];
  const bg = s.cover ? `<img class="photo" src="${esc(s.cover)}" crossorigin="anonymous" alt="">` : "";
  sc.push({ kind: "intro", dur: 2, html: `<div class="center">${LOGO}<h1 class="brand anim">NovaPov</h1><p class="tag anim">Understand the world. Faster.</p></div>` });
  sc.push({ kind: "head", dur: 8, html: `${bg}<div class="top">${LOGO}<span>NovaPov</span></div><div class="block"><div class="rule anim"></div><h2 class="hl">${words(s.title)}</h2></div>` });
  pts.forEach((p, k) => sc.push({ kind: "point", dur: 9, html: `${bg}<div class="top">${LOGO}<span>NovaPov</span></div><div class="prog">${pts.map((_, j) => `<i class="${j <= k ? "on" : ""}"></i>`).join("")}</div><div class="block"><div class="num anim">${String(k + 1).padStart(2, "0")}</div><p class="pt">${words(p)}</p></div>` }));
  sc.push({ kind: "outro", dur: 4, html: `<div class="center">${LOGO}<h1 class="brand anim">NovaPov</h1><p class="tag anim">Follow NovaPov for tomorrow's stories</p></div>` });
  let t = 0;
  const secs: string[] = [];
  const tl: string[] = [];
  sc.forEach((x, i) => {
    secs.push(`<section id="s${i}" class="clip scene ${x.kind}" data-start="${t}" data-duration="${x.dur}" data-track-index="${i % 2}"><div class="bg"></div>${x.html}</section>`);
    tl.push(`tl.fromTo("#s${i} .bg",{scale:1},{scale:1.12,duration:${x.dur},ease:"none"},${t});`);
    tl.push(`tl.fromTo("#s${i} .anim",{y:50,opacity:0},{y:0,opacity:1,duration:0.6,ease:"power3.out",stagger:0.15},${t + 0.1});`);
    tl.push(`tl.fromTo("#s${i} .logo",{scale:0.6,opacity:0},{scale:1,opacity:1,duration:0.6,ease:"back.out(1.7)"},${t + 0.05});`);
    if (x.kind === "head" || x.kind === "point") tl.push(`tl.fromTo("#s${i} .w",{opacity:0,y:34},{opacity:1,y:0,duration:0.35,ease:"power2.out",stagger:0.11},${t + 0.6});`);
    tl.push(`tl.to("#s${i}",{opacity:0,duration:0.35},${t + x.dur - 0.4});`);
    t += x.dur;
  });
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.12.5/dist/gsap.min.js"></script>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#05060f}
#root{position:relative;width:1080px;height:1920px;font-family:Inter,"Helvetica Neue",Arial,sans-serif;color:#fff}
.scene{position:absolute;inset:0;overflow:hidden}
.bg{position:absolute;inset:-60px;background:radial-gradient(900px 700px at 20% 15%,#2b1d7a 0%,transparent 65%),radial-gradient(800px 800px at 90% 90%,#0b3a5c 0%,transparent 60%),#05060f}
.photo{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.28}
.center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;text-align:center}
.logo{width:260px;height:260px;border-radius:60px}
.top .logo{width:84px;height:84px;border-radius:20px}
.top{position:absolute;left:72px;top:120px;display:flex;align-items:center;gap:22px;font-size:44px;font-weight:800}
.brand{font-size:150px;font-weight:800;letter-spacing:-.03em}
.tag{font-size:50px;color:#a9b4ff;max-width:860px;line-height:1.25}
.block{position:absolute;left:72px;right:72px;top:520px}
.rule{width:150px;height:14px;background:#00d9ff;border-radius:7px;margin-bottom:46px}
.hl{font-size:100px;line-height:1.1;font-weight:800;letter-spacing:-.02em}
.w{display:inline-block;margin-right:.28em}
.pt{font-size:70px;line-height:1.22;font-weight:700}
.num{font-size:150px;font-weight:800;color:#00d9ff;line-height:1;margin-bottom:34px}
.prog{position:absolute;left:72px;right:72px;top:70px;display:flex;gap:14px}
.prog i{flex:1;height:12px;border-radius:6px;background:rgba(255,255,255,.25)}
.prog i.on{background:#00d9ff}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${t}" data-width="1080" data-height="1920">
${secs.join("\n")}
</div>
<script>
window.__timelines = window.__timelines || {};
const tl = gsap.timeline({ paused: true });
${tl.join("\n")}
window.__timelines["main"] = tl;
tl.seek(0);
</script>
</body>
</html>
`;
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}

async function makePng(title: string, cover: string, w: number, h: number): Promise<Blob | null> {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#1b1458"); g.addColorStop(1, "#05060f");
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (cover) {
    await new Promise<void>((res) => {
      const i = new Image(); i.crossOrigin = "anonymous";
      i.onload = () => {
        const r = Math.max(w / i.width, h / i.height);
        ctx.globalAlpha = 0.35;
        ctx.drawImage(i, (w - i.width * r) / 2, (h - i.height * r) / 2, i.width * r, i.height * r);
        ctx.globalAlpha = 1; res();
      };
      i.onerror = () => res(); i.src = cover;
    });
    const shade = ctx.createLinearGradient(0, h * 0.3, 0, h);
    shade.addColorStop(0, "rgba(5,6,15,0)"); shade.addColorStop(1, "rgba(5,6,15,.92)");
    ctx.fillStyle = shade; ctx.fillRect(0, 0, w, h);
  }
  const pad = w * 0.07;
  ctx.fillStyle = "#00d9ff"; ctx.fillRect(pad, h * 0.5, w * 0.14, 12);
  ctx.fillStyle = "#fff"; ctx.textBaseline = "top";
  let size = Math.round(w * 0.085);
  let lines: string[] = [];
  for (; size > 40; size -= 4) {
    ctx.font = `800 ${size}px Inter, Arial, sans-serif`;
    lines = wrapText(ctx, title, w - pad * 2);
    if (lines.length <= 6) break;
  }
  lines.slice(0, 6).forEach((l, i) => ctx.fillText(l, pad, h * 0.5 + 50 + i * size * 1.12));
  ctx.font = `800 ${Math.round(w * 0.045)}px Inter, Arial, sans-serif`;
  ctx.fillStyle = "#fff"; ctx.fillText("NovaPov", pad, h - pad - w * 0.08);
  ctx.font = `500 ${Math.round(w * 0.032)}px Inter, Arial, sans-serif`;
  ctx.fillStyle = "#a9b4ff"; ctx.fillText("Understand the world. Faster.", pad, h - pad - w * 0.03);
  return new Promise((res) => c.toBlob((b) => res(b), "image/png"));
}

export function HyperFramesPack({ stories }: { stories: VStory[] }) {
  const [id, setId] = useState(stories[0]?.id ?? "");
  const [msg, setMsg] = useState("");
  const [play, setPlay] = useState(false);
  const a = useRef<HTMLAnchorElement>(null);
  const story = stories.find((s) => s.id === id);
  const html = useMemo(() => (story ? buildComposition(story) : ""), [story]);
  const preview = useMemo(
    () => html.replace("</body>", `<script>document.body.style.cssText="width:1080px;height:1920px;transform-origin:0 0;transform:scale(.25)";window.__timelines.main.play(0);</script></body>`),
    [html],
  );

  function save(blob: Blob, name: string) {
    const el = a.current; if (!el) return;
    const u = URL.createObjectURL(blob);
    el.href = u; el.download = name; el.click();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  }
  async function png(w: number, h: number, label: string) {
    if (!story) return;
    setMsg("Making the picture…");
    const b = await makePng(story.title, story.cover, w, h);
    if (b) { save(b, `novapov-${label}.png`); setMsg("Picture saved to your phone."); } else setMsg("Could not make the picture.");
  }
  async function copy() {
    try { await navigator.clipboard.writeText(html); setMsg("Copied. Paste it into a file called index.html in HyperFrames."); } catch { setMsg("Could not copy. Use Download instead."); }
  }

  if (!stories.length) return null;
  return (
    <section className="mt-10 rounded-3xl border border-line bg-card p-4 sm:p-6" aria-labelledby="hf-h">
      <h2 id="hf-h" className="text-xl font-semibold text-fg">HyperFrames and picture maker</h2>
      <p className="mt-2 max-w-2xl text-sm text-fg-2">
        HyperFrames (by HeyGen, open source) turns a web page with animation into a high-quality MP4. Pick a story and this builds the HyperFrames project for it with the NovaPov look: logo intro, headline, key points and outro. Preview it below, download it, then render it in HyperFrames (web or desktop app). You can also make a share picture right here.
      </p>
      <label className="mt-4 block text-sm font-medium text-fg">Story
        <select value={id} onChange={(e) => { setId(e.target.value); setPlay(false); }} className="mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-base text-fg">
          {stories.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
      </label>
      <div className="mt-4 flex flex-wrap items-start gap-4">
        <div className="h-[480px] w-[270px] shrink-0 overflow-hidden rounded-2xl border border-line bg-black">
          {play ? <iframe title="HyperFrames preview" sandbox="allow-scripts" srcDoc={preview} className="h-full w-full border-0" /> : <button type="button" onClick={() => setPlay(true)} className="flex h-full w-full items-center justify-center text-sm font-medium text-fg">Tap to preview</button>}
        </div>
        <div className="flex min-w-[12rem] flex-1 flex-col gap-2">
          <button type="button" className={btn} onClick={() => save(new Blob([html], { type: "text/html" }), "index.html")}>Download HyperFrames project</button>
          <button type="button" className={btn} onClick={copy}>Copy project code</button>
          <button type="button" className={btn} onClick={() => png(1080, 1350, "post")}>Picture 4:5 (Instagram, Facebook)</button>
          <button type="button" className={btn} onClick={() => png(1080, 1080, "square")}>Picture square</button>
          <button type="button" className={btn} onClick={() => png(1080, 1920, "story")}>Picture tall (Stories, Reels cover)</button>
          <p role="status" className="text-xs text-fg-2">{msg}</p>
        </div>
      </div>
      <p className="mt-3 text-xs text-fg-2">Honest note: the MP4 itself is rendered by HyperFrames, which needs a computer-grade browser and video encoder, so it cannot run inside the website. The built-in Video maker above still makes videos on your phone. Videos you make are not public until you approve them.</p>
      <a ref={a} className="hidden" aria-hidden="true" tabIndex={-1}>download</a>
    </section>
  );
}
