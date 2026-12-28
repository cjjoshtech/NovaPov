import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

/** Public: record an impression/click. The database ignores events for ads that are not currently servable. */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { id?: string; kind?: string } | null;
  if (!body?.id || !/^[0-9a-f-]{36}$/.test(body.id) || (body.kind !== "impression" && body.kind !== "click")) return NextResponse.json({ ok: false }, { status: 400 });
  const db = createPublicClient();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  await db.rpc("ad_record_event", { p_campaign: body.id, p_kind: body.kind });
  return NextResponse.json({ ok: true });
}

/** Public: the currently servable ad for a placement (never cached, so pausing an ad takes effect at once). */
export async function GET(req: Request) {
  const placement = new URL(req.url).searchParams.get("placement") ?? "";
  const db = createPublicClient();
  if (!db || !/^[a-z0-9-]{2,40}$/.test(placement)) return NextResponse.json({ ad: null }, { headers: { "cache-control": "no-store" } });
  const { data: pl } = await db.from("ad_placements").select("id").eq("slug", placement).eq("is_active", true).maybeSingle();
  if (!pl) return NextResponse.json({ ad: null }, { headers: { "cache-control": "no-store" } });
  const { data } = await db.from("ad_campaigns").select("id,headline,body,target_url,sponsored_label,media_type,media_url,show_every_minutes,max_per_visit").eq("placement_id", pl.id).limit(1); // RLS: servable only
  return NextResponse.json({ ad: data?.[0] ?? null }, { headers: { "cache-control": "no-store" } });
}