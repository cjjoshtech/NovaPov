export type SupabaseConfig = { url: string; key: string };

/**
 * NovaPov now runs on Appwrite. The site keeps the old "Supabase" helper names so the
 * rest of the code did not have to change: `url` is the site's own address (files are
 * served from <site>/storage/v1/object/public/...), `key` is a placeholder.
 */
export function getSupabaseConfig(): SupabaseConfig | null {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.novapov.com").trim().replace(/\/$/, "");
  return { url, key: "appwrite" };
}

/** Session cookie settings: HttpOnly so page scripts can never read the login token. */
export const AUTH_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};
