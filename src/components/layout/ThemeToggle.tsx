"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/ui/Icons";
import "./theme-light.css";

const subscribe = (cb: () => void) => {
  window.addEventListener("novapov-theme", cb);
  return () => window.removeEventListener("novapov-theme", cb);
};

export function ThemeToggle() {
  const theme = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme ?? "dark",
    () => "dark",
  );
  const light = theme === "light";
  return (
    <button
      type="button"
      aria-label={light ? "Switch to dark mode" : "Switch to light mode"}
      onClick={() => {
        const next = light ? "dark" : "light";
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("novapov-theme", next);
        } catch {
          /* ignore */
        }
        window.dispatchEvent(new Event("novapov-theme"));
      }}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line text-fg-2 transition-colors hover:text-fg"
    >
      {light ? <MoonIcon className="h-5 w-5" /> : <SunIcon className="h-5 w-5" />}
    </button>
  );
}
