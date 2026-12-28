"use client";

import { useState } from "react";

const btn = "min-h-11 rounded-full border border-line px-4 text-sm font-medium text-fg hover:bg-elevated";

export function insert(before: string, after = "", placeholder = "text") {
  const ta = document.querySelector<HTMLTextAreaElement>('textarea[name="body"]');
  if (!ta) return;
  const { selectionStart: a, selectionEnd: b, value } = ta;
  const chosen = value.slice(a, b) || placeholder;
  const next = value.slice(0, a) + before + chosen + after + value.slice(b);
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set;
  setter?.call(ta, next);
  ta.dispatchEvent(new Event("input", { bubbles: true }));
  ta.focus();
  const pos = a + before.length;
  ta.setSelectionRange(pos, pos + chosen.length);
}

/** Buttons that write the story's simple formatting for the editor, so nobody has to remember the symbols. */
export function BodyTools({ imageCount }: { imageCount: number }) {
  const [n, setN] = useState(1);
  const [url, setUrl] = useState("");
  const [cap, setCap] = useState("");
  const [bad, setBad] = useState(false);
  function addEmbed() {
    const u = url.trim();
    if (!/^https?:\/\/[^\s\]|]+$/i.test(u)) { setBad(true); return; }
    setBad(false);
    const c = cap.trim().replace(/[\]|\n]/g, " ");
    insert("\n\n[[embed:" + u + (c ? "|" + c : "") + "]]\n\n", "", "");
    setUrl(""); setCap("");
  }
  return (
    <div className="rounded-2xl border border-line bg-bg-2 p-3" role="group" aria-label="Story formatting tools">
      <p className="mb-2 text-sm font-medium text-fg">Make the story easier to read</p>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btn} onClick={() => insert("\n\n## ", "\n\n", "Big heading")}>Big heading</button>
        <button type="button" className={btn} onClick={() => insert("\n\n### ", "\n\n", "Sub-heading")}>Sub-heading</button>
        <button type="button" className={btn} onClick={() => insert("++", "++", "larger text")}>Larger text</button>
        <button type="button" className={btn} onClick={() => insert("**", "**", "bold")}>Bold</button>
        <button type="button" className={btn} onClick={() => insert("*", "*", "italic")}>Italic</button>
        <button type="button" className={btn} onClick={() => insert("\n\n> ", "\n\n", "Quote")}>Quote</button>
        <button type="button" className={btn} onClick={() => insert("\n\n- ", "\n- Second point\n- Third point\n\n", "First point")}>List</button>
        <button type="button" className={btn} onClick={() => insert("[", "](https://)", "link text")}>Link</button>
        <span className="mx-1 hidden h-6 w-px bg-line sm:block" aria-hidden="true" />
        <label className="flex items-center gap-2 text-sm text-fg">
          Image
          <select value={n} onChange={(e) => setN(Number(e.target.value))} className="min-h-11 rounded-xl border border-line bg-bg px-2 text-base text-fg">
            {Array.from({ length: Math.max(imageCount, 1) }, (_, i) => <option key={i} value={i + 1}>#{i + 1}</option>)}
          </select>
        </label>
        <button type="button" className={btn} onClick={() => insert("\n\n[[image:" + n + "]]\n\n", "", "")}>Put image here</button>
      </div>
      <div className="mt-3 rounded-xl border border-line bg-bg p-3">
        <p className="mb-2 text-sm font-medium text-fg">Add a video or link</p>
        <div className="grid gap-2 sm:grid-cols-[2fr_1fr_auto]">
          <input type="url" inputMode="url" value={url} onChange={(e) => { setUrl(e.target.value); setBad(false); }} placeholder="Paste a YouTube, Vimeo, TikTok or any web link" aria-label="Link to add" className="min-h-11 rounded-xl border border-line bg-bg px-3 text-base text-fg" />
          <input type="text" value={cap} onChange={(e) => setCap(e.target.value)} placeholder="Caption (optional)" aria-label="Caption" maxLength={160} className="min-h-11 rounded-xl border border-line bg-bg px-3 text-base text-fg" />
          <button type="button" className={btn} onClick={addEmbed}>Put in story</button>
        </div>
        {bad ? <p role="alert" className="mt-1 text-xs text-red-500">That does not look like a web link. It must start with https://</p> : null}
        <p className="mt-2 text-xs text-fg-2">YouTube, Vimeo, TikTok and direct video or audio files play inside the story. Any other link becomes a tappable card that opens the page. Always credit the source in your caption (for example “Footage: NASA”) and only use footage you are allowed to share. To link words inside a sentence, select them and tap “Link”.</p>
      </div>
      <p className="mt-2 text-xs text-fg-2">Add pictures in “Story images” below, then tap “Put in story” on a picture to place it where your cursor is. Select text first to turn it into a heading, quote or list. Pictures you do not place are shown after the story. The cover picture is always at the top.</p>
    </div>
  );
}
