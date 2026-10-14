/**
 * Minimal service worker so the app meets installability (PWA) criteria.
 * Pass-through fetch. No offline caching (library is dynamic / local API).
 * SW_VERSION is rewritten on each build so phones detect a new version.
 */
const SW_VERSION = 'libris-20261014T082';
self.__swVersion = SW_VERSION;
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  event.respondWith(fetch(event.request));
});
