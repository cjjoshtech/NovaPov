/** Session cookie helpers that are safe to use in the proxy (no Node-only imports). */
export const SESSION_COOKIE = "np-session";
export function decodeSession(v: string | undefined): { u: string; s: string } | null {
  if (!v) return null;
  try {
    const b64 = v.replace(/-/g, "+").replace(/_/g, "/");
    const o = JSON.parse(atob(b64 + "===".slice((b64.length + 3) % 4)));
    return typeof o?.u === "string" && typeof o?.s === "string" ? o : null;
  } catch {
    return null;
  }
}

export const RECOVERY_COOKIE = "np-recovery";
