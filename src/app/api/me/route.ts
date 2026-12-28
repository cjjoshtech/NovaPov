import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getProfile, getUser } from "@/lib/auth/session";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { SESSION_COOKIE } from "@/shim/session-cookie";

const NO_STORE = { "Cache-Control": "private, no-store" };
const ANON = { signedIn: false, displayName: null, email: null, role: "user", avatarUrl: null } as const;

/**
 * Who is signed in, for the header. Kept out of the page layout so public
 * pages stay cacheable and fast; the header asks this after the page loads.
 */
export async function GET() {
  if (!getSupabaseConfig()) return NextResponse.json(ANON, { headers: NO_STORE });
  const jar = await cookies();
  // No login cookie at all: answer without calling Supabase.
  if (!jar.getAll().some((c) => c.name === SESSION_COOKIE)) return NextResponse.json(ANON, { headers: NO_STORE });
  const user = await getUser();
  if (!user) return NextResponse.json(ANON, { headers: NO_STORE });
  const profile = await getProfile();
  return NextResponse.json(
    { signedIn: true, displayName: profile?.displayName ?? null, email: user.email ?? null, role: profile?.role ?? "user", avatarUrl: profile?.avatarUrl ?? null },
    { headers: NO_STORE },
  );
}
