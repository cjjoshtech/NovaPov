import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { originFromHeaders } from "@/lib/auth/redirect";

const PROTECTED_PREFIXES = ["/account", "/admin"];

function isProtected(pathname: string) {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export async function proxy(request: NextRequest) {
  const { response, userId } = await updateSession(request);

  if (!userId && isProtected(request.nextUrl.pathname)) {
    const origin = originFromHeaders(request.headers, request.url);
    const url = new URL(`/login?next=${encodeURIComponent(request.nextUrl.pathname)}`, origin);
    const redirect = NextResponse.redirect(url);
    // Keep any cookie changes (for example clearing a dead session).
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }

  return response;
}

// Only auth-related routes. The landing page and public pages never run this,
// so they stay static and fast.
export const config = {
  matcher: [
    "/account/:path*",
    "/admin/:path*",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
  ],
};
