import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export const dynamic = "force-dynamic";

/** Simple "is the site and database up" check. Safe to share: it returns no private data. */
export async function GET() {
  const t0 = Date.now();
  let db = false;
  try {
    const client = createPublicClient();
    if (client) {
      const { error } = await client.from("categories").select("id", { head: true, count: "exact" }).limit(1);
      db = !error;
    }
  } catch {}
  return NextResponse.json({ ok: db, db, ms: Date.now() - t0, time: new Date().toISOString() }, { status: db ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
