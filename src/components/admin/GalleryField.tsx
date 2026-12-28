"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createUploadUrl } from "@/lib/admin/actions";
import { shrinkImage } from "@/lib/client/shrink-image";
import { insert as insertIntoBody } from "@/components/admin/BodyTools";

export type GalleryImage = { url: string; caption: string; credit: string; creditUrl: string };

const MAX = 50;
const CAPTION_WORDS = 1000;
const capWords = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];
const input = "mt-1 w-full rounded-xl border border-line bg-bg px-4 py-2.5 text-sm text-fg";
const small = "inline-flex min-h-10 min-w-10 items-center justify-center rounded-full border border-line px-3 text-sm text-fg disabled:opacity-40";

export function GalleryField({ initial, error }: { initial: GalleryImage[]; error?: string }) {
  const [items, setItems] = useState<GalleryImage[]>(initial);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  async function uploadOne(original: File): Promise<GalleryImage | string> {
    if (!TYPES.includes(original.type)) return `${original.name}: use a JPG, PNG or WebP image.`;
    const file = await shrinkImage(original);
    if (file.size > MAX_BYTES) return `${original.name}: the image is too big even after shrinking.`;
    const ticket = await createUploadUrl(file.type, file.size);
    if (!ticket.ok) return ticket.error;
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { error: upErr } = await supabase.storage.from("article-images").uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
    if (upErr) return "The upload failed. Check your connection and try again.";
    return { url: ticket.publicUrl, caption: "", credit: "", creditUrl: "" };
  }

  // You can pick several pictures at once; they upload one after another.
  async function onFiles(list: FileList | null) {
    const files = Array.from(list ?? []);
    if (fileRef.current) fileRef.current.value = "";
    if (files.length === 0) return;
    setProblem("");
    const room = MAX - items.length;
    if (room <= 0) return setProblem("You can add up to 50 images.");
    const notes: string[] = [];
    if (files.length > room) notes.push(`Only ${room} more image${room === 1 ? "" : "s"} fit (up to 50).`);
    setBusy(true);
    try {
      for (const file of files.slice(0, room)) {
        const r = await uploadOne(file).catch(() => "The upload failed. Check your connection and try again.");
        if (typeof r === "string") notes.push(r);
        else setItems((cur) => (cur.length >= MAX ? cur : [...cur, r]));
      }
    } finally {
      setBusy(false);
      if (notes.length) setProblem(notes.join(" "));
    }
  }

  const update = (i: number, patch: Partial<GalleryImage>) => setItems((list) => list.map((it, n) => (n === i ? { ...it, ...patch } : it)));
  const move = (i: number, d: number) =>
    setItems((list) => {
      const j = i + d;
      if (j < 0 || j >= list.length) return list;
      const copy = [...list];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });

  return (
    <fieldset className="min-w-0 space-y-4 rounded-2xl border border-line p-4 md:p-5">
      <legend className="px-2 text-sm font-medium text-fg">
        Story images <span className="font-normal text-fg-2">({items.length} of {MAX}, optional)</span>
      </legend>
      <input type="hidden" name="images" value={JSON.stringify(items)} />

      {items.length > 0 ? (
        <ol className="mx-auto grid max-w-2xl gap-5">
          {items.map((it, i) => (
            <li key={it.url} className="min-w-0 overflow-hidden rounded-2xl border border-line bg-bg-2">
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.url} alt="" className="aspect-video max-h-60 w-full object-cover" />
                <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-semibold text-white">Image {i + 1}</span>
              </div>
              <div className="grid gap-3 p-3">
                <label className="block text-sm font-medium text-fg">Image description <span className="font-normal text-fg-2">(shown under the picture)</span>
                  <textarea className={`${input} resize-y leading-6`} rows={2} value={it.caption} onChange={(e) => update(i, { caption: e.target.value })} />
                  <span className={`mt-1 block text-xs font-normal ${capWords(it.caption) > CAPTION_WORDS ? "text-red-300" : "text-fg-2"}`}>{capWords(it.caption).toLocaleString()} / {CAPTION_WORDS.toLocaleString()} words</span>
                </label>
                <label className="block text-sm font-medium text-fg">Credit (photographer or source)
                  <input className={input} maxLength={120} value={it.credit} onChange={(e) => update(i, { credit: e.target.value })} placeholder="Photographer / agency" />
                </label>
                <label className="block text-sm font-medium text-fg">Credit link <span className="font-normal text-fg-2">(optional)</span>
                  <input className={input} maxLength={500} inputMode="url" value={it.creditUrl} onChange={(e) => update(i, { creditUrl: e.target.value })} placeholder="https://" />
                </label>
                <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                  <button type="button" onClick={() => insertIntoBody(`\n\n[[image:${i + 1}]]\n\n`, "", "")} className={`${small} border-cyan-400/50 text-cyan-300`}>Put in story</button>
                  <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move image ${i + 1} earlier`} className={small}>↑ Up</button>
                  <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move image ${i + 1} later`} className={small}>↓ Down</button>
                  <button type="button" onClick={() => setItems((list) => list.filter((_, n) => n !== i))} className={`${small} ml-auto border-red-400/40 text-red-300`}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="rounded-xl border border-dashed border-line px-4 py-6 text-center text-sm text-fg-2">No images yet. Add up to {MAX}. You can choose several at once.</p>
      )}

      <label className={`inline-flex min-h-12 items-center rounded-full border border-line bg-elevated/60 px-6 text-[0.9375rem] font-medium text-fg ${items.length >= MAX || busy ? "opacity-50" : "cursor-pointer hover:border-fg-2/50"}`}>
        {busy ? "Uploading…" : items.length >= MAX ? "Image limit reached" : "Add images"}
        <input ref={fileRef} type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy || items.length >= MAX} onChange={(e) => void onFiles(e.target.files)} className="sr-only" />
      </label>
      {problem || error ? <p role="alert" className="text-sm text-red-300">{problem || error}</p> : null}
    </fieldset>
  );
}
