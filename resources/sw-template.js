/* ==========================================================================
   Adel App Design System · Offline-First Service Worker Template
   Copy to your project root as sw.js and register on load:
     if ('serviceWorker' in navigator) {
       window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js'));
     }
   IMPORTANT: Give each app its own CACHE_PREFIX so multiple apps on the same
   origin (e.g. GitHub Pages) never delete each other's caches.
   ========================================================================== */
'use strict';

const CACHE_PREFIX = 'adel-app-';
const CACHE_VERSION = 'v1';
const CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './offline.html',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './styles/tokens.css',
  './styles/shell.css',
  './styles/app.css',
  './js/motion.js'
];

const SCOPE_BASE = self.registration ? self.registration.scope : self.location.href;
const ALLOWLIST_PATHS = new Set(PRECACHE_ASSETS.map((asset) => new URL(asset, SCOPE_BASE).pathname));

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            // Delete ONLY older versions of THIS app's cache prefix
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Navigation requests (including /?view=library and /settings): network-first, fall back to THIS app's cached shell / offline.html
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).catch(() =>
        caches.open(CACHE_NAME).then((cache) =>
          cache
            .match(new URL('./index.html', SCOPE_BASE).href)
            .then((shell) => shell || cache.match(new URL('./offline.html', SCOPE_BASE).href))
        )
      )
    );
    return;
  }

  // Never cache un-allowlisted endpoints (prevents storing private API responses)
  if (!ALLOWLIST_PATHS.has(url.pathname)) return;

  // Stale-while-revalidate ONLY for allowlisted static assets
  event.respondWith(
    caches.open(CACHE_NAME).then((cache) =>
      cache.match(req).then((cached) => {
        const networkFetch = fetch(req)
          .then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    )
  );
});
