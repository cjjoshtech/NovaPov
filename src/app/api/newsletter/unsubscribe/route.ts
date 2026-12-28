import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token");
  const db = createPublicClient();
  if (!token || !db) return NextResponse.json({ ok: false }, { status: 400 });
  const { data: ok } = await db.rpc("newsletter_unsubscribe", { p_token: token });
  if (!ok) return NextResponse.json({ ok: false, message: "That link is invalid or expired." }, { status: 404 });
  return NextResponse.redirect(new URL("/newsletter/unsubscribed", request.url));
}
