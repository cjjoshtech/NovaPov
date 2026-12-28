"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createStoryMediaUpload } from "@/lib/newsroom/actions";
import { saveMadeVideo, makeVoiceover } from "@/lib/video/actions";

export type VStory = { id: string; title: string; points: string[]; cover: string; images: string[]; more?: string[]; tag?: string };

const W = 720;
const H = 1280;
const btn = "inline-flex min-h-11 items-center justify-center rounded-full border border-line px-5 text-sm font-medium text-fg disabled:opacity-50";
const field = "mt-1 w-full rounded-xl border border-line bg-bg px-3 py-2.5 text-sm text-fg";

type Scene = { kind: "intro" | "headline" | "point" | "outro"; dur: number; text?: string; n?: number; total?: number };
type Chunk = { a: number; b: number; text: string };

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => {
    if (!src) return res(null);
    const i = new Image();
    i.crossOrigin = "anonymous";
    i.onload = () => res(i);
    let retried = false;
    i.onerror = () => {
      if (retried) return res(null);
      retried = true;
      i.src = `${src}${src.includes("?") ? "&" : "?"}vm=${Date.now()}`;
    };
    i.src = src;
  });
}

function b64ToFile(b64: string): File {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new File([bytes], "voiceover.mp3", { type: "audio/mpeg" });
}

/** Free voices that may be used commercially: Joe (CC0), Kathleen (CC0) and LJ Speech (public domain). */
const FREE_VOICES = [
  { id: "en_US-joe-medium", label: "Joe (man, American)" },
  { id: "en_US-ljspeech-medium", label: "Linda (woman, American)" },
  { id: "en_US-kathleen-low", label: "Kathleen (woman, American, faster)" },
];

/** Runs in the background so the page never freezes. Loads the voice file once, keeps it ready, then speaks every sentence. */
const WORKER_SRC = String.raw`
var HF = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main';
var ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.18.0/dist/';
var PH = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js';
var WB = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize';
importScripts(ORT + 'ort.min.js');
ort.env.wasm.wasmPaths = ORT;
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;
var sessions = {}, cfgs = {}, loading = {}, phon = null;
function modelUrl(id) { var p = id.split('-'); return HF + '/en/' + p[0] + '/' + p[1] + '/' + p[2] + '/' + id + '.onnx'; }
async function getBytes(u, say) {
  var cache = null;
  try { cache = await caches.open('novapov-voices'); } catch (e) {}
  if (cache) { var hit = await cache.match(u); if (hit) return await hit.arrayBuffer(); }
  var r = await fetch(u);
  if (!r.ok) throw new Error('The voice file could not be downloaded (' + r.status + ')');
  var total = Number(r.headers.get('content-length')) || 0, got = 0, chunks = [], rd = r.body.getReader();
  for (;;) {
    var x = await rd.read();
    if (x.done) break;
    chunks.push(x.value); got += x.value.length;
    if (total) say('Downloading the voice (first time only)… ' + Math.round(got * 100 / total) + '%');
    else say('Downloading the voice (first time only)… ' + Math.round(got / 1048576) + ' MB');
  }
  var all = new Uint8Array(got), o = 0;
  for (var i = 0; i < chunks.length; i++) { all.set(chunks[i], o); o += chunks[i].length; }
  if (cache) { try { await cache.put(u, new Response(all.buffer, { headers: { 'content-type': 'application/octet-stream' } })); } catch (e) {} }
  return all.buffer;
}
function load(id, say) {
  if (sessions[id]) return Promise.resolve();
  if (!loading[id]) loading[id] = (async function () {
    var u = modelUrl(id);
    var jr = await fetch(u + '.json');
    if (!jr.ok) throw new Error('The voice settings could not be downloaded');
    cfgs[id] = await jr.json();
    var buf = await getBytes(u, say);
    say('Starting the voice…');
    sessions[id] = await ort.InferenceSession.create(buf, { executionProviders: ['wasm'] });
  })().catch(function (e) { delete loading[id]; throw e; });
  return loading[id];
}
async function phonemize(cfg, sentences) {
  if (!phon) phon = await import(PH);
  var ids = [];
  var m = await phon.createPiperPhonemize({
    print: function (l) { try { ids.push(JSON.parse(l).phoneme_ids); } catch (e) {} },
    printErr: function () {},
    locateFile: function (l) { return l.endsWith('.wasm') ? WB + '.wasm' : l.endsWith('.data') ? WB + '.data' : l; }
  });
  m.callMain(['-l', cfg.espeak.voice, '--input', JSON.stringify(sentences.map(function (t) { return { text: t }; })), '--espeak_data', '/espeak-ng-data']);
  return ids;
}
async function speak(id, sentences, say) {
  var cfg = cfgs[id], ids = await phonemize(cfg, sentences), inf = cfg.inference, parts = [];
  var hasSid = cfg.speaker_id_map && Object.keys(cfg.speaker_id_map).length > 0;
  for (var i = 0; i < ids.length; i++) {
    say('Making the voice… ' + (i + 1) + ' of ' + ids.length);
    var p = ids[i];
    var feeds = {
      input: new ort.Tensor('int64', BigInt64Array.from(p.map(function (v) { return BigInt(v); })), [1, p.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(p.length)]), [1]),
      scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale, inf.length_scale, inf.noise_w]), [3])
    };
    if (hasSid) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([BigInt(0)]), [1]);
    var res = await sessions[id].run(feeds);
    parts.push(new Float32Array(res.output.data));
  }
  return { parts: parts, rate: cfg.audio.sample_rate };
}
onmessage = async function (e) {
  var d = e.data;
  function say(m) { postMessage({ id: d.id, type: 'say', msg: m }); }
  try {
    await load(d.voiceId, say);
    if (d.type === 'warm') { postMessage({ id: d.id, type: 'warmed' }); return; }
    var r = await speak(d.voiceId, d.sentences, say);
    postMessage({ id: d.id, type: 'done', parts: r.parts, rate: r.rate }, r.parts.map(function (a) { return a.buffer; }));
  } catch (err) {
    postMessage({ id: d.id, type: 'error', msg: String((err && err.message) || err) });
  }
};
`;

type VoiceReply = { parts: Float32Array[]; rate: number } | null;
let voiceWorker: Worker | null = null;
let jobId = 0;

function askVoice(msg: { type: "say" | "warm"; voiceId: string; sentences?: string[] }, say: (m: string) => void): Promise<VoiceReply> {
  return new Promise((resolve, reject) => {
    if (!voiceWorker) voiceWorker = new Worker(URL.createObjectURL(new Blob([WORKER_SRC], { type: "text/javascript" })));
    const w = voiceWorker;
    const id = ++jobId;
    let timer = window.setTimeout(fail, 300000);
    const cleanup = () => { window.clearTimeout(timer); w.removeEventListener("message", onMsg); w.removeEventListener("error", onErr); };
    function fail() { cleanup(); w.terminate(); if (voiceWorker === w) voiceWorker = null; reject(new Error("The voice took too long")); }
    function onErr(e: ErrorEvent) { cleanup(); w.terminate(); if (voiceWorker === w) voiceWorker = null; reject(new Error(e.message || "voice worker failed")); }
    function onMsg(e: MessageEvent) {
      const d = e.data as { id: number; type: string; msg?: string; parts?: Float32Array[]; rate?: number };
      if (d.id !== id) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(fail, 300000);
      if (d.type === "say") say(d.msg ?? "");
      else if (d.type === "warmed") { cleanup(); resolve(null); }
      else if (d.type === "done") { cleanup(); resolve({ parts: d.parts ?? [], rate: d.rate ?? 22050 }); }
      else if (d.type === "error") { cleanup(); reject(new Error(d.msg ?? "voice failed")); }
    }
    w.addEventListener("message", onMsg);
    w.addEventListener("error", onErr);
    w.postMessage({ ...msg, id });
  });
}

/** Starts downloading and preparing the voice in the background, so it is ready by the time you tap preview. */
function warmVoice(voiceId: string) {
  void askVoice({ type: "warm", voiceId }, () => {}).catch(() => {});
}

function writeWav(parts: Float32Array[], rate: number): File {
  const total = parts.reduce((t, x) => t + x.length, 0);
  const out = new DataView(new ArrayBuffer(44 + total * 2));
  const str = (o: number, t: string) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
  str(0, "RIFF"); out.setUint32(4, 36 + total * 2, true); str(8, "WAVE"); str(12, "fmt ");
  out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, rate, true); out.setUint32(28, rate * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true);
  str(36, "data"); out.setUint32(40, total * 2, true);
  let o = 44;
  for (const part of parts) for (let i = 0; i < part.length; i++) { out.setInt16(o, Math.max(-1, Math.min(1, part[i])) * 32767, true); o += 2; }
  return new File([out.buffer], "voiceover.wav", { type: "audio/wav" });
}

/** Free voice that runs on this phone (Piper, open source). The voice file downloads once (about 60 MB) and is then remembered. */
async function freeVoice(text: string, voiceId: string, say: (m: string) => void): Promise<File> {
  const sentences = (text.match(/[^.!?]+[.!?]*/g) ?? [text]).map((x) => x.trim()).filter((x) => x.length > 1);
  const r = await askVoice({ type: "say", voiceId, sentences }, say);
  if (!r || r.parts.length === 0) throw new Error("no sound");
  const gap = new Float32Array(Math.round(r.rate * 0.22));
  const all: Float32Array[] = [];
  for (const p of r.parts) all.push(p, gap);
  return writeWav(all, r.rate);
}

const FORMATS = [
  { id: "vertical", w: 720, h: 1280, label: "Vertical 9:16 — TikTok, Instagram Reels, Facebook Reels, YouTube Shorts" },
  { id: "portrait", w: 864, h: 1080, label: "Portrait 4:5 — Instagram and Facebook feed" },
  { id: "square", w: 1080, h: 1080, label: "Square 1:1 — Instagram, Facebook, X" },
  { id: "wide", w: 1920, h: 1080, label: "Wide 16:9 — YouTube video, Facebook, X, websites" },
] as const;

/** Builds the voiceover script. Longer videos get more of the story read out, so the voice fills the chosen length. */
function fitScript(s: VStory, len: number) {
  const fix = (p: string) => (/[.!?]$/.test(p.trim()) ? p.trim() : `${p.trim()}.`);
  const parts = (s.id === "recap"
    ? ["Here is your NovaPov recap of the week.", ...s.points.map((p, n) => `${n === 0 ? "First" : n === s.points.length - 1 ? "And finally" : "Next"}, ${p}`)]
    : ["Here is what you need to know.", s.title, ...s.points]).map(fix);
  const target = Math.round((len + 4) * 2.8) - 7;
  const wc = (x: string[]) => x.join(" ").split(/\s+/).filter(Boolean).length;
  for (const m of s.more ?? []) { if (wc(parts) >= target) break; parts.push(fix(m)); }
  return [...parts, "Follow NovaPov. Understand the world. Faster."].join(" ");
}

const STOP = new Set(["the", "and", "for", "with", "from", "that", "this", "after", "over", "into", "will", "your", "are", "has", "have", "its", "about", "than", "more", "new", "how", "why", "what", "when", "who", "here"]);

/** Headline, caption and hashtags for TikTok, YouTube Shorts and the rest. Built from the story, nothing is invented. */
function PostKit({ s, headline, points }: { s: VStory; headline: string; points: string[] }) {
  const kw = [...new Set((headline.match(/\b[A-Z][A-Za-z0-9]{1,}\b/g) ?? []).filter((w) => !STOP.has(w.toLowerCase())))].slice(0, 4).map((w) => `#${w}`);
  const cat = s.tag ? `#${s.tag.replace(/[^A-Za-z0-9]/g, "")}` : "";
  const tagList = [...new Set(["#NovaPov", ...kw, cat, "#News", "#Shorts", "#fyp"].filter(Boolean))].join(" ");
  let body = points.slice(0, 2).join(" ");
  if (body.length > 220) body = `${body.slice(0, 217).trimEnd()}...`;
  const [title, setTitle] = useState(headline.length > 95 ? `${headline.slice(0, 92).trimEnd()}...` : headline);
  const [caption, setCaption] = useState(`${body}\n\nFull story at novapov.com\nFollow NovaPov. Understand the world. Faster.`);
  const [tags, setTags] = useState(tagList);
  const [done, setDone] = useState("");
  async function copy(label: string, text: string) {
    try { await navigator.clipboard.writeText(text); setDone(label); } catch { setDone("Press and hold the text to copy it"); }
    setTimeout(() => setDone(""), 2500);
  }
  return (
    <section className="grid gap-3 rounded-2xl border border-line bg-card p-4">
      <h2 className="text-lg font-semibold text-fg">4. Text to post with the video</h2>
      <p className="text-xs text-fg-2">For TikTok, YouTube Shorts, Instagram Reels and Facebook. Change anything you like, then tap Copy.</p>
      <label className="text-sm font-medium text-fg">Headline <span className="font-normal text-fg-2">(YouTube Shorts title)</span>
        <input className={field} value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <button type="button" className={`${btn} justify-self-start`} onClick={() => void copy("Headline copied", title)}>Copy headline</button>
      <label className="text-sm font-medium text-fg">Caption
        <textarea rows={5} className={field} value={caption} onChange={(e) => setCaption(e.target.value)} />
      </label>
      <button type="button" className={`${btn} justify-self-start`} onClick={() => void copy("Caption copied", caption)}>Copy caption</button>
      <label className="text-sm font-medium text-fg">Hashtags
        <textarea rows={2} className={field} value={tags} onChange={(e) => setTags(e.target.value)} />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="button" className={btn} onClick={() => void copy("Hashtags copied", tags)}>Copy hashtags</button>
        <button type="button" className={`${btn} bg-gradient-to-r from-cyan-400 to-indigo-500 text-white`} onClick={() => void copy("Caption and hashtags copied", `${caption}\n\n${tags}`)}>Copy caption + hashtags</button>
      </div>
      <p role="status" className="min-h-5 text-sm text-fg-2">{done}</p>
    </section>
  );
}

const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}

function paragraph(ctx: CanvasRenderingContext2D, text: string, x: number, bottomOrTop: number, lineH: number, maxW: number, maxLines: number, anchor: "top" | "bottom") {
  const all = wrap(ctx, text, maxW);
  const lines = all.slice(0, maxLines);
  if (all.length > maxLines && lines.length) lines[lines.length - 1] = `${lines[lines.length - 1].replace(/[.,;:!?\s]+$/, "")}…`;
  const startY = anchor === "bottom" ? bottomOrTop - (lines.length - 1) * lineH : bottomOrTop;
  lines.forEach((l, i) => ctx.fillText(l, x, startY + i * lineH));
  return lines.length;
}

function drawCaption(ctx: CanvasRenderingContext2D, text: string) {
  ctx.save();
  ctx.font = "bold 40px Inter, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  const lines = wrap(ctx, text, W - 140).slice(0, 2);
  const lh = 52;
  const h = lines.length * lh + 36;
  const y = 1230 - h;
  ctx.fillStyle = "rgba(5,6,15,0.74)";
  ctx.beginPath();
  ctx.roundRect(40, y, W - 80, h, 24);
  ctx.fill();
  ctx.fillStyle = "#fff";
  lines.forEach((l, i) => ctx.fillText(l, W / 2, y + 50 + i * lh));
  ctx.restore();
}

type Assets = { logo: HTMLImageElement | null; imgs: HTMLImageElement[] };

/** Fills the whole frame with the headline picture (cropped to fit) and slowly zooms in. */
function drawCover(ctx: CanvasRenderingContext2D, img: HTMLImageElement, u: number, idx = 0, solo = false) {
  const s = Math.max(W / img.width, H / img.height) * (solo ? 1.3 : 1) * (1 + 0.1 * u);
  const w = img.width * s;
  const h = img.height * s;
  const px = solo ? Math.sin(idx * 2.1) * (w - W) * 0.4 : 0;
  const py = solo ? Math.cos(idx * 1.7) * (h - H) * 0.4 : 0;
  ctx.drawImage(img, (W - w) / 2 + px, (H - h) / 2 + py, w, h);
}

/** Shows the whole picture inside a rounded card, never cropped, and returns where the card ends. */
function drawCard(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, maxW: number, maxH: number, zoom: number): number {
  const s = Math.min(maxW / img.width, maxH / img.height);
  const w = img.width * s;
  const h = img.height * s;
  const cx = x + (maxW - w) / 2;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(cx, y, w, h, 28);
  ctx.clip();
  ctx.drawImage(img, cx - (w * (zoom - 1)) / 2, y - (h * (zoom - 1)) / 2, w * zoom, h * zoom);
  ctx.restore();
  return y + h;
}

function drawScene(ctx: CanvasRenderingContext2D, s: Scene, u: number, a: Assets, idx: number) {
  const base = ctx.globalAlpha;
  const lt = u * s.dur;
  const rv = ease(lt / 0.6);
  /** Draws something that slides up and fades in at the start of the scene. */
  const reveal = (fn: () => void) => {
    ctx.save();
    ctx.globalAlpha = base * rv;
    ctx.translate(0, (1 - rv) * 36);
    fn();
    ctx.restore();
  };
  ctx.fillStyle = "#05060f";
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  const logoAt = (cx: number, cy: number, size: number) => {
    if (!a.logo) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
    ctx.clip();
    ctx.drawImage(a.logo, cx - size / 2, cy - size / 2, size, size);
    ctx.restore();
  };
  if (s.kind === "intro" || s.kind === "outro") {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, "#2b1d7a");
    g.addColorStop(1, "#05060f");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    logoAt(W / 2, 470, 220 * (0.7 + 0.3 * rv));
    reveal(() => {
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.font = "bold 84px Inter, Arial, sans-serif";
      ctx.fillText("NovaPov", W / 2, 700);
      ctx.font = "34px Inter, Arial, sans-serif";
      ctx.fillStyle = "#a9b4ff";
      ctx.fillText(s.kind === "intro" ? "Understand the world. Faster." : "Follow NovaPov for tomorrow's stories", W / 2, 770);
      if (s.kind === "outro") {
        ctx.font = "30px Inter, Arial, sans-serif";
        ctx.fillStyle = "#00d9ff";
        ctx.fillText("novapov.com", W / 2, 850);
      }
    });
    return;
  }
  // The headline picture stays in the background of every scene; the other pictures come up on top of it, one per point.
  const others = a.imgs.length - 1;
  const img = s.kind === "headline" || others < 1 ? null : a.imgs[1 + ((((idx - 2) % others) + others) % others)];
  const g0 = ctx.createLinearGradient(0, 0, W, H);
  g0.addColorStop(0, "#2b1d7a");
  g0.addColorStop(1, "#05060f");
  ctx.fillStyle = g0;
  ctx.fillRect(0, 0, W, H);
  if (a.imgs[0]) drawCover(ctx, a.imgs[0], u, idx, a.imgs.length < 2);
  ctx.fillStyle = s.kind === "headline" ? "rgba(5,6,15,0.5)" : "rgba(5,6,15,0.68)";
  ctx.fillRect(0, 0, W, H);
  const isHead = s.kind === "headline";
  const cardTop = isHead ? 150 : 130;
  const cardBottom = isHead ? 720 : 640;
  let imgBottom = cardTop;
  if (img) imgBottom = drawCard(ctx, img, 48, cardTop, W - 96, cardBottom - cardTop, 1 + 0.08 * u);
  logoAt(76, 70, 64);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 32px Inter, Arial, sans-serif";
  ctx.fillText("NovaPov", 122, 82);
  if (isHead) {
    const y0 = (a.imgs[0] ? 480 : 330) + 70;
    reveal(() => {
      ctx.fillStyle = "#00d9ff";
      ctx.fillRect(48, y0 - 40, 90, 8);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 46px Inter, Arial, sans-serif";
      paragraph(ctx, s.text ?? "", 48, y0 + 30, 58, W - 96, 5, "top");
    });
    return;
  }
  const total = s.total ?? 1;
  const n = s.n ?? 0;
  for (let i = 0; i < total; i++) {
    ctx.fillStyle = i <= n ? "#00d9ff" : "rgba(255,255,255,0.25)";
    ctx.fillRect(48 + i * ((W - 96) / total), 20, (W - 96) / total - 8, 6);
  }
  const y1 = (img ? imgBottom : 300) + 70;
  reveal(() => {
    ctx.fillStyle = "#00d9ff";
    ctx.font = "bold 40px Inter, Arial, sans-serif";
    ctx.fillText(String(n + 1).padStart(2, "0"), 48, y1);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 42px Inter, Arial, sans-serif";
    paragraph(ctx, s.text ?? "", 48, y1 + 70, 56, W - 96, 5, "top");
  });
}

export function VideoMaker({ stories }: { stories: VStory[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [sel, setSel] = useState<VStory | null>(null);
  const [headline, setHeadline] = useState("");
  const [pointsText, setPointsText] = useState("");
  const [audio, setAudio] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [pct, setPct] = useState(0);
  const [left, setLeft] = useState(0);
  const [msg, setMsg] = useState("");
  const [result, setResult] = useState<{ url: string; blob: Blob; type: string } | null>(null);
  const [saved, setSaved] = useState(false);
  const [script, setScript] = useState("");
  const [vbusy, setVbusy] = useState(false);
  const [audioUrl, setAudioUrl] = useState("");
  const [autoVoice, setAutoVoice] = useState(true);
  const [subs, setSubs] = useState(true);
  const [len, setLen] = useState(60);
  const [fmt, setFmt] = useState<(typeof FORMATS)[number]["id"]>("vertical");
  const fd = FORMATS.find((f) => f.id === fmt) ?? FORMATS[0];
  const [vsrc, setVsrc] = useState<"free" | "eleven">("eleven");
  const [fvoice, setFvoice] = useState(FREE_VOICES[0].id);

  async function genVoice(text: string): Promise<{ ok: true; file: File } | { ok: false; error: string }> {
    if (vsrc === "eleven") {
      const r = await makeVoiceover(text);
      return r.ok ? { ok: true, file: b64ToFile(r.base64) } : { ok: false, error: r.error };
    }
    try {
      return { ok: true, file: await freeVoice(text, fvoice, setMsg) };
    } catch {
      return { ok: false, error: "The free voice could not start. Check your internet and try again, or switch to the ElevenLabs voice." };
    }
  }
  const [extra, setExtra] = useState<string[]>([]);

  const pick = (s: VStory) => {
    setSel(s);
    setHeadline(s.title);
    setPointsText(s.points.join("\n"));
    setScript(fitScript(s, len));
    setAudio(null);
    setAudioUrl("");
    setExtra([]);
    setResult(null);
    setSaved(false);
    setMsg("");
  };

  async function makeVo() {
    setVbusy(true);
    setMsg("Making the voiceover…");
    const r = await genVoice(script);
    setVbusy(false);
    if (!r.ok) { setMsg(r.error); return; }
    const f = r.file;
    setAudio(f);
    setAudioUrl(URL.createObjectURL(f));
    setMsg("Voiceover ready. Listen to it, then make the video.");
  }

  async function make() {
    const canvas = canvasRef.current;
    if (!canvas || !sel) return;
    const ctx = canvas.getContext("2d");
    if (!ctx || typeof MediaRecorder === "undefined") { setMsg("This browser can't make videos. Try Chrome."); return; }
    setBusy(true); setResult(null); setSaved(false); setPct(0);

    // The voice is made automatically when you make the video (if you have not added one yourself).
    let scr = script;
    if (!audio && autoVoice && sel.more?.length && (scr.split(/\s+/).filter(Boolean).length < (len + 4) * 2.8 * 0.85 || scr.split(/\s+/).filter(Boolean).length > (len + 4) * 2.8 * 1.15)) { scr = fitScript(sel, len); setScript(scr); }
    let voiceFile: File | null = audio;
    let note = "";
    if (!voiceFile && autoVoice && scr.trim()) {
      setMsg("Making the voice…");
      const r = await genVoice(scr);
      if (r.ok) {
        voiceFile = r.file;
        setAudio(voiceFile);
        setAudioUrl(URL.createObjectURL(voiceFile));
      } else note = ` No voice was added: ${r.error}`;
    }

    setMsg("Preparing pictures…");
    const loaded = await Promise.all([sel.cover, ...sel.images, ...extra].filter(Boolean).map(loadImg));
    const imgs = loaded.filter((x): x is HTMLImageElement => x !== null);
    if (!imgs.length) note += " No pictures could be loaded for this story, so the video has only text.";
    const logo = await loadImg("/logo.svg");
    const points = pointsText.split("\n").map((p) => p.trim()).filter(Boolean).slice(0, 5);

    let audioEl: HTMLAudioElement | null = null;
    let audioLen = 0;
    if (voiceFile) {
      audioEl = new Audio(URL.createObjectURL(voiceFile));
      audioLen = await new Promise<number>((res) => {
        audioEl!.onloadedmetadata = () => res(Number.isFinite(audioEl!.duration) ? audioEl!.duration : 0);
        audioEl!.onerror = () => res(0);
      });
    }
    // The voice is sped up or slowed down a little so it lands on the chosen length plus the closing line.
    let vrate = 1;
    if (voiceFile && voiceFile.name.startsWith("voiceover.") && audioLen > 0) { vrate = Math.min(1.08, Math.max(0.92, audioLen / (len + 4))); audioLen = audioLen / vrate; }
    const base: Scene[] = [
      { kind: "intro", dur: 2 },
      { kind: "headline", dur: 9, text: headline },
      ...points.map((p, n): Scene => ({ kind: "point", dur: 9, text: p, n, total: points.length })),
      { kind: "outro", dur: 3 },
    ];
    const midSum = base.reduce((t, s) => (s.kind === "intro" || s.kind === "outro" ? t : t + s.dur), 0);
    const T = Math.min(Math.max(len, audioLen > 0 ? audioLen + 1.5 : 0), 180);
    const k = (T - 5) / midSum;
    const scenes = base.map((s) => (s.kind === "intro" || s.kind === "outro" ? s : { ...s, dur: s.dur * k }));
    const starts: number[] = [];
    scenes.reduce((t, s) => { starts.push(t); return t + s.dur; }, 0);

    // Subtitles: the script split into short lines, timed across the voice (or across the story scenes when there is no voice).
    const chunks: Chunk[] = [];
    const words = scr.trim().split(/\s+/).filter(Boolean);
    if (subs && words.length) {
      const groups: string[] = [];
      for (let i = 0; i < words.length; i += 5) groups.push(words.slice(i, i + 5).join(" "));
      const w0 = audioLen > 0 ? 0.3 : 2.2;
      const w1 = audioLen > 0 ? Math.min(audioLen + 0.3, T - 0.5) : T - 3.2;
      const totalChars = groups.reduce((t, g) => t + g.length, 0);
      let at = w0;
      for (const g of groups) {
        const d = ((w1 - w0) * g.length) / totalChars;
        chunks.push({ a: at, b: at + d, text: g });
        at += d;
      }
    }

    const assets: Assets = { logo, imgs };
    const off = document.createElement("canvas");
    off.width = W; off.height = H;
    const sc = fmt === "vertical" ? ctx : (off.getContext("2d") ?? ctx);
    const render = (t: number) => {
      let i = scenes.length - 1;
      for (let n = 0; n < scenes.length; n++) if (t < starts[n] + scenes[n].dur) { i = n; break; }
      const s = scenes[i];
      const u = Math.min(1, Math.max(0, (t - starts[i]) / s.dur));
      const fade = 0.4;
      const local = t - starts[i];
      if (i > 0 && local < fade) {
        drawScene(sc, scenes[i - 1], 1, assets, i - 1);
        sc.globalAlpha = local / fade;
        drawScene(sc, s, u, assets, i);
        sc.globalAlpha = 1;
      } else drawScene(sc, s, u, assets, i);
      if (s.kind === "headline" || s.kind === "point") {
        const cap = chunks.find((c) => t >= c.a && t < c.b);
        if (cap) drawCaption(sc, cap.text);
      }
      if (sc !== ctx) {
        const cw = canvas.width, ch = canvas.height;
        ctx.fillStyle = "#05060f";
        ctx.fillRect(0, 0, cw, ch);
        const bg = assets.imgs[0];
        if (bg) {
          const k0 = Math.max(cw / bg.width, ch / bg.height);
          ctx.drawImage(bg, (cw - bg.width * k0) / 2, (ch - bg.height * k0) / 2, bg.width * k0, bg.height * k0);
        }
        ctx.fillStyle = "rgba(5,6,15,0.7)";
        ctx.fillRect(0, 0, cw, ch);
        const k = ch / H;
        ctx.drawImage(off, (cw - W * k) / 2, 0, W * k, ch);
      }
    };

    canvas.width = fd.w; canvas.height = fd.h;
    render(0);
    // Frames are pushed by hand after every drawing, so none are skipped.
    const hasRF = typeof CanvasCaptureMediaStreamTrack !== "undefined" && "requestFrame" in CanvasCaptureMediaStreamTrack.prototype;
    const stream = canvas.captureStream(hasRF ? 0 : 30);
    const vtrack = stream.getVideoTracks()[0] as unknown as { requestFrame?: () => void };
    const pump = () => { if (hasRF) vtrack.requestFrame?.(); };
    let ac: AudioContext | null = null;
    let bs: AudioBufferSourceNode | null = null;
    if (audioEl) {
      ac = new AudioContext();
      const dest = ac.createMediaStreamDestination();
      try {
        const decoded = await ac.decodeAudioData(await voiceFile!.arrayBuffer());
        bs = ac.createBufferSource();
        bs.buffer = decoded;
        bs.playbackRate.value = vrate;
        bs.connect(dest);
      } catch { note += " The voice could not be added to the video."; }
      dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
    }
    const mime = ["video/mp4;codecs=avc1.42E01E,mp4a.40.2", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"].find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
    const chunksOut: Blob[] = [];
    let hid = false;
    const vis = () => { if (document.hidden) hid = true; };
    document.addEventListener("visibilitychange", vis);
    let wl: { release: () => Promise<void> } | null = null;
    try {
      wl = (await (navigator as unknown as { wakeLock?: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock?.request("screen")) ?? null;
    } catch { wl = null; }
    const mr = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: fmt === "wide" ? 6_000_000 : 4_000_000 });
    mr.ondataavailable = (e) => { if (e.data.size) chunksOut.push(e.data); };
    mr.onstop = () => {
      const type = (mr.mimeType || "video/webm").split(";")[0];
      const blob = new Blob(chunksOut, { type });
      setResult({ url: URL.createObjectURL(blob), blob, type });
      setBusy(false);
      document.removeEventListener("visibilitychange", vis);
      void wl?.release().catch(() => {});
      setMsg(`Done. Watch it, then save it or download it.${note}${hid ? " The screen went off or you left this page while it was recording, so the video may be shorter or have gaps. Make it again and keep this screen open." : ""}`);
      void ac?.close();
    };
    setMsg("Making your video. Keep this screen open and do not switch apps until it finishes.");
    mr.start();
    pump();
    if (audioEl && ac) { await ac.resume(); bs?.start(); }
    const t0 = performance.now();
    const loop = () => {
      const t = (performance.now() - t0) / 1000;
      if (t >= T) { render(T - 0.001); pump(); mr.stop(); audioEl?.pause(); return; }
      render(t);
      pump();
      setPct(Math.floor((t / T) * 100));
      setLeft(Math.max(0, Math.ceil(T - t)));
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  async function save() {
    if (!result || !sel) return;
    setBusy(true); setMsg("Saving to the library…");
    const up = await createStoryMediaUpload(result.type, result.blob.size);
    if (!up.ok) { setMsg(up.error); setBusy(false); return; }
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { error } = await supabase.storage.from("story-media").uploadToSignedUrl(up.path, up.token, result.blob, { contentType: up.contentType });
    if (error) { setMsg("Upload failed. Try again."); setBusy(false); return; }
    const r = await saveMadeVideo(headline, up.publicUrl, pointsText.split("\n")[0] ?? "");
    setBusy(false);
    if (r.ok) { setSaved(true); setMsg("Saved to the video library as a hidden draft. Open Video library and tap Show when you are happy with it."); }
    else setMsg(r.error ?? "Could not save it.");
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="grid min-w-0 gap-5">
        <section className="rounded-2xl border border-line bg-card p-4">
          <h2 className="text-lg font-semibold text-fg">1. Pick a story</h2>
          <ul className="mt-3 grid gap-2">
            {stories.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => pick(s)} aria-pressed={sel?.id === s.id} className={`w-full rounded-xl border px-4 py-3 text-left text-sm ${sel?.id === s.id ? "border-cyan-400 bg-cyan-400/10 text-fg" : "border-line text-fg-2"}`}>
                  {s.title}
                </button>
              </li>
            ))}
            {stories.length === 0 ? <li className="text-sm text-fg-2">No published stories yet.</li> : null}
          </ul>
        </section>

        {sel ? (
          <section className="grid gap-3 rounded-2xl border border-line bg-card p-4">
            <h2 className="text-lg font-semibold text-fg">2. Check the words</h2>
            <label className="text-sm font-medium text-fg">Headline<textarea rows={3} className={field} maxLength={200} value={headline} onChange={(e) => setHeadline(e.target.value)} /></label>
            <label className="text-sm font-medium text-fg">Key points <span className="font-normal text-fg-2">(one per line, up to 5)</span><textarea rows={6} className={field} value={pointsText} onChange={(e) => setPointsText(e.target.value)} /></label>
            <label className="text-sm font-medium text-fg">Video shape (where will you post it?)
              <select value={fmt} onChange={(e) => { setFmt(e.target.value as (typeof FORMATS)[number]["id"]); setResult(null); setSaved(false); }} className={field}>
                {FORMATS.map((f) => <option key={f.id} value={f.id}>{f.label}</option>)}
              </select>
              {fmt !== "vertical" ? <span className="mt-1 block text-xs font-normal text-fg-2">This shape shows the story panel in the middle with the headline picture filling the sides.</span> : null}
            </label>
            <div className="grid gap-2 rounded-xl border border-line p-3">
              <p className="text-sm font-medium text-fg">Voiceover script <span className="font-normal text-fg-2">(this is also used for the subtitles)</span></p>
              <textarea rows={5} className={field} maxLength={2500} value={script} onChange={(e) => setScript(e.target.value)} />
              <p className="text-xs text-fg-2">About {Math.round(script.trim().split(/\s+/).filter(Boolean).length / 2.8)} seconds of speech. The voice only talks as long as the script, so for a {len}-second video write about {Math.round((len + 4) * 2.8)} words.</p>
              <label className="text-sm font-medium text-fg">Voice
                <select value={vsrc === "eleven" ? "eleven" : fvoice} onChange={(e) => { if (e.target.value === "eleven") setVsrc("eleven"); else { setVsrc("free"); setFvoice(e.target.value); } setAudio(null); setAudioUrl(""); }} className={field}>
                  {FREE_VOICES.map((v) => <option key={v.id} value={v.id}>Free: {v.label}</option>)}
                  <option value="eleven">ElevenLabs (natural voice, recommended)</option>
                </select>
                <span className="mt-1 block text-xs font-normal text-fg-2">The free voices run on your phone and cost nothing. The first time, a voice file of about 60 MB downloads, so use Wi-Fi if you can. They sound clear but a little more robotic than ElevenLabs.</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={autoVoice} onChange={(e) => setAutoVoice(e.target.checked)} /> Make the voice automatically when I make the video</label>
              <label className="flex items-center gap-2 text-sm text-fg"><input type="checkbox" checked={subs} onChange={(e) => setSubs(e.target.checked)} /> Show subtitles on the video</label>
              <button type="button" className={`${btn} justify-self-start`} disabled={busy || vbusy || !script.trim()} onClick={() => void makeVo()}>{vbusy ? "Making voiceover…" : "Preview the voice first"}</button>
              {audioUrl ? <audio controls src={audioUrl} className="w-full" /> : null}
            </div>
            <label className="text-sm font-medium text-fg">Or upload your own voiceover <span className="font-normal text-fg-2">(optional, any audio file)</span>
              <input type="file" accept="audio/*,.mp3,.m4a,.wav" className="mt-1 block w-full text-sm text-fg-2" onChange={(e) => { const f = e.target.files?.[0] ?? null; setAudio(f); setAudioUrl(f ? URL.createObjectURL(f) : ""); }} />
            </label>
            <label className="text-sm font-medium text-fg">Add more pictures <span className="font-normal text-fg-2">(optional, from your phone)</span>
              <input type="file" accept="image/*" multiple className="mt-1 block w-full text-sm text-fg-2" onChange={(e) => setExtra(Array.from(e.target.files ?? []).slice(0, 8).map((f) => URL.createObjectURL(f)))} />
            </label>
            <p className="text-xs text-fg-2">Pictures used: the story&apos;s cover ({sel.cover ? 1 : 0}) fills the background of the whole video. The gallery pictures ({sel.images.length}) and the ones you add ({extra.length}) come up over it, one for each key point.</p>
            <label className="text-sm font-medium text-fg">How long should the video be?
              <select value={len} onChange={(e) => setLen(Number(e.target.value))} className={field}>
                <option value={30}>30 seconds</option>
                <option value={45}>45 seconds</option>
                <option value={60}>1 minute</option>
                <option value={90}>1 minute 30 seconds</option>
                <option value={120}>2 minutes</option>
                <option value={180}>3 minutes</option>
              </select>
              <span className="mt-1 block text-xs font-normal text-fg-2">If the voiceover is longer than this, the video stretches to fit it so the voice is never cut off.</span>
            </label>
            <button type="button" className={`${btn} justify-self-start bg-gradient-to-r from-cyan-400 to-indigo-500 text-white`} onClick={() => void make()} disabled={busy}>{busy ? `Working… ${pct}%${left > 0 ? ` · ${left}s left` : ""}` : "3. Make the video"}</button>
          </section>
        ) : null}

        <p role="status" className="min-h-6 text-sm text-fg-2">{msg}</p>
        {result ? (
          <div className="flex flex-wrap gap-3">
            <a className={btn} href={result.url} download={`novapov-${sel?.id ?? "video"}.${result.type.includes("mp4") ? "mp4" : "webm"}`}>Download to phone</a>
            <button type="button" className={btn} onClick={() => void save()} disabled={busy || saved}>{saved ? "Saved" : "Save to video library"}</button>
          </div>
        ) : null}
        {result && sel ? <PostKit key={sel.id} s={sel} headline={headline} points={pointsText.split("\n").map((p) => p.trim()).filter(Boolean)} /> : null}
      </div>

      <aside aria-label="Preview">
        <p className="mb-2 text-sm font-medium text-fg">Preview · {fd.w}×{fd.h} · {audio ? "voice included" : "no voice yet"}</p>
        <canvas ref={canvasRef} width={fd.w} height={fd.h} style={{ aspectRatio: `${fd.w} / ${fd.h}` }} className={`w-full ${fmt === "wide" ? "max-w-[26rem]" : "max-w-[18rem]"} rounded-2xl border border-line bg-black ${result ? "hidden" : ""}`} />
        {result ? <video src={result.url} controls playsInline style={{ aspectRatio: `${fd.w} / ${fd.h}` }} className={`w-full ${fmt === "wide" ? "max-w-[26rem]" : "max-w-[18rem]"} rounded-2xl border border-line`} /> : null}
      </aside>
    </div>
  );
}
