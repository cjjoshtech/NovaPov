import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
const UUID = /^[0-9a-f-]{36}$/i;

/** Like counts for the comments on a story, plus whether the current reader has liked each one. */
export async function GET(req: Request) {
  const ids = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter((x) => UUID.test(x)).slice(0, 200);
  if (ids.length === 0) return NextResponse.json({ signedIn: false, items: [] });
  try {
    const supabase = await createClient();
    const [{ data: auth }, { data }] = await Promise.all([supabase.auth.getUser(), supabase.rpc("comment_likes_info", { p_ids: ids })]);
    return NextResponse.json({ signedIn: Boolean(auth.user), items: data ?? [] }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ signedIn: false, items: [] });
  }
}
