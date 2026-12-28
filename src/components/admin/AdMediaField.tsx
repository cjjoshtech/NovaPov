"use client";

import { useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createAdMediaUpload } from "@/lib/newsroom/actions";
import { AdMedia } from "@/components/news/AdMedia";
import { btnCls } from "@/components/admin/Notice";

/** Upload a picture or a short video for an ad. Puts the finished file's address into the form. */
export function AdMediaField() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [media, setMedia] = useState<{ type: "image" | "video"; url: string } | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true); setMsg("");
    const up = await createAdMediaUpload(file.type, file.size);
    if (!up.ok) { setMsg(up.error); setBusy(false); e.target.value = ""; return; }
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { error } = await supabase.storage.from("ad-media").uploadToSignedUrl(up.path, up.token, file, { contentType: file.type });
    if (error) { setMsg("Upload failed. Please try again."); setBusy(false); e.target.value = ""; return; }
    setMedia({ type: up.mediaType, url: up.publicUrl });
    setMsg(up.mediaType === "video" ? "Video uploaded." : "Picture uploaded.");
    setBusy(false); e.target.value = "";
  }

  return (
    <div className="md:col-span-2">
      <p className="text-sm text-fg">Picture or video (optional)</p>
      <input type="hidden" name="media_type" value={media?.type ?? "none"} />
      <input type="hidden" name="media_url" value={media?.url ?? ""} />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className={`${btnCls} inline-flex cursor-pointer items-center`}>
          {busy ? "Uploading…" : media ? "Replace file" : "Upload picture or video"}
          <input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm" className="sr-only" onChange={onFile} disabled={busy} />
        </label>
        {media ? <button type="button" className={btnCls} onClick={() => { setMedia(null); setMsg("Removed."); }}>Remove</button> : null}
        <span role="status" className="text-sm text-fg-2">{msg}</span>
      </div>
      <p className="mt-1 text-xs text-fg-2">Pictures: JPG, PNG or WebP up to 5 MB. Videos: MP4 or WebM up to 25 MB; keep them short. Videos start muted and viewers can unmute.</p>
      {media ? <div className="mt-3 max-w-sm"><AdMedia type={media.type} url={media.url} alt="Preview of the ad" autoPlay={false} /></div> : null}
    </div>
  );
}
