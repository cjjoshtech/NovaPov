"use client";

import { useRef, useState } from "react";
import { createClient } from "@supabase/supabase-js";
import { createStoryMediaUpload } from "@/lib/newsroom/actions";
import { btnCls } from "@/components/admin/Notice";

type Kind = "video" | "audio";

/** Add a video, and record or upload a voice-over, for a story. The finished files' addresses go into hidden form fields. */
export function StoryMediaField({ initialVideo, initialAudio }: { initialVideo: string; initialAudio: string }) {
  const [video, setVideo] = useState(initialVideo);
  const [audio, setAudio] = useState(initialAudio);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [recording, setRecording] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  async function upload(file: Blob, type: string, kind: Kind) {
    setBusy(true); setMsg("Uploading…");
    const up = await createStoryMediaUpload(type, file.size);
    if (!up.ok) { setMsg(up.error); setBusy(false); return; }
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
      { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } },
    );
    const { error } = await supabase.storage.from("story-media").uploadToSignedUrl(up.path, up.token, file, { contentType: up.contentType });
    if (error) { setMsg("Upload failed. Please try again."); setBusy(false); return; }
    if (kind === "video") setVideo(up.publicUrl); else setAudio(up.publicUrl);
    setMsg(kind === "video" ? "Video added. Save the story to keep it." : "Audio added. Save the story to keep it.");
    setBusy(false);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>, kind: Kind) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const byExt: Record<string, string> = { mp3: "audio/mpeg", m4a: "audio/mp4", aac: "audio/aac", wav: "audio/wav", ogg: "audio/ogg", webm: kind === "video" ? "video/webm" : "audio/webm", mp4: kind === "video" ? "video/mp4" : "audio/mp4", mov: "video/quicktime", "3gp": "audio/3gpp", amr: "audio/amr" };
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    await upload(file, file.type || byExt[ext] || "", kind);
  }

  async function startRec() {
    setMsg("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunks.current = [];
      mr.ondataavailable = (ev) => { if (ev.data.size) chunks.current.push(ev.data); };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const type = mr.mimeType || "audio/webm";
        void upload(new Blob(chunks.current, { type }), type, "audio");
      };
      mr.start();
      rec.current = mr;
      setRecording(true);
    } catch {
      setMsg("Couldn't use the microphone. Allow microphone access in your browser, or upload an audio file instead.");
    }
  }
  function stopRec() { rec.current?.stop(); setRecording(false); }

  return (
    <fieldset className="rounded-2xl border border-line p-4">
      <legend className="px-2 text-sm font-medium text-fg">Video and voice-over (optional)</legend>
      <input type="hidden" name="videoUrl" value={video} />
      <input type="hidden" name="audioUrl" value={audio} />

      <p className="text-sm text-fg">Video</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <label className={`${btnCls} inline-flex cursor-pointer items-center`}>
          {video ? "Replace video" : "Add a video"}
          <input type="file" accept="video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" className="sr-only" disabled={busy} onChange={(e) => onFile(e, "video")} />
        </label>
        {video ? <button type="button" className={btnCls} onClick={() => setVideo("")}>Remove video</button> : null}
      </div>
      {video ? <video src={video} controls preload="metadata" className="mt-3 w-full max-w-md rounded-xl" /> : null}

      <p className="mt-6 text-sm text-fg">Voice-over</p>
      <p className="mt-1 text-xs text-fg-2">If you add a voice-over, readers hear it. Without one, the automatic voice reads the story.</p>
      <div className="mt-2 flex flex-wrap items-center gap-3">
        {recording ? (
          <button type="button" className={btnCls} onClick={stopRec}>■ Stop and save recording</button>
        ) : (
          <button type="button" className={btnCls} onClick={startRec} disabled={busy}>● Record voice-over</button>
        )}
        <label className={`${btnCls} inline-flex cursor-pointer items-center`}>
          Upload audio file
          <input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.amr,.3gp" className="sr-only" disabled={busy || recording} onChange={(e) => onFile(e, "audio")} />
        </label>
        {audio ? <button type="button" className={btnCls} onClick={() => setAudio("")}>Remove voice-over</button> : null}
      </div>
      {audio ? <audio src={audio} controls preload="metadata" className="mt-3 w-full max-w-md" /> : null}
      <p role="status" className="mt-3 text-sm text-fg-2">{recording ? "Recording… speak now." : msg}</p>
      <p className="mt-1 text-xs text-fg-2">Videos: MP4 or WebM. Audio and video files up to 50 MB.</p>
    </fieldset>
  );
}
