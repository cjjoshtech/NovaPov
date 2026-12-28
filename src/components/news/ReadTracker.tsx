"use client";

import { useEffect } from "react";
import { recordRead } from "@/lib/member/actions";

/** Invisible. Tells the server a signed-in reader opened this story. */
export function ReadTracker({ articleId }: { articleId: string }) {
  useEffect(() => {
    const t = setTimeout(() => { void recordRead(articleId); }, 3000);
    return () => clearTimeout(t);
  }, [articleId]);
  return null;
}
