import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

/** Public: count one anonymous visit. No IP address, name or email is stored: only a random id made by the browser, and the page path. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { v?: string; p?: string; s?: string; e?: boolean } | null;
  if (!body?.v || !body.p || !/^[A-Za-z0-9-]{16,64}$/.test(body.v) || !body.p.startsWith("/") || body.p.length > 200) return NextResponse.json({ ok: false }, { status: 400 });
  const db = createPublicClient();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  await db.rpc("record_ping", { p_visitor: body.v, p_path: body.p.split("?")[0], p_source: typeof body.s === "string" ? body.s.slice(0, 20) : null, p_entry: body.e === true });
  return NextResponse.json({ ok: true }, { headers: { "cache-control": "no-store" } });
}
