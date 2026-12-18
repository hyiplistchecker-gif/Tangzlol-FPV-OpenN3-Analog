// SPDX-License-Identifier: GPL-3.0-or-later
// OpenN3 Mod Tangzlol_FPV service worker. Registered at {{base}} with that scope only, so it never sees the rest of
// tangzlol-fpv.com. Pages: network first (a new release shows at once), the cached copy when offline.
// Static files: cache of this version only; older caches of this site are removed on activate.
const VERSION = "{{version}}";
const BASE = "{{base}}";
const CACHE = "openn3-tz-" + VERSION;
const PRECACHE = {{precache}};

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith("openn3-tz-") && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(BASE)) return;
  if (url.pathname.includes("/source/")) return;
  if (e.request.mode === "navigate") {
    e.respondWith(fetch(e.request).then((r) => {
      const copy = r.clone();
      if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then((r) => r ?? caches.match(BASE))));
    return;
  }
  e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request)));
});
