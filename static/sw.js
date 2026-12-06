const CACHE_NAME = "rustpage-pwa-v1";
const APP_SHELL = [
  "/",
  "/assets/app.css",
  "/assets/app.js",
  "/manifest.json",
  "/favicon.svg",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith("rustpage-pwa-") && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function networkFirst(request, fallbackUrl) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok && response.type === "basic") {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackUrl) {
      const fb = await cache.match(fallbackUrl);
      if (fb) return fb;
    }
    return new Response("Offline", {
      status: 503,
      statusText: "Service Unavailable",
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response && response.ok && response.type === "basic") {
    cache.put(request, response.clone());
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const path = url.pathname;

  // Never cache live telemetry, health checks, or raw file editor endpoints
  if (
    path === "/api/stats" ||
    path === "/api/status" ||
    path === "/health" ||
    path.startsWith("/api/raw/")
  ) {
    return;
  }

  // Static icon assets: cache-first
  if (
    path === "/favicon.svg" ||
    path === "/favicon.ico" ||
    path === "/apple-touch-icon.png" ||
    path.startsWith("/icon-")
  ) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Navigation requests: network-first with "/" fallback
  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, "/"));
    return;
  }

  // App shell, manifest, and dashboard config: network-first with cache fallback
  if (
    path === "/" ||
    path === "/manifest.json" ||
    path === "/manifest.webmanifest" ||
    path === "/api/config" ||
    path.startsWith("/assets/")
  ) {
    event.respondWith(networkFirst(request));
  }
});
