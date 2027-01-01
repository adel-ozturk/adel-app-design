# PWA, Offline & Browser Support Guide

## Installable App Files

Every `--mode multi` app scaffolded by `scripts/create-app.mjs` includes:
- **`manifest.webmanifest`** — `display: "standalone"`, `start_url: "./index.html"`, `scope: "./"`, light/dark-compatible colors, `192×192`, `512×512`, and `maskable 512×512` icons.
- **`icons/`** — `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.
- **`offline.html`** — standalone Light/Dark fallback page when navigation fails and `index.html` isn't cached yet.
- **`sw.js`** (from `resources/sw-template.js`) — safe multi-app offline caching:
  1. **Unique `CACHE_PREFIX` per app** (e.g. `anatomy-trainer-`). On `activate`, deletes ONLY keys starting with `CACHE_PREFIX` so sibling apps on the same GitHub Pages origin never wipe each other's caches.
  2. **Allowlist-only caching (`ALLOWLIST_PATHS`)** — caches only static shell files listed in `PRECACHE_ASSETS`. Never caches API calls or private user data.
  3. **Navigation fallback** — handles deep links (`/?view=library`, `/settings`) cleanly: network-first, falling back to cached `./index.html`, then `./offline.html`.

### Registering the Service Worker
Add this snippet inside your app's startup script (`http:`/`https:` only; skipped automatically on `file://`):
```js
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}
```

### Single-Source `theme-init.js`
Always inject `resources/theme-init.js` into `<head>` via `scripts/create-app.mjs` (or copy it once right after `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color">`) instead of maintaining duplicate copies across files.

---

## Minimum Supported Browsers

The design tokens use CSS `light-dark()` and `:has()`, and overlays use native `<dialog>` and `[popover]`:

| Browser | Minimum Version | Notes |
| :--- | :--- | :--- |
| Chrome / Edge | **123+** (Mar 2024) | Full support (`light-dark()`, `closedby` in 134+) |
| Firefox | **120+** (Nov 2023) | Full support (`@starting-style` in 129+, `closedby` in 141+) |
| Safari / iOS Safari | **17.5+** (May 2024) | Full support; `wireDialog()` provides backdrop light-dismiss fallback |

Older browsers without `light-dark()` will fall back to browser defaults — if you need legacy browser support, generate a static light fallback + `@media (prefers-color-scheme: dark)` override block in `styles/app.css`.
