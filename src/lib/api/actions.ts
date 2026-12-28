"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";
import type { TokenState } from "@/lib/api/state";
import { SCOPES } from "@/lib/api/scopes";

const SCOPE_IDS: string[] = SCOPES.map((s) => s.id);

function readScopes(formData: FormData) {
  return formData.getAll("scopes").map(String).filter((s) => SCOPE_IDS.includes(s));
}
function readDays(formData: FormData) {
  const d = Number(formData.get("days"));
  return Number.isFinite(d) && d > 0 ? Math.min(Math.floor(d), 365) : null;
}

export async function createApiToken(_prev: TokenState, formData: FormData): Promise<TokenState> {
  await requireAdmin();
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  if (!name) return { status: "error", message: "Give the token a name, for example Muse." };
  const scopes = readScopes(formData);
  if (!scopes.length) return { status: "error", message: "Tick at least one permission." };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_create_api_token", { p_name: name, p_scopes: scopes, p_days: readDays(formData) });
  const token = (data as { token?: string } | null)?.token;
  if (error || !token) return { status: "error", message: (error?.message ?? "Could not create the token.").slice(0, 200) };
  revalidatePath("/admin/api-access");
  return { status: "ok", token, message: "Copy it now and send it to the person who needs it. It will never be shown again." };
}

export async function updateApiToken(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const scopes = readScopes(formData);
  if (!/^[0-9a-f-]{36}$/i.test(id) || !name || !scopes.length) return;
  const supabase = await createClient();
  await supabase.rpc("admin_update_api_token", { p_id: id, p_name: name, p_scopes: scopes, p_days: readDays(formData) });
  revalidatePath("/admin/api-access");
}

export async function revokeApiToken(formData: FormData): Promise<void> {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const supabase = await createClient();
  await supabase.rpc("admin_revoke_api_token", { p_id: id });
  revalidatePath("/admin/api-access");
}
