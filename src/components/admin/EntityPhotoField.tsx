"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createUploadUrl, importImageFromUrl } from "@/lib/admin/actions";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Photo or logo for a company or person: choose a file from the phone, or paste an image link. Saves into the form as image_url. */
export function EntityPhotoField({ initialUrl = "" }: { initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [pasted, setPasted] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setProblem("");
    if (!TYPES.includes(file.type)) return setProblem("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_BYTES) return setProblem("The image must be 5 MB or smaller.");
    setBusy(true);
    try {
      const ticket = await createUploadUrl(file.type, file.size);
      if (!ticket.ok) return setProblem(ticket.error);
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
      );
      const { error } = await supabase.storage.from("article-images").uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
      if (error) return setProblem("The upload failed. Check your connection and try again.");
      setUrl(ticket.publicUrl);
    } catch {
      setProblem("The upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function onPaste() {
    if (!pasted.trim()) return;
    setProblem("");
    setBusy(true);
    try {
      const r = await importImageFromUrl(pasted);
      if (!r.ok) return setProblem(r.error);
      setUrl(r.publicUrl);
      setPasted("");
    } catch {
      setProblem("Couldn't copy that image. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-2 text-sm text-fg">
      <span>Photo or logo</span>
      <input type="hidden" name="image_url" value={url} />
      <div className="flex flex-wrap items-center gap-3">
        {url ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={url} alt="Preview" className="h-16 w-16 rounded-xl border border-line object-cover" /> : null}
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-elevated/60 px-5 font-medium text-fg hover:border-fg-2/50">
          {busy ? "Working…" : url ? "Replace photo" : "Choose photo"}
          <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} className="sr-only" />
        </label>
        {url ? <button type="button" onClick={() => setUrl("")} className="min-h-11 px-3 text-fg-2 underline underline-offset-4">Remove</button> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input value={pasted} onChange={(e) => setPasted(e.target.value)} inputMode="url" placeholder="Or paste an image link (https://…)" aria-label="Image link" className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-base text-fg" />
        <button type="button" disabled={busy || !pasted.trim()} onClick={onPaste} className="min-h-11 rounded-full border border-line px-5 font-medium text-fg disabled:opacity-50">Copy image</button>
      </div>
      {problem ? <p className="text-red-300">{problem}</p> : null}
      <p className="text-xs text-fg-2">JPG, PNG or WebP, up to 5 MB. Only use photos you own or have permission to use. Press Save below after choosing.</p>
    </div>
  );
}
