/**
 * Offline page, hashed static assets, and the last opened reader shell.
 * EPUB bytes are not stored here: the reader keeps the current book in IndexedDB
 * after an authenticated load. Other /api/* traffic stays on the network.
 * CACHE_NAME is replaced per response with the Cloud Run revision.
 */
const CACHE_NAME = "libris";
const OFFLINE_URL = "/offline.html";
const PRECACHE_URLS = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];

let updating = false;

self.addEventListener("install", (event) => {
  updating = Boolean(self.registration.active);
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.all(PRECACHE_URLS.map((url) => cache.add(url).catch(() => undefined))),
      )
      .then(() => self.skipWaiting()),
  );
});

function reloadOpenClients() {
  return self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) =>
    Promise.all(
      clients.map((client) => {
        if (!client.navigate) return undefined;
        return client.navigate(client.url).catch(() => undefined);
      }),
    ),
  );
}

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim())
      .then(() => {
        if (updating) return reloadOpenClients();
      }),
  );
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icons/") ||
    url.pathname === "/favicon.ico" ||
    url.pathname === "/apple-icon.png" ||
    url.pathname === "/icon.png"
  );
}

function isReaderDocument(url) {
  return url.pathname === "/" || url.pathname.startsWith("/book/");
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok && response.type === "basic") {
    const cache = await caches.open(CACHE_NAME);
    cache.put(request, response.clone());
  }
  return response;
}

async function networkFirstDocument(request) {
  try {
    const response = await fetch(request, { cache: "no-store" });
    if (response.ok && response.type === "basic") {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await caches.match(request);
    if (cached) return cached;
    return caches.match(OFFLINE_URL).then((offline) => offline || Response.error());
  }
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Covers, bookmarks, progress, auth and catalog APIs stay on the network.
  // The opened EPUB is cached in IndexedDB by the reader after a successful load.
  if (url.pathname.startsWith("/api/")) return;
  if (request.headers.has("range")) return;
  if (/\.epub(\?|$)/i.test(url.pathname)) return;

  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (request.mode === "navigate" || request.destination === "document") {
    if (isReaderDocument(url)) {
      event.respondWith(networkFirstDocument(request));
      return;
    }
    event.respondWith(
      fetch(request, { cache: "no-store" }).catch(() =>
        caches.match(OFFLINE_URL).then((cached) => cached || Response.error()),
      ),
    );
  }
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
  if (event.data && event.data.type === "GET_VERSION") {
    const version = CACHE_NAME;
    if (event.ports && event.ports[0]) {
      event.ports[0].postMessage({ type: "SW_VERSION", version });
    }
  }
});
