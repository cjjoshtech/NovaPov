"use client";

import { useEffect, useState } from "react";
import { BellIcon } from "@/components/ui/Icons";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob(base64.replace(/-/g, "+").replace(/_/g, "/") + padding);
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

type State = "loading" | "on" | "off" | "blocked" | "unsupported" | "error";

/** On/off switch for news alerts on this device. */
export function PushButton({ vapidKey }: { vapidKey: string | undefined }) {
  const [state, setState] = useState<State>("loading");

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        if (alive) setState("unsupported");
        return;
      }
      if (Notification.permission === "denied") {
        if (alive) setState("blocked");
        return;
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        if (alive) setState(sub && Notification.permission === "granted" ? "on" : "off");
      } catch {
        if (alive) setState("off");
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (!vapidKey) return null;

  async function turnOn() {
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "blocked" : "off");
        return;
      }
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(vapidKey as string) }));
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(sub.toJSON()),
      });
      setState(res.ok ? "on" : "error");
    } catch {
      setState("error");
    }
  }

  async function turnOff() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: sub.endpoint }),
        }).catch(() => undefined);
        await sub.unsubscribe();
      }
      setState("off");
    } catch {
      setState("error");
    }
  }

  if (state === "loading") return null;
  if (state === "unsupported") {
    return <p className="text-sm text-fg-2">Alerts aren&apos;t available in this browser. On iPhone, add NovaPov to your Home Screen first.</p>;
  }
  if (state === "blocked") {
    return <p className="text-sm text-fg-2">Alerts are blocked for this site. Allow notifications for NovaPov in your browser or phone settings, then come back.</p>;
  }

  const on = state === "on";
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-fg">
          <BellIcon className="h-5 w-5" /> News alerts
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label="News alerts"
          onClick={on ? turnOff : turnOn}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border border-line transition-colors ${on ? "bg-accent" : "bg-elevated"}`}
        >
          <span className={`inline-block h-5 w-5 rounded-full bg-white transition-transform ${on ? "translate-x-6" : "translate-x-1"}`} />
        </button>
      </div>
      <p className="mt-2 text-xs text-fg-2">{on ? "On for this device." : "Off. Turn on to get breaking news on this device."}</p>
      {state === "error" ? <p role="alert" className="mt-2 text-sm text-red-300">Couldn&apos;t change this. Try again.</p> : null}
    </div>
  );
}
