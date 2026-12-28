import { NextResponse } from "next/server";
import { createPublicClient } from "@/lib/supabase/public";
import { getPublishedArticles, getWeeklyRecap } from "@/lib/news/queries";
import { SITE_URL } from "@/lib/site";
import { newsletterFooter, sendEmail } from "@/lib/newsletter/mailer";

/** Daily digest (add &kind=weekly for the Recap of the Week). Call from a scheduler with ?secret=NEWSLETTER_CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.NEWSLETTER_CRON_SECRET?.trim();
  const provided = new URL(request.url).searchParams.get("secret");
  if (!secret || provided !== secret) return NextResponse.json({ ok: false }, { status: 404 });

  const db = createPublicClient();
  if (!db) return NextResponse.json({ ok: false }, { status: 503 });
  const result = await getPublishedArticles({ page: 1 });
  const weekly = new URL(request.url).searchParams.get("kind") === "weekly";
  const top = weekly ? await getWeeklyRecap(8) : result.articles.slice(0, 5);
  if (top.length === 0) return NextResponse.json({ ok: true, sent: 0 });

  const base = SITE_URL ?? new URL(request.url).origin;
  const list = top.map((a) => `<li><a href="${base}/news/${a.slug}">${a.title}</a>${a.summary ? `<br>${a.summary}` : ""}</li>`).join("");
  const { data: subs } = await db.rpc("newsletter_digest_recipients", { p_secret: secret });

  let sent = 0;
  for (const sub of (subs ?? []) as { email: string; unsubscribe_token: string | null }[]) {
    const unsub = sub.unsubscribe_token ? `${base}/api/newsletter/unsubscribe?token=${sub.unsubscribe_token}` : `${base}/`;
    const res = await sendEmail(sub.email, weekly ? "NovaPov: Recap of the week" : "NovaPov daily digest", `<h1>${weekly ? "Recap of the week" : "Top stories"}</h1><ul>${list}</ul>${newsletterFooter(unsub)}`);
    if (res.ok) sent += 1;
  }
  return NextResponse.json({ ok: true, sent });
}
