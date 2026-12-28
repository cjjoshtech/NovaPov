import "server-only";
import { getVapidKeys, signVapidJwt } from "@/lib/push/vapid";

export type PushSubscriptionRow = { id: string; endpoint: string };

/**
 * Sends a no-payload push to every subscription. The service worker then
 * fetches the latest headline itself, so no message encryption is needed.
 * Dead endpoints (404/410) are reported back for removal.
 */
export async function sendPushToAll(subscriptions: PushSubscriptionRow[]) {
  const keys = getVapidKeys();
  if (!keys) return { sent: 0, removed: 0, configured: false as const };
  let sent = 0;
  const dead: string[] = [];
  await Promise.all(
    subscriptions.map(async (sub) => {
      try {
        const audience = new URL(sub.endpoint).origin;
        const jwt = signVapidJwt(audience);
        const res = await fetch(sub.endpoint, {
          method: "POST",
          headers: {
            Authorization: `vapid t=${jwt}, k=${keys.publicKey}`,
            TTL: "86400",
            Urgency: "high",
          },
        });
        if (res.status === 404 || res.status === 410) dead.push(sub.id);
        else if (res.ok) sent += 1;
      } catch {
        /* one bad endpoint must not stop the rest */
      }
    }),
  );
  return { sent, removed: dead.length, dead, configured: true as const };
}
