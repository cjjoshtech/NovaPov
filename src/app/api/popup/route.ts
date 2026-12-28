import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/** The one active pop-up (if any) chosen in Admin > Pop-ups. */
export async function GET() {
  try {
    const s = await createClient();
    const { data: u } = await s.auth.getUser();
    if (u.user) return NextResponse.json({ popup: null }, { headers: { "Cache-Control": "no-store" } }); // signed in: never show
  } catch {
    /* anonymous */
  }
  const db = createPublicClient();
  if (!db) return NextResponse.json({ popup: null });
  const { data } = await db
    .from("popups")
    .select("id, title, message, button_label, button_url, interval_minutes")
    .eq("active", true)
    .order("created_at", { ascending: false })
    .limit(1);
  return NextResponse.json({ popup: data?.[0] ?? null }, { headers: { "Cache-Control": "no-store" } });
}
