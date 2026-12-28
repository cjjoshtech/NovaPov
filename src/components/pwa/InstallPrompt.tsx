"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DownloadIcon } from "@/components/ui/Icons";

type BeforeInstallPrompt = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};


// Shared install state (the browser fires the install event once per page).
let deferred: BeforeInstallPrompt | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPrompt;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    emit();
  });
}
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
};
const useDeferred = () => useSyncExternalStore(subscribe, () => deferred, () => null);
const useStandalone = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true, () => true);

/** "Get the app" block at the bottom of the site: how to install, for Android and iPhone. */
export function InstallSection() {
  const standalone = useStandalone();
  const ev = useDeferred();
  if (standalone) return null;

  async function install() {
    if (!ev) return;
    await ev.prompt();
    await ev.userChoice.catch(() => undefined);
    deferred = null;
    emit();
  }

  return (
    <section aria-label="Get the app" className="border-t border-line">
      <div className="container-np py-8">
        <p className="text-lg font-semibold text-fg">Get the NovaPov app</p>
        <p className="mt-1 text-sm text-fg-2">Faster stories and breaking-news alerts on your phone. Free, and it takes a few seconds.</p>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="font-medium text-fg">Android (Chrome)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-fg-2">
              <li>Open this site in Chrome.</li>
              <li>Tap the three dots at the top right.</li>
              <li>Tap “Install app” or “Add to Home screen”, then “Install”.</li>
              <li>Open NovaPov from your home screen and turn on alerts in Account.</li>
            </ol>
            {ev ? (
              <button type="button" onClick={install} className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 text-sm font-medium text-white hover:bg-accent-2">
                <DownloadIcon className="h-4 w-4" />
                Install now
              </button>
            ) : null}
          </div>
          <div className="rounded-2xl border border-line bg-card p-4">
            <p className="font-medium text-fg">iPhone (Safari)</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm leading-6 text-fg-2">
              <li>Open this site in Safari.</li>
              <li>Tap the Share button (square with an arrow).</li>
              <li>Tap “Add to Home Screen”, then “Add”.</li>
              <li>Open NovaPov from your Home Screen. iPhone allows alerts only after this step.</li>
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);
  return null;
}
