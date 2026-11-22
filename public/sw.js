/* Weekly KPIs service worker — intentionally minimal.
 *
 * - Precaches the offline page, icons and fonts.
 * - Static build assets (/_next/static, /fonts, /icons): cache-first (they are content-hashed or stable).
 * - Page navigations: always network (your data is private and live); if offline, show /offline.html.
 * - Never caches Supabase API calls or signed-in HTML.
 *
 * TODO(push): add Web Push reminders ("Log today's workout", "Sunday review time").
 *   Needs: VAPID keys, a push_subscriptions table, a 'push' + 'notificationclick' handler here,
 *   and a scheduled sender (Supabase Edge Function cron or Vercel Cron). iOS requires 16.4+ and
 *   the app to be installed to the Home Screen.
 */
const VERSION = "v1";
const CACHE = `kpi-static-${VERSION}`;
const PRECACHE = [
  "/offline.html",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/apple-touch-icon.png",
  "/fonts/inter-latin.woff2",
  "/fonts/inter-latin-ext.woff2",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("kpi-static-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase and other origins go straight to the network.

  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(() => caches.match("/offline.html")));
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/fonts/") || url.pathname.startsWith("/icons/");
  if (isStatic) {
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((cache) => cache.put(request, copy));
            }
            return res;
          }),
      ),
    );
  }
});
