import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getUser } from "@/lib/auth/session";

const NO_STORE = { "Cache-Control": "private, no-store" };

/** Which stories the signed-in person has saved (so cached story pages can show it). */
export async function GET() {
  if (!getSupabaseConfig()) return NextResponse.json({ signedIn: false, ids: [] }, { headers: NO_STORE });
  const user = await getUser();
  if (!user) return NextResponse.json({ signedIn: false, ids: [] }, { headers: NO_STORE });

  const supabase = await createClient();
  const { data } = await supabase.from("bookmarks").select("article_id").eq("user_id", user.id);
  return NextResponse.json(
    { signedIn: true, ids: (data ?? []).map((row) => row.article_id as string) },
    { headers: NO_STORE },
  );
}
