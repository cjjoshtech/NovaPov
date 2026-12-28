import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { originFromHeaders, safeNext } from "@/lib/auth/redirect";

/**
 * Landing point for email links that use the PKCE `?code=` flow.
 * Note: this only works in the same browser that started the request.
 * /auth/confirm (token hash) works from any browser and is what the email
 * templates in SETUP-SUPABASE.md use.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = originFromHeaders(request.headers, request.url);
  // Appwrite password-reset links arrive with ?userId=…&secret=…
  const userId = searchParams.get("userId");
  const secret = searchParams.get("secret");
  const code = searchParams.get("code") ?? (userId && secret ? `rec:${userId}:${secret}` : null);
  const next = safeNext(searchParams.get("next"));

  if (code && getSupabaseConfig()) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, origin));
  }

  return NextResponse.redirect(new URL("/login?error=link", origin));
}
