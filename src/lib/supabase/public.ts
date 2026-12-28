import "server-only";
import { createAnonClient } from "@/shim/client";

/**
 * Client for PUBLIC reads (published stories, categories). It carries no login,
 * and the row rules limit it to what the public may see.
 */
export function createPublicClient() {
  return createAnonClient();
}
