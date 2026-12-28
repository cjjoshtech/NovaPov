"use client";

import { useEffect } from "react";

export const TEXT_SIZE_KEY = "novapov-text-size";
export const SIZES: Record<string, string> = { small: "93%", default: "100%", large: "112%" };

/** Applies the reader's saved text size on every page. */
export function PrefsApplier() {
  useEffect(() => {
    try {
      const s = localStorage.getItem(TEXT_SIZE_KEY) ?? "default";
      document.documentElement.style.fontSize = SIZES[s] ?? "100%";
    } catch {}
  }, []);
  return null;
}
