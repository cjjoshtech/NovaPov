"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createUploadUrl, importImageFromUrl } from "@/lib/admin/actions";
import { coverToJpeg } from "@/lib/client/cover-jpeg";
import { FormField } from "@/components/auth/FormField";

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

type Props = { initialUrl?: string; initialAlt?: string; initialCredit?: string; initialCreditUrl?: string; urlError?: string; altError?: string };

export function CoverImageField({ initialUrl = "", initialAlt = "", initialCredit = "", initialCreditUrl = "", urlError, altError }: Props) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [pasted, setPasted] = useState("");
  const [thumbUrl, setThumbUrl] = useState("");

  async function onPasteLink() {
    if (!pasted.trim()) return;
    setProblem("");
    setBusy(true);
    try {
      const r = await importImageFromUrl(pasted);
      if (!r.ok) return setProblem(r.error);
      setUrl(r.publicUrl);
      setThumbUrl("");
      setPasted("");
    } catch {
      setProblem("Couldn't copy that image. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function onFile(original: File | undefined) {
    if (!original) return;
    setProblem("");
    if (!TYPES.includes(original.type)) return setProblem("Use a JPG, PNG or WebP image.");

    setBusy(true);
    try {
      const file = await coverToJpeg(original);
      if (file.size > MAX_BYTES) return setProblem("The image is too big even after shrinking. Try a smaller photo.");
      // 1) the server checks you're an editor and issues a one-time upload permission
      const ticket = await createUploadUrl(file.type, file.size);
      if (!ticket.ok) return setProblem(ticket.error);

      // 2) the browser sends the file straight to storage (no login token needed)
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
      );
      const { error } = await supabase.storage
        .from("article-images")
        .uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
      if (error) return setProblem("The upload failed. Check your connection and try again.");
      setUrl(ticket.publicUrl);
      // 3) thumbnail copy (about 800px wide) for cards; the full cover is kept as it is
      try {
        const thumbFile = await coverToJpeg(file, 800);
        const thumbTicket = await createUploadUrl(thumbFile.type, thumbFile.size);
        if (thumbTicket.ok) {
          const { error: tErr } = await supabase.storage
            .from("article-images")
            .uploadToSignedUrl(thumbTicket.path, thumbTicket.token, thumbFile, { contentType: thumbFile.type });
          setThumbUrl(tErr ? "" : thumbTicket.publicUrl);
        }
      } catch {
        setThumbUrl("");
      }
    } catch {
      setProblem("The upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <fieldset className="space-y-4 rounded-2xl border border-line p-4 md:p-5">
      <legend className="px-2 text-sm font-medium text-fg">
        Cover image <span className="font-normal text-fg-2">(optional)</span>
      </legend>

      <input type="hidden" name="coverImageUrl" value={url} />
      <input type="hidden" name="coverThumbUrl" value={thumbUrl} />

      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Cover preview" className="aspect-video w-full rounded-xl border border-line object-cover" />
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-line bg-elevated/60 px-5 text-[0.9375rem] font-medium text-fg transition-colors hover:border-fg-2/50 focus-within:outline-2 focus-within:outline-accent-bright">
          {busy ? "Uploading…" : url ? "Replace image" : "Choose image"}
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={(event) => onFile(event.target.files?.[0])}
            className="sr-only"
          />
        </label>
        {url ? (
          <button type="button" onClick={() => setUrl("")} className="min-h-11 px-3 text-sm text-fg-2 underline underline-offset-4 hover:text-fg">
            Remove
          </button>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          inputMode="url"
          placeholder="Or paste an image link from the internet (https://…)"
          aria-label="Image link"
          className="min-h-11 min-w-0 flex-1 rounded-xl border border-line bg-bg px-3 text-base text-fg"
        />
        <button type="button" disabled={busy || !pasted.trim()} onClick={onPasteLink} className="min-h-11 rounded-full border border-line px-5 text-sm font-medium text-fg hover:border-fg-2/50 disabled:opacity-50">
          {busy ? "Copying…" : "Copy image"}
        </button>
      </div>
      <p className="text-sm leading-6 text-fg-2">JPG, PNG or WebP. Big photos are shrunk automatically so the site loads fast. Use 1200×630 (1.91:1) so the X / Facebook / WhatsApp preview card looks right.</p>
      {url ? (
        <div className="rounded-xl border border-line bg-bg p-3 text-xs text-fg-2">
          Preview check: this image is used as the story&apos;s share card. If it looks cropped here, re-upload a wider one.
        </div>
      ) : null}

      <div aria-live="polite">
        {problem || urlError ? <p className="text-sm leading-6 text-red-300">{problem || urlError}</p> : null}
      </div>

      {url ? (
        <>
        <FormField
          label="Image description"
          name="coverImageAlt"
          required
          maxLength={200}
          defaultValue={initialAlt}
          hint="Describe what the image shows, for people who can't see it."
          error={altError}
        />
        <FormField label="Image credit" name="coverImageCredit" required={false} maxLength={120} defaultValue={initialCredit} hint="Who made or owns the image, for example: Jane Doe / Reuters." />
        <FormField label="Credit link" name="coverImageCreditUrl" required={false} maxLength={500} defaultValue={initialCreditUrl} hint="Optional link to the photographer or the source page." />
        <p className="rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-fg">Giving credit is not the same as having permission. Only use images you made, images you are licensed to use, or images you have written permission for.</p>
        </>
      ) : null}
    </fieldset>
  );
}
