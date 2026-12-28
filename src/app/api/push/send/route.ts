import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { sendPushToAll } from "@/lib/push/send";

export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const body = await request.json().catch(() => ({}));
  const parsed = z.object({ title: z.string().max(200).optional() }).safeParse(body);
  void parsed;
  const supabase = await createClient();
  const { data } = await supabase.from("push_subscriptions").select("id, endpoint").limit(5000);
  const result = await sendPushToAll((data ?? []) as { id: string; endpoint: string }[]);
  if (!result.configured) return NextResponse.json({ ok: false, reason: "Push is not configured. Set VAPID keys." }, { status: 503 });
  if (result.removed > 0 && "dead" in result) {
    await supabase.from("push_subscriptions").delete().in("id", (result.dead as string[]).slice(0, 500));
  }
  return NextResponse.json({ ok: true, sent: result.sent, removed: result.removed });
}
