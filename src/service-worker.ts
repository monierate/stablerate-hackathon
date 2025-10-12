/// <reference types="@sveltejs/kit" />
/// <reference lib="WebWorker" />

import { build, files, version } from "$service-worker";

declare const self: ServiceWorkerGlobalScope;

// Cache config
const CACHE = `cache-${version}`;
const NETWORK_TIMEOUT = 10000;
const ASSETS = [...build, ...files];
const OFFLINE_URL = "/offline.html";

// Helpers
const timeoutFetch = async (req: Request, ms = NETWORK_TIMEOUT) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(req, { signal: controller.signal });
    clearTimeout(timeout);
    return res;
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
};

self.addEventListener("install", (event: ExtendableEvent) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);

      // Try to cache all build + static assets
      for (const path of ASSETS) {
        const url = new URL(path, self.location.origin).toString();
        try {
          const res = await fetch(url);
          if (res.ok) {
            await cache.put(url, res);
          } else {
            console.warn(`SW: Skipped caching ${url} (${res.status})`);
          }
        } catch (err) {
          console.warn(`SW: Failed to cache ${url}`, err);
        }
      }

      // Explicitly cache the offline fallback page
      try {
        const offlineRes = await fetch(OFFLINE_URL);
        if (offlineRes.ok) {
          await cache.put(OFFLINE_URL, offlineRes);
          console.log("SW: Cached offline page");
        } else {
          console.warn(
            `SW: Skipped caching offline page (${offlineRes.status})`
          );
        }
      } catch (err) {
        console.warn("SW: Failed to cache offline page", err);
      }
    })()
  );
});

// Activate — clean old caches
self.addEventListener("activate", (event: ExtendableEvent) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key !== CACHE) await caches.delete(key);
      }
      self.clients.claim();
    })()
  );
});

// Fetch — assets: cache-first; API/other: network-first with offline fallback
self.addEventListener("fetch", (event: FetchEvent) => {
  if (event.request.method !== "GET") return;

  event.respondWith(
    (async () => {
      const url = new URL(event.request.url);
      const cache = await caches.open(CACHE);

      // Serve build/static assets from cache
      if (ASSETS.includes(url.pathname)) {
        return (await cache.match(url.pathname)) ?? fetch(event.request);
      }

      // Network-first for other requests (e.g., API)
      try {
        const res = await timeoutFetch(event.request);
        if (res.ok) cache.put(event.request, res.clone());
        return res;
      } catch {
        // Offline fallback
        const cached = await cache.match(event.request);
        if (cached) return cached;

        // Fallback to offline.html if available
        const offlinePage = await cache.match("/offline.html");
        if (offlinePage) return offlinePage;

        return new Response("You are offline.", { status: 503 });
      }
    })()
  );
});
