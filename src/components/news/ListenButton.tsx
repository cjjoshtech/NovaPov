"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

function plain(t: string) {
  return t.replace(/\[\[image:\d+\]\]/g, " ").replace(/\+\+/g, "").replace(/^#{2,3}\s*/gm, "").replace(/\s+/g, " ").trim();
}

/** Reads the story aloud with the browser's own voice. */
export function ListenButton({ title, text }: { title: string; text: string }) {
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const supported = useSyncExternalStore(
    () => () => {},
    () => "speechSynthesis" in window,
    () => false,
  );
  const started = useRef(false);

  useEffect(() => () => { if (started.current) window.speechSynthesis.cancel(); }, []);
  if (!supported) return null;

  function play() {
    const synth = window.speechSynthesis;
    if (state === "playing") { synth.pause(); setState("paused"); return; }
    if (state === "paused") { synth.resume(); setState("playing"); return; }
    synth.cancel();
    const chunks = (title + ". " + plain(text)).match(/[^.!?]+[.!?]*\s*/g) ?? [];
    started.current = true;
    chunks.forEach((c, i) => {
      const u = new SpeechSynthesisUtterance(c);
      u.lang = "en";
      if (i === chunks.length - 1) u.onend = () => setState("idle");
      synth.speak(u);
    });
    setState("playing");
  }
  function stop() { window.speechSynthesis.cancel(); setState("idle"); }

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-line bg-card p-3" role="group" aria-label="Listen to this story">
      <button type="button" onClick={play} className="inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2">
        <span aria-hidden>{state === "playing" ? "❚❚" : "▶"}</span>
        {state === "playing" ? "Pause" : state === "paused" ? "Resume" : "Listen to this story"}
      </button>
      {state !== "idle" ? <button type="button" onClick={stop} className="min-h-11 text-sm text-fg-2 underline underline-offset-4 hover:text-fg">Stop</button> : null}
    </div>
  );
}
