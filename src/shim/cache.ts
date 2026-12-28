/**
 * Small in-memory stand-in for next/cache's unstable_cache. It runs inside the request
 * (so the Appwrite request key is available) and keeps results for `revalidate` seconds.
 */
type Entry = { at: number; v: unknown };
const store = new Map<string, Entry>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function memo<F extends (...args: any[]) => Promise<any>>(fn: F, keyParts: string[], opts: { revalidate?: number } = {}): F {
  const ttl = (opts.revalidate ?? 60) * 1000;
  return (async (...args: Parameters<F>) => {
    const key = keyParts.join("|") + "|" + JSON.stringify(args);
    const hit = store.get(key);
    if (hit && Date.now() - hit.at < ttl) return hit.v;
    const v = await fn(...args);
    const empty = v === null || v === undefined || (Array.isArray(v) && v.length === 0);
    if (!empty) store.set(key, { at: Date.now(), v });
    return v;
  }) as F;
}
