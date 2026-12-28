import { randomBytes } from "node:crypto";
import { SITE_URL } from "@/lib/site";
import { createPublicClient } from "@/lib/supabase/public";
import { newsletterFrom, newsletterFooter, sendEmail } from "@/lib/newsletter/mailer";

export type SubscribeResult = { ok: boolean; status: number; message: string };

/** Starts a newsletter subscription. Double opt-in: a confirmation email is sent first. */
export async function startNewsletterSubscription(rawEmail: string, origin: string): Promise<SubscribeResult> {
  const db = createPublicClient();
  if (!db) return { ok: false, status: 503, message: "Newsletter isn't available right now." };

  const email = rawEmail.trim().toLowerCase();
  const confirmToken = randomBytes(24).toString("hex");
  const unsubscribeToken = randomBytes(24).toString("hex");

  const { data: state, error } = await db.rpc("newsletter_subscribe", { p_email: email, p_confirm: confirmToken, p_unsub: unsubscribeToken });
  if (!error && state === "already") {
    return { ok: true, status: 200, message: "You're already subscribed." };
  }
  if (error) return { ok: false, status: 500, message: "We couldn't save that. Try again." };

  const base = SITE_URL ?? origin;
  const confirmUrl = `${base}/api/newsletter/confirm?token=${confirmToken}`;
  const unsubscribeUrl = `${base}/api/newsletter/unsubscribe?token=${unsubscribeToken}`;
  const from = newsletterFrom();
  if (from) {
    await sendEmail(
      email,
      "Confirm your NovaPov subscription",
      `<p>Confirm your subscription:</p><p><a href="${confirmUrl}">Confirm</a></p>${newsletterFooter(unsubscribeUrl)}`,
    );
  }
  return {
    ok: true,
    status: 200,
    message: from ? "Check your email to confirm." : "Saved. Confirmation email will be enabled once email is connected.",
  };
}
