/**
 * Minimal service worker so the app meets installability (PWA) criteria.
 * Pass-through fetch — no offline caching (library is dynamic / local API).
 */
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
