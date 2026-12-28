/** One shared check of "who is signed in" per page load, so the page does not ask the server several times. */
type Status = { uid?: string; state?: "none" | "applied" | "creator"; newAccount?: boolean; staff?: boolean };
let pending: Promise<Status> | null = null;
let at = 0;

export function fetchCreatorStatus(): Promise<{ json: () => Promise<Status> }> {
  if (!pending || Date.now() - at > 8000) {
    at = Date.now();
    pending = fetch("/api/creator-status", { cache: "no-store" }).then((r) => r.json() as Promise<Status>);
  }
  return pending.then((d) => ({ json: async () => d }));
}
