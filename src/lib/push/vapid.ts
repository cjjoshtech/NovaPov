import { createPrivateKey, createSign } from "node:crypto";

function base64UrlDecode(input: string) {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (input.length % 4)) % 4);
  return Buffer.from(padded, "base64");
}

function base64UrlEncode(buf: Buffer) {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function getVapidKeys() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!publicKey || !privateKey || !subject) return null;
  return { publicKey, privateKey, subject };
}

/** Signs a VAPID JWT for one push-service audience (the endpoint origin). */
export function signVapidJwt(audience: string, expiresInSeconds = 12 * 3600) {
  const keys = getVapidKeys();
  if (!keys) throw new Error("Push is not configured.");
  const pub = base64UrlDecode(keys.publicKey);
  if (pub.length !== 65 || pub[0] !== 0x04) throw new Error("Bad VAPID public key.");
  const x = base64UrlEncode(pub.subarray(1, 33));
  const y = base64UrlEncode(pub.subarray(33, 65));
  const d = base64UrlEncode(base64UrlDecode(keys.privateKey));

  const header = base64UrlEncode(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const now = Math.floor(Date.now() / 1000);
  const payload = base64UrlEncode(
    Buffer.from(JSON.stringify({ aud: audience, exp: now + expiresInSeconds, sub: keys.subject })),
  );
  const privateKey = createPrivateKey({ key: { kty: "ec" as const, crv: "P-256" as const, x, y, d }, format: "jwk" });
  const signer = createSign("SHA256");
  signer.update(`${header}.${payload}`);
  signer.end();
  const signature = signer.sign({ key: privateKey, dsaEncoding: "ieee-p1363" });
  return `${header}.${payload}.${base64UrlEncode(signature)}`;
}
