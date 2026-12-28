import "server-only";
import { memo as unstable_cache } from "@/shim/cache";
import { createPublicClient } from "@/lib/supabase/public";

export const SIZES = ["normal", "large", "xlarge"] as const;
export type Size = (typeof SIZES)[number];
export const HEADLINE_SIZES = SIZES;
export type HeadlineSize = Size;
export const DEFAULT_HEADLINE: Size = "large";

export type SizeSettings = { headline: Size; body: Size; caption: Size };
const DEFAULTS: SizeSettings = { headline: DEFAULT_HEADLINE, body: "normal", caption: "normal" };

const pick = (v: unknown, fallback: Size): Size => ((SIZES as readonly string[]).includes(String(v)) ? (v as Size) : fallback);

/** Headline, body-text and caption sizes chosen in Admin > Settings. */
async function loadSizeSettings(): Promise<SizeSettings> {
  try {
    const db = createPublicClient();
    if (!db) return DEFAULTS;
    const { data } = await db.from("site_settings").select("key, value").in("key", ["headline_size", "body_size", "caption_size"]);
    const map = new Map((data ?? []).map((r: { key: string; value: unknown }) => [r.key, r.value]));
    return {
      headline: pick(map.get("headline_size"), DEFAULTS.headline),
      body: pick(map.get("body_size"), DEFAULTS.body),
      caption: pick(map.get("caption_size"), DEFAULTS.caption),
    };
  } catch {
    return DEFAULTS;
  }
}

export const getSizeSettings = unstable_cache(loadSizeSettings, ["np-sizes-v1"], { revalidate: 120 });

export async function getHeadlineSize(): Promise<Size> {
  return (await getSizeSettings()).headline;
}

export type NavSize = "small" | "medium" | "large";
/** Navigation bar text size chosen in Admin > Settings (default: small). */
export async function getNavSize(): Promise<NavSize> {
  try {
    const db = createPublicClient();
    if (!db) return "small";
    const { data } = await db.from("site_settings").select("value").eq("key", "nav_size").maybeSingle();
    const v = String((data as { value: unknown } | null)?.value ?? "small");
    return v === "medium" || v === "large" ? v : "small";
  } catch {
    return "small";
  }
}

/** Read-aloud button on stories: on by default, switch off in Admin > Settings. */
export async function getListenEnabled(): Promise<boolean> {
  try {
    const db = createPublicClient();
    if (!db) return true;
    const { data } = await db.from("site_settings").select("value").eq("key", "listen_enabled").maybeSingle();
    return String((data as { value: unknown } | null)?.value ?? "on") !== "off";
  } catch {
    return true;
  }
}
