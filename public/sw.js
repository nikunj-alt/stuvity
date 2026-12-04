/* StuVity service worker — offline support.
 *
 * Strategy: network-first with cache fallback.
 * - The app shell and key routes are precached at install time.
 * - On fetch, try the network first; on failure serve from cache, and for
 *   navigations fall back to a self-contained offline page.
 */

const VERSION = "2026-12-04-v1";
const CACHE_NAME = `stuvity-shell-${VERSION}`;

const PRECACHE_URLS = [
  "/",
  "/home",
  "/login",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/maskable-512.png",
  "/logo.png",
];

// Self-contained offline fallback page. Inline styles only, so it works
// with no network and no cached assets.
const OFFLINE_HTML = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>You're offline — StuVity</title>
    <style>
      :root { color-scheme: light dark; }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
        background: #101d17;
        color: #edf1ec;
        padding: 24px;
      }
      .card { text-align: center; max-width: 360px; }
      h1 { font-size: 1.25rem; margin: 0 0 8px; }
      p { font-size: 0.95rem; line-height: 1.5; opacity: 0.85; margin: 0 0 20px; }
      a {
        display: inline-block;
        color: #101d17;
        background: #edf1ec;
        text-decoration: none;
        font-weight: 600;
        padding: 10px 18px;
        border-radius: 999px;
      }
    </style>
  </head>
  <body>
    <div class="card">
      <h1>You're offline</h1>
      <p>StuVity needs a connection to load this page. Check your network and try again.</p>
      <a href="/">Retry</a>
    </div>
  </body>
</html>`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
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
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Only handle same-origin requests.
  if (url.origin !== self.location.origin) return;
  // Never intercept the API.
  if (url.pathname.startsWith("/api/")) return;

  const isNavigation = request.mode === "navigate";

  event.respondWith(
    (async () => {
      try {
        // Network first.
        const networkResponse = await fetch(request);
        if (networkResponse && networkResponse.ok && isNavigation) {
          const cache = await caches.open(CACHE_NAME);
          cache.put(request, networkResponse.clone());
        }
        return networkResponse;
      } catch (error) {
        // Cache fallback.
        const cached = await caches.match(request);
        if (cached) return cached;
        // Offline fallback response for navigations.
        if (isNavigation) {
          return new Response(OFFLINE_HTML, {
            status: 200,
            headers: { "Content-Type": "text/html; charset=utf-8" },
          });
        }
        throw error;
      }
    })()
  );
});
