/**
 * Only allows same-site relative paths for post-login redirects, so a crafted
 * `?next=` link can never send someone to another website.
 */
export function safeNext(
  value: string | string[] | null | undefined,
  fallback = "/account",
): string {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (typeof candidate !== "string" || candidate.length === 0) return fallback;
  if (!candidate.startsWith("/") || candidate.startsWith("//")) return fallback;
  if (candidate.includes("\\") || /\p{Cc}/u.test(candidate)) return fallback;
  return candidate;
}

export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * The public origin (scheme + host) this request arrived on. Redirects after
 * an email link must stay on the same host, otherwise the new session cookie
 * (which belongs to that host) would be left behind. `request.url` is not
 * reliable for this behind a proxy or load balancer, so use the headers.
 */
export function originFromHeaders(headers: Headers, fallbackUrl: string): string {
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!host || !/^[a-z0-9.-]+(:\d{1,5})?$/i.test(host)) return new URL(fallbackUrl).origin;

  const forwardedProto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const isLocal = /^(localhost|127\.0\.0\.1)(:|$)/i.test(host);
  const proto = forwardedProto === "http" || forwardedProto === "https" ? forwardedProto : isLocal ? "http" : "https";
  return `${proto}://${host}`;
}
