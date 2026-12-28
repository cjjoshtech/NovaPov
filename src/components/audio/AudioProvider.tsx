"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

export type Track = { id: string; title: string; path: string; src?: string; text?: string };
export type VoiceOpt = { uri: string; label: string };

const CPS = 14; // spoken characters per second at normal speed (estimate)
export const RATES = [1, 1.25, 1.5, 2, 0.75];

export function plain(t: string) {
  return t.replace(/\[\[image:\d+\]\]/g, " ").replace(/\+\+/g, "").replace(/^#{2,3}\s*/gm, "").replace(/[*_>]/g, "").replace(/\s+/g, " ").trim();
}
export function fmt(s: number) {
  if (!Number.isFinite(s) || s < 0) return "--:--";
  const m = Math.floor(s / 60), r = Math.floor(s % 60);
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}
export const estimateSeconds = (text: string, rate = 1) => Math.round(plain(text).length / (CPS * rate));

const FEMALE = /female|woman|zira|samantha|karen|moira|tessa|susan|hazel|libby|sonia|natasha|aria|jenny|catherine|serena|fiona|veena|emily|olivia|sara/i;
const MALE = /\bmale\b|\bman\b|david|mark\b|daniel|alex\b|fred|george|james|ryan|guy|oliver|thomas|rishi|lee\b|gordon|arthur|eric/i;
const ACCENTS: Record<string, string> = { "en-gb": "British", "en-us": "American", "en-au": "Australian", "en-in": "Indian", "en-ng": "Nigerian", "en-za": "South African", "en-ie": "Irish", "en-ca": "Canadian" };

type Ctx = {
  track: Track | null; playing: boolean; current: number; duration: number; estimated: boolean; rate: number;
  voices: VoiceOpt[]; voiceUri: string;
  toggle: (t: Track) => void; seek: (s: number) => void; skip: (d: number) => void; setRate: (r: number) => void; setVoice: (u: string) => void; stop: () => void;
};
const AudioCtx = createContext<Ctx | null>(null);
export const useAudio = () => {
  const c = useContext(AudioCtx);
  if (!c) throw new Error("useAudio outside AudioProvider");
  return c;
};

const subVoices = (cb: () => void) => {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", cb);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", cb);
};
const snapVoices = () => (typeof window !== "undefined" && "speechSynthesis" in window ? window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en")).map((v) => v.voiceURI).join("|") : "");

export function AudioProvider({ children }: { children: React.ReactNode }) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [track, setTrack] = useState<Track | null>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRateState] = useState(1);
  const [voiceUri, setVoiceUri] = useState("female");
  const voiceKey = useSyncExternalStore(subVoices, snapVoices, () => "");

  const voices = useMemo<VoiceOpt[]>(() => {
    if (!voiceKey || typeof window === "undefined") return [];
    const list = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
    return list.map((v) => {
      const accent = ACCENTS[v.lang.toLowerCase().replace("_", "-")] ?? v.lang;
      const gender = FEMALE.test(v.name) ? "Woman" : MALE.test(v.name) ? "Man" : "";
      return { uri: v.voiceURI, label: [accent, gender, v.name.replace(/^(Google|Microsoft)\s+/i, "")].filter(Boolean).join(" · ") };
    });
  }, [voiceKey]);

  // TTS engine state (refs: the speech callbacks must see the latest values)
  const gen = useRef(0);
  const text = useRef("");
  const offset = useRef(0);       // characters already spoken
  const chunkStart = useRef(0);
  const chunkAt = useRef(0);
  const rateRef = useRef(1);
  const voiceRef = useRef("female");
  const trackRef = useRef<Track | null>(null);
  const isFile = Boolean(track?.src);
  const estimated = Boolean(track && !track.src);

  useEffect(() => {
    const t = setTimeout(() => {
      try {
        const r = Number(localStorage.getItem("novapov-rate"));
        if (RATES.includes(r)) { setRateState(r); rateRef.current = r; }
        const v = localStorage.getItem("novapov-voice");
        if (v === "male" || v === "female") { setVoiceUri(v); voiceRef.current = v; }
      } catch { /* ignore */ }
    }, 0);
    return () => clearTimeout(t);
  }, []);

  const speakFrom = useCallback((from: number) => {
    const synth = window.speechSynthesis;
    const myGen = ++gen.current;
    synth.cancel();
    const rest = text.current.slice(from);
    const parts = rest.match(/[^.!?]+[.!?]*\s*/g) ?? [];
    // Male / Female: use a matching installed voice when there is one, otherwise shift the pitch of the default voice.
    const pref = voiceRef.current;
    const english = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
    // Pick the most natural-sounding installed voice (neural / online / Google), preferring UK or US English.
    const score = (v: SpeechSynthesisVoice) => (/natural|neural|online|premium|enhanced/i.test(v.name) ? 6 : 0) + (/google/i.test(v.name) ? 3 : 0) + (/^en[-_](gb|us)$/i.test(v.lang) ? 2 : 0) + (v.localService ? 0 : 1);
    const pool = english.filter((v) => (pref === "male" ? MALE : FEMALE).test(v.name)).sort((x, y) => score(y) - score(x));
    const voice = pool[0];
    const pitch = voice ? 1 : pref === "male" ? 0.85 : 1.1;
    let pos = from;
    offset.current = from;
    parts.forEach((p, i) => {
      const start = pos;
      pos += p.length;
      const u = new SpeechSynthesisUtterance(p);
      u.lang = voice?.lang ?? "en";
      if (voice) u.voice = voice;
      u.pitch = pitch;
      u.rate = rateRef.current * 0.97;
      u.onstart = () => { if (gen.current !== myGen) return; chunkStart.current = start; chunkAt.current = Date.now(); offset.current = start; };
      u.onboundary = (e) => { if (gen.current !== myGen) return; offset.current = start + e.charIndex; chunkStart.current = offset.current; chunkAt.current = Date.now(); };
      if (i === parts.length - 1) u.onend = () => { if (gen.current !== myGen) return; setPlaying(false); offset.current = 0; setCurrent(0); };
      synth.speak(u);
    });
    chunkStart.current = from; chunkAt.current = Date.now();
    setPlaying(true);
  }, []);

  // progress ticker for speech
  useEffect(() => {
    if (!playing || isFile) return;
    const id = setInterval(() => {
      const est = chunkStart.current + ((Date.now() - chunkAt.current) / 1000) * CPS * rateRef.current;
      const c = Math.min(Math.max(offset.current, est), text.current.length);
      setCurrent(c / (CPS * rateRef.current));
    }, 400);
    return () => clearInterval(id);
  }, [playing, isFile]);

  const stop = useCallback(() => {
    gen.current++;
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    audioRef.current?.pause();
    trackRef.current = null;
    setTrack(null); setPlaying(false); setCurrent(0); setDuration(0); offset.current = 0;
  }, []);

  const toggle = useCallback((t: Track) => {
    const a = audioRef.current;
    if (trackRef.current?.id === t.id) {
      if (t.src && a) { if (a.paused) void a.play(); else a.pause(); return; }
      if (playing) { gen.current++; window.speechSynthesis.cancel(); setPlaying(false); } else speakFrom(offset.current);
      return;
    }
    // new track
    gen.current++;
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    a?.pause();
    trackRef.current = t;
    setTrack(t); setCurrent(0); offset.current = 0;
    if (t.src && a) {
      a.src = t.src; a.playbackRate = rateRef.current; setDuration(0);
      void a.play().catch(() => setPlaying(false));
    } else if (t.text !== undefined && "speechSynthesis" in window) {
      text.current = plain(`${t.title}. ${t.text}`);
      setDuration(text.current.length / (CPS * rateRef.current));
      speakFrom(0);
    }
  }, [playing, speakFrom]);

  const seek = useCallback((s: number) => {
    const t = trackRef.current;
    if (!t) return;
    if (t.src && audioRef.current) { audioRef.current.currentTime = s; setCurrent(s); return; }
    const chars = Math.max(0, Math.min(text.current.length - 1, Math.round(s * CPS * rateRef.current)));
    // jump to the start of the nearest sentence
    const back = text.current.slice(0, chars).search(/[^.!?]*$/);
    offset.current = back < 0 ? chars : back;
    setCurrent(offset.current / (CPS * rateRef.current));
    if (playing) speakFrom(offset.current);
  }, [playing, speakFrom]);

  const skip = useCallback((d: number) => {
    const t = trackRef.current;
    if (!t) return;
    const cur = t.src && audioRef.current ? audioRef.current.currentTime : offset.current / (CPS * rateRef.current);
    seek(Math.max(0, cur + d));
  }, [seek]);

  const setRate = useCallback((r: number) => {
    rateRef.current = r; setRateState(r);
    try { localStorage.setItem("novapov-rate", String(r)); } catch { /* ignore */ }
    if (audioRef.current) audioRef.current.playbackRate = r;
    if (trackRef.current && !trackRef.current.src) {
      setDuration(text.current.length / (CPS * r));
      if (playing) speakFrom(offset.current);
    }
  }, [playing, speakFrom]);

  const setVoice = useCallback((u: string) => {
    voiceRef.current = u; setVoiceUri(u);
    try { localStorage.setItem("novapov-voice", u); } catch { /* ignore */ }
    if (trackRef.current && !trackRef.current.src && playing) speakFrom(offset.current);
  }, [playing, speakFrom]);

  // lock-screen / notification controls for recorded audio
  useEffect(() => {
    if (!track?.src || !("mediaSession" in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: track.title, artist: "NovaPov" });
    navigator.mediaSession.setActionHandler("play", () => void audioRef.current?.play());
    navigator.mediaSession.setActionHandler("pause", () => audioRef.current?.pause());
    navigator.mediaSession.setActionHandler("seekbackward", () => skip(-15));
    navigator.mediaSession.setActionHandler("seekforward", () => skip(15));
  }, [track, skip]);

  const value: Ctx = { track, playing, current, duration, estimated, rate, voices, voiceUri, toggle, seek, skip, setRate, setVoice, stop };
  return (
    <AudioCtx.Provider value={value}>
      {children}
      <audio
        ref={audioRef}
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => { setPlaying(false); setCurrent(0); }}
        onTimeUpdate={(e) => { if (trackRef.current?.src) setCurrent(e.currentTarget.currentTime); }}
        onLoadedMetadata={(e) => { if (trackRef.current?.src) setDuration(e.currentTarget.duration); }}
      />
      <MiniPlayer />
    </AudioCtx.Provider>
  );
}

function MiniPlayer() {
  const a = useAudio();
  const pathname = usePathname();
  if (!a.track || pathname === a.track.path) return null;
  return (
    <div role="region" aria-label="Now playing" className="fixed inset-x-0 bottom-0 z-[56] border-t border-line bg-bg-2/95 px-4 py-3 backdrop-blur">
      <div className="mx-auto flex max-w-3xl items-center gap-3">
        <button type="button" onClick={() => a.toggle(a.track!)} aria-label={a.playing ? "Pause" : "Play"} className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-white">
          {a.playing ? "❚❚" : "▶"}
        </button>
        <div className="min-w-0 flex-1">
          <Link href={a.track.path} className="block truncate text-sm font-medium text-fg">{a.track.title}</Link>
          <div className="flex items-center gap-2 text-xs text-fg-2">
            <span>{fmt(a.current)}</span>
            <input type="range" min={0} max={Math.max(a.duration, 1)} step={1} value={Math.min(a.current, a.duration || 0)} onChange={(e) => a.seek(Number(e.target.value))} aria-label="Seek" className="h-1 w-full accent-purple-600" />
            <span>{a.estimated ? "≈" : ""}{fmt(a.duration)}</span>
          </div>
        </div>
        <button type="button" onClick={a.stop} aria-label="Close player" className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xl text-fg-2 hover:text-fg">×</button>
      </div>
    </div>
  );
}
