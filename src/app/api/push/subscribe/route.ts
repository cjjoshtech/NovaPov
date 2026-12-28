import { NextResponse } from "next/server";
import { z } from "zod";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { createPublicClient } from "@/lib/supabase/public";

const schema = z.object({
  endpoint: z.string().url().max(2000),
  keys: z.object({ p256dh: z.string().max(500).optional(), auth: z.string().max(500).optional() }).partial().optional(),
});

export async function POST(request: Request) {
  if (!rateLimit(`push:${clientKey(request)}`, 20, 3600_000)) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }
  const db = createPublicClient();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });
  const { error } = await db.from("push_subscriptions").upsert(
    {
      endpoint: parsed.data.endpoint,
      p256dh: parsed.data.keys?.p256dh ?? null,
      auth: parsed.data.keys?.auth ?? null,
    },
    { onConflict: "endpoint" },
  );
  if (error) return NextResponse.json({ ok: false }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const db = createPublicClient();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  const body = await request.json().catch(() => null);
  const endpoint = typeof body?.endpoint === "string" ? body.endpoint : null;
  if (!endpoint) return NextResponse.json({ ok: false }, { status: 400 });
  await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
  return NextResponse.json({ ok: true });
}
