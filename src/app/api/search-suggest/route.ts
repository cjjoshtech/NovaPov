import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/** Suggestions while typing in search: matching story titles and topics. Tolerates small typos. */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  if (q.length < 2) return NextResponse.json({ items: [] });
  try {
    const db = createPublicClient();
    if (!db) return NextResponse.json({ items: [] });
    const { data } = await db.rpc("search_suggest", { p_q: q });
    return NextResponse.json({ items: data ?? [] }, { headers: { "Cache-Control": "public, max-age=30, s-maxage=30" } });
  } catch {
    return NextResponse.json({ items: [] });
  }
}
