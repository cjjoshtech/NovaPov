import "server-only";
import { cookies } from "next/headers";
import { createAppClient, cookieOptions } from "@/shim/client";

/**
 * Client for Server Components, Server Actions and Route Handlers, acting as the
 * signed-in person (if any). Create a new one per request.
 */
export async function createClient() {
  const store = await cookies();
  return createAppClient({
    get: (name) => store.get(name)?.value,
    set: (name, value, maxAge) => {
      try {
        store.set(name, value, cookieOptions(maxAge));
      } catch {
        // Server Components cannot set cookies; actions and routes can.
      }
    },
  });
}
