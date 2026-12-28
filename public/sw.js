/* NovaPov service worker: offline page + cache of recently read stories. */
const CACHE = "novapov-v3";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(["/", "/offline", "/icons/icon-192.png"])).catch(() => undefined),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Home page opens at once from the saved copy; the fresh copy is fetched behind it.
  if (url.pathname === "/" && request.mode === "navigate") {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match("/");
        const fresh = fetch(request)
          .then((res) => {
            if (res.ok) cache.put("/", res.clone());
            return res;
          })
          .catch(() => null);
        if (cached) {
          fresh.catch(() => undefined);
          return cached;
        }
        return (await fresh) || (await cache.match("/offline")) || Response.error();
      }),
    );
    return;
  }
  // Cache story pages as they are read; serve stale while updating.
  if (url.pathname.startsWith("/news/") || url.pathname === "/offline") {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        // Network first so edits show straight away; the saved copy is only for when you are offline.
        try {
          const res = await fetch(request);
          if (res.ok) cache.put(request, res.clone());
          return res;
        } catch {
          return (await cache.match(request)) || (await cache.match("/offline")) || Response.error();
        }
      }),
    );
  }
});

self.addEventListener("push", (event) => {
  // No-payload push: fetch the latest headline so nothing needs decrypting.
  event.waitUntil(
    (async () => {
      let title = "NovaPov";
      let body = "Something new is on NovaPov.";
      let url = "/";
      try {
        const res = await fetch("/api/push/latest");
        if (res.ok) {
          const data = await res.json();
          if (data.title) body = data.title;
          if (data.url) url = data.url;
        }
      } catch {
        /* keep defaults */
      }
      try {
        if (event.data) {
          const text = event.data.text();
          if (text) body = text;
        }
      } catch {
        /* keep fetched */
      }
      await self.registration.showNotification(title, {
        body,
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        data: { url },
      });
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";
  event.waitUntil(self.clients.openWindow(url));
});
