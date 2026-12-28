"use client";

import { useState } from "react";
import { RATES, estimateSeconds, fmt, useAudio, type Track } from "@/components/audio/AudioProvider";

const CSS = `
.lp-range{-webkit-appearance:none;appearance:none;height:4px;border-radius:999px;background:linear-gradient(90deg,#a78bfa var(--p),rgba(128,128,160,.28) var(--p));outline:none}
.lp-range::-webkit-slider-thumb{-webkit-appearance:none;width:12px;height:12px;border-radius:50%;background:#fff;border:2px solid #a78bfa}
.lp-range::-moz-range-thumb{width:10px;height:10px;border-radius:50%;background:#fff;border:2px solid #a78bfa}
`;

/** Compact listen bar at the top of a story: play/pause, timeline, speed and voice. */
export function ListenPlayer({ track }: { track: Track }) {
  const a = useAudio();
  const [fileLen, setFileLen] = useState(0);
  const mine = a.track?.id === track.id;
  const isFile = Boolean(track.src);
  const current = mine ? a.current : 0;
  const total = mine && a.duration > 0 ? a.duration : isFile ? fileLen : estimateSeconds(track.text ?? "", a.rate);
  const playing = mine && a.playing;
  const nextRate = RATES[(RATES.indexOf(a.rate) + 1) % RATES.length];
  const pct = total > 0 ? Math.min(100, (current / total) * 100) : 0;

  return (
    <div className="max-w-sm rounded-2xl border border-line bg-card/80 px-3 py-2.5 backdrop-blur" role="group" aria-label="Listen to this story">
      <style>{CSS}</style>
      {isFile ? <audio src={track.src} preload="metadata" className="hidden" onLoadedMetadata={(e) => setFileLen(e.currentTarget.duration)} /> : null}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => a.toggle(track)}
          aria-label={playing ? "Pause" : "Play"}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-indigo-500 text-sm text-white"
        >
          {playing ? "❚❚" : "▶"}
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-semibold text-fg">Listen</p>
            <span className="text-xs tabular-nums text-fg-2">{fmt(current)} / {isFile ? "" : "≈"}{fmt(total)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(total, 1)}
            step={1}
            value={Math.min(current, total || 0)}
            disabled={!mine}
            onChange={(e) => a.seek(Number(e.target.value))}
            aria-label="Seek"
            className="lp-range mt-1.5 w-full disabled:opacity-60"
            style={{ ["--p" as string]: `${pct}%` }}
          />
        </div>
        <button type="button" onClick={() => a.setRate(nextRate)} aria-label="Change speed" className="min-h-9 shrink-0 rounded-full border border-line px-3 text-xs font-medium text-fg">{a.rate}×</button>
      </div>
      {!isFile ? (
        <div className="mt-2 flex items-center justify-between gap-2" role="group" aria-label="Voice">
          <p className="text-[0.7rem] text-fg-2">AI voice, can make mistakes</p>
          <div className="inline-flex rounded-full border border-line p-0.5">
            {(["male", "female"] as const).map((g) => (
              <button
                key={g}
                type="button"
                aria-pressed={a.voiceUri === g}
                onClick={() => a.setVoice(g)}
                className={`min-h-7 rounded-full px-3 text-xs font-medium ${a.voiceUri === g ? "bg-gradient-to-r from-violet-400 to-indigo-500 text-white" : "text-fg-2"}`}
              >
                {g === "male" ? "Male" : "Female"}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
