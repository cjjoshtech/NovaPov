"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireEditor, getUser } from "@/lib/auth/session";

/** Saves a finished video into the library as a hidden draft. A person must tap Show before it appears on the site. */
export async function saveMadeVideo(title: string, url: string, description: string): Promise<{ ok: boolean; error?: string }> {
  await requireEditor();
  const t = String(title ?? "").trim().slice(0, 200);
  if (!t) return { ok: false, error: "Give the video a title." };
  if (!/^https:\/\//.test(String(url ?? "")) || url.length > 1000) return { ok: false, error: "The video address is not valid." };
  const user = await getUser();
  const supabase = await createClient();
  const { error } = await supabase.from("library_items").insert({
    kind: "video",
    title: t,
    description: String(description ?? "").trim().slice(0, 600) || null,
    media_url: url,
    is_published: false,
    created_by: user?.id ?? null,
  });
  if (error) return { ok: false, error: "Could not save it. Try again." };
  revalidatePath("/admin/library");
  return { ok: true };
}

export async function makeVoiceover(text: string): Promise<{ ok: true; base64: string } | { ok: false; error: string }> {
  await requireEditor();
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return { ok: false, error: "Voiceover is not switched on yet. Add ELEVENLABS_API_KEY in Vercel settings, then redeploy." };
  const t = String(text ?? "").trim().slice(0, 2500);
  if (!t) return { ok: false, error: "Write the voiceover script first." };
  // The first voice is the chosen one; the others are ElevenLabs' own built-in voices, which work on every plan.
  const voices = [process.env.ELEVENLABS_VOICE_ID || "J012BpZAufNmA33euqyF", "pNInz6obpgDQGcFmaJgB", "21m00Tcm4TlvDq8ikWAM"];
  let last = "ElevenLabs could not make the voiceover. Try again.";
  for (const voice of voices) {
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({ text: t, model_id: "eleven_multilingual_v2" }),
      });
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        return { ok: true, base64: buf.toString("base64") };
      }
      let detail = "";
      try {
        const j = await res.json();
        const d = j?.detail;
        detail = typeof d === "string" ? d : [d?.status, d?.message].filter(Boolean).join(": ");
      } catch { /* no details */ }
      if (res.status === 401) return { ok: false, error: `ElevenLabs refused the key (${detail || "401"}). In ElevenLabs, edit the key and switch Text to Speech to Access, or make a new key with no restrictions and update it in Vercel.` };
      if (res.status === 429) return { ok: false, error: "ElevenLabs says the credits or rate limit are used up." };
      last = `ElevenLabs said no (${res.status}${detail ? ": " + detail : ""}).`;
    } catch {
      last = "Could not reach ElevenLabs. Try again.";
    }
  }
  return { ok: false, error: last };
}
