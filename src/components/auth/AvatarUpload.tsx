"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createAvatarUploadUrl, saveAvatar } from "@/lib/profile/avatar";

export function AvatarUpload({ initialUrl, name }: { initialUrl: string | null; name: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const ref = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setProblem("");
    setBusy(true);
    try {
      const ticket = await createAvatarUploadUrl(file.type, file.size);
      if (!ticket.ok) return setProblem(ticket.error);
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
        { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
      );
      const { error } = await supabase.storage.from("avatars").uploadToSignedUrl(ticket.path, ticket.token, file, { contentType: file.type });
      if (error) return setProblem("The upload failed. Try again.");
      const saved = await saveAvatar(ticket.publicUrl);
      if (!saved.ok) return setProblem("Couldn't save your photo. Try again.");
      setUrl(ticket.publicUrl);
    } catch {
      setProblem("The upload failed. Try again.");
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = "";
    }
  }

  return (
    <div className="mb-6 flex items-center gap-4">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="Your profile photo" className="h-16 w-16 rounded-full border border-line object-cover" />
      ) : (
        <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-accent text-2xl font-semibold text-white">{(name.trim()[0] ?? "N").toUpperCase()}</span>
      )}
      <div>
        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-full border border-line px-4 text-sm font-medium text-fg hover:border-fg-2/50">
          {busy ? "Uploading…" : url ? "Change photo" : "Add photo"}
          <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={(e) => onFile(e.target.files?.[0])} className="sr-only" />
        </label>
        {url ? (
          <button type="button" onClick={async () => { await saveAvatar(null); setUrl(null); }} className="ml-2 min-h-10 px-2 text-sm text-fg-2 underline underline-offset-4">Remove</button>
        ) : null}
        <p className="mt-1 text-xs text-fg-2">Shown beside your name on stories you write. JPG, PNG or WebP, up to 2 MB.</p>
        {problem ? <p role="alert" className="mt-1 text-sm text-red-300">{problem}</p> : null}
      </div>
    </div>
  );
}
