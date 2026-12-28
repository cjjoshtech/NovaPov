import { NextResponse } from "next/server";
import { getProfile } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** Admin-only alerts (new creator applications, creator stories waiting for review). */
export async function GET() {
  const profile = await getProfile();
  if (!profile || (profile.role !== "owner" && profile.role !== "super_admin")) return NextResponse.json({ admin: false });
  const supabase = await createClient();
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const { data } = await supabase.from("admin_alerts").select("id, message, link, created_at").gt("created_at", since).order("created_at", { ascending: false }).limit(10);
  return NextResponse.json({ admin: true, items: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
}
