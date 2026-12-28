import { NextResponse, type NextRequest } from "next/server";
import { decodeSession, SESSION_COOKIE } from "@/shim/session-cookie";

/**
 * Optimistic "who is this" for the proxy: reads the session cookie without a network call.
 * Pages and actions still verify the session on the server (see lib/auth/session).
 */
export async function updateSession(request: NextRequest) {
  const response = NextResponse.next({ request });
  const s = decodeSession(request.cookies.get(SESSION_COOKIE)?.value);
  return { response, userId: s?.u ?? null };
}
