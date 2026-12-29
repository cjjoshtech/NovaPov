import "server-only";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";

/** "Wisdom Nkedinma" -> "wisdom-nkedinma", the form creator handles take. */
const toHandle = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

/**
 * The creator handle for a story's byline, or null. A byline is only linked when a creator page with
 * that handle exists AND its display name matches the byline, so "NovaPov Desk" or a name that only
 * looks similar never links to the wrong person.
 */
async function findBylineHandle(authorName: string): Promise<string | null> {
  const handle = toHandle(authorName);
  if (!handle) return null;
  const db = createPublicClient();
  if (!db) return null;
  const { data, error } = await db.rpc("get_creator", { p_handle: handle });
  if (error) return null;
  const row = ((data ?? []) as { handle: string; display_name: string | null }[])[0];
  if (!row) return null;
  const same = (row.display_name ?? "").trim().toLowerCase() === authorName.trim().toLowerCase();
  return same ? row.handle : null;
}

export const getBylineHandle = unstable_cache(findBylineHandle, ["np-byline-handle-v1"], { revalidate: 600 });
