import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/auth/session";
import { getPublishedArticle } from "@/lib/news/queries";
import { SITE_URL } from "@/lib/site";
import { newsletterFooter, sendEmail } from "@/lib/newsletter/mailer";

/** Instant breaking-news email. Admin-only; also called after an admin publishes breaking. */
export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ ok: false }, { status: 404 });
  }
  const body = await request.json().catch(() => ({}));
  const parsed = z.object({ slug: z.string().min(1).max(200) }).safeParse(body);
  if (!parsed.success) return NextResponse.json({ ok: false }, { status: 400 });

  const article = await getPublishedArticle(parsed.data.slug);
  if (!article) return NextResponse.json({ ok: false }, { status: 404 });

  const db = await createClient();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  const base = SITE_URL ?? new URL(request.url).origin;
  const { data: subs } = await db.from("newsletter_subscribers").select("email, unsubscribe_token").eq("status", "active").limit(5000);

  let sent = 0;
  for (const sub of (subs ?? []) as { email: string; unsubscribe_token: string | null }[]) {
    const unsub = sub.unsubscribe_token ? `${base}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}` : `${base}/`;
    const res = await sendEmail(
      sub.email,
      `Breaking: ${article.title}`,
      `<h1>${article.title}</h1>${article.summary ? `<p>${article.summary}</p>` : ""}<p><a href="${base}/news/${article.slug}">Read the story</a></p>${newsletterFooter(unsub)}`,
    );
    if (res.ok) sent += 1;
  }
  return NextResponse.json({ ok: true, sent });
}
