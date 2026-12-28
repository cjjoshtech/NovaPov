import { NextResponse } from "next/server";
import { z } from "zod";
import { clientKey, rateLimit } from "@/lib/ratelimit";
import { startNewsletterSubscription } from "@/lib/newsletter/subscribe";

const schema = z.object({ email: z.email().max(254) });

export async function POST(request: Request) {
  if (!rateLimit(`newsletter:${clientKey(request)}`, 5, 3600_000)) {
    return NextResponse.json({ ok: false, message: "Too many attempts. Try again later." }, { status: 429 });
  }
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false, message: "That email address doesn't look right." }, { status: 400 });

  const result = await startNewsletterSubscription(parsed.data.email, new URL(request.url).origin);
  return NextResponse.json({ ok: result.ok, message: result.message }, { status: result.status });
}
