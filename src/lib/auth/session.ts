import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export type AppRole =
  | "user"
  | "editor"
  | "content_manager"
  | "analyst"
  | "automation_manager"
  | "super_admin"
  | "owner";

/**
 * The authoritative "who is this?" check. Asks Supabase to verify the session
 * (not just reading the cookie). Memoised per request.
 */
export const getUser = cache(async () => {
  if (!getSupabaseConfig()) return null;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
});

/** Redirects to login when there is no verified user. */
export async function requireUser(nextPath = "/account") {
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(nextPath)}`);
  return user;
}

export const getProfile = cache(async () => {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("display_name, role, avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  return data
    ? { displayName: (data.display_name as string | null) ?? null, role: data.role as AppRole, avatarUrl: (data.avatar_url as string | null) ?? null }
    : null;
});

/** Roles that can write stories. Mirrors can_edit_content() in the database. */
export const EDITOR_ROLES: readonly AppRole[] = ["editor", "content_manager", "super_admin", "owner"];
/** Roles that can manage people and delete. Mirrors is_admin() in the database. */
export const ADMIN_ROLES: readonly AppRole[] = ["super_admin", "owner"];

/**
 * Admin-area gate. Anyone without a staff role gets a plain 404, so the
 * admin area doesn't even reveal that it exists. The database enforces the
 * same rules independently (Row Level Security), this is the friendly layer.
 */
export async function requireStaff() {
  const user = await requireUser("/admin");
  const profile = await getProfile();
  if (!profile || profile.role === "user") notFound();
  return { user, profile };
}

export async function requireEditor() {
  const { user, profile } = await requireStaff();
  if (!EDITOR_ROLES.includes(profile.role)) notFound();
  return { user, profile };
}

export async function requireAdmin() {
  const { user, profile } = await requireStaff();
  if (!ADMIN_ROLES.includes(profile.role)) notFound();
  return { user, profile };
}
