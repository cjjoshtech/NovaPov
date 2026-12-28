"use client";

import { useState } from "react";

const field = "mt-1 w-full rounded-2xl border border-line bg-bg px-5 py-3 text-base text-fg";

/** Shrinks a screenshot in the browser so three of them fit in one upload. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.8));
    return blob ?? file;
  } catch {
    return file;
  }
}

export function ReportForm({ from }: { from: string }) {
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const data = new FormData(e.currentTarget);
    data.delete("images");
    for (const f of files.slice(0, 3)) data.append("images", await shrink(f), "screenshot.jpg");
    try {
      const res = await fetch("/api/report", { method: "POST", body: data });
      const out = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null;
      if (res.ok && out?.ok) setDone(true);
      else setError(out?.message ?? "We could not send your report. Please try again.");
    } catch {
      setError("We could not send your report. Please check your connection and try again.");
    }
    setBusy(false);
  }

  if (done) {
    return (
      <div role="status" className="mt-6 rounded-2xl border border-success/30 bg-success/10 p-5 text-fg">
        <p className="leading-7">Thank you. Your report has been sent to the NovaPov team.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4">
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input type="text" name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <input type="hidden" name="from" value={from} />
      <label className="block text-sm font-medium text-fg">What is it about?
        <select name="topic" defaultValue="story_error" className={field}>
          <option value="story_error">A mistake in a story</option>
          <option value="site_problem">Something is not working on the site</option>
          <option value="suggestion">A suggestion</option>
          <option value="other">Something else</option>
        </select>
      </label>
      <label className="block text-sm font-medium text-fg">Tell us what happened
        <textarea name="message" required rows={6} minLength={10} maxLength={3000} className={field} />
      </label>
      {from ? <p className="text-sm text-fg-2">Page you were on: <span className="break-all text-fg">{from}</span></p> : null}
      <label className="block text-sm font-medium text-fg">Screenshots (optional, up to 3)
        <input
          type="file"
          name="images"
          accept="image/png,image/jpeg,image/webp"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files ?? []).slice(0, 3))}
          className="mt-1 block w-full text-sm text-fg-2 file:mr-4 file:min-h-10 file:rounded-full file:border file:border-line file:bg-bg file:px-4 file:text-fg"
        />
        <span className="mt-1 block text-xs font-normal text-fg-2">PNG, JPG or WebP. Please do not include passwords or private information.</span>
      </label>
      <label className="block text-sm font-medium text-fg">Your email (optional, if you would like a reply)
        <input name="email" type="email" maxLength={200} autoComplete="email" className={field} />
      </label>
      {error ? <div role="alert" className="rounded-xl border border-red-400/40 bg-red-400/10 px-4 py-3 text-sm leading-6 text-fg">{error}</div> : null}
      <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-accent px-7 text-base font-medium text-white hover:bg-accent-2 disabled:cursor-not-allowed disabled:opacity-70">
        {busy ? "Sending…" : "Send report"}
      </button>
    </form>
  );
}
