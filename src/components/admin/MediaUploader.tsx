"use client";
import { useState } from "react";
import { createUploadUrl } from "@/lib/admin/actions";
import { registerMedia } from "@/lib/newsroom/actions";
import { createClient } from "@supabase/supabase-js";
import { btnCls } from "@/components/admin/Notice";

export function MediaUploader() {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    setBusy(true); setMsg("");
    const up = await createUploadUrl(file.type, file.size);
    if (!up.ok) { setMsg(up.error); setBusy(false); return; }
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { error } = await supabase.storage.from("article-images").uploadToSignedUrl(up.path, up.token, file, { contentType: file.type });
    if (error) { setMsg("Upload failed."); setBusy(false); return; }
    const r = await registerMedia({ path: up.path, publicUrl: up.publicUrl, mime: file.type, bytes: file.size });
    setMsg(r.ok ? "Uploaded. Add alt text, then approve it." : "Uploaded but couldn't be recorded.");
    setBusy(false); e.target.value = "";
  }
  return (
    <div>
      <label className={`${btnCls} inline-flex cursor-pointer items-center`}>{busy ? "Uploading…" : "Upload an image"}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onFile} disabled={busy} /></label>
      <p role="status" className="mt-2 text-sm text-fg-2">{msg}</p>
    </div>
  );
}
