"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getUser } from "@/lib/auth/session";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 2 * 1024 * 1024;

export async function createAvatarUploadUrl(contentType: string, size: number) {
  const config = getSupabaseConfig();
  const user = await getUser();
  if (!config || !user) return { ok: false as const, error: "Please log in again." };
  const ext = TYPES[contentType];
  if (!ext) return { ok: false as const, error: "Use a JPG, PNG or WebP image." };
  if (!Number.isFinite(size) || size <= 0 || size > MAX_BYTES) return { ok: false as const, error: "The photo must be 2 MB or smaller." };
  const path = `${user.id}/${randomUUID()}.${ext}`;
  const supabase = await createClient();
  const { data, error } = await supabase.storage.from("avatars").createSignedUploadUrl(path);
  if (error || !data) return { ok: false as const, error: "Couldn't start the upload. Please try again." };
  return { ok: true as const, path, token: data.token, publicUrl: `${config.url}/storage/v1/object/public/avatars/${path}` };
}

export async function saveAvatar(publicUrl: string | null) {
  const config = getSupabaseConfig();
  const user = await getUser();
  if (!config || !user) return { ok: false as const };
  if (publicUrl && !publicUrl.startsWith(`${config.url}/storage/v1/object/public/avatars/${user.id}/`)) return { ok: false as const };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ avatar_url: publicUrl }).eq("id", user.id);
  revalidatePath("/account");
  return { ok: !error };
}
