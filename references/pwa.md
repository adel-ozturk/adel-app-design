# PWA, Offline & Browser Support Guide

## Installable App Files

Every `--mode multi` app scaffolded by `scripts/create-app.mjs` includes:
- **`manifest.webmanifest`** — `display: "standalone"`, `start_url: "./index.html"`, `scope: "./"`, light/dark-compatible colors, `192×192`, `512×512`, and `maskable 512×512` icons.
- **`icons/`** — `icon.svg`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`.
- **`offline.html`** — standalone Light/Dark fallback page when navigation fails and `index.html` isn't cached yet.
- **`sw.js`** (from `resources/sw-template.js`) — safe multi-app offline caching:
  1. **Unique `<slug>::` `CACHE_PREFIX` per app** (e.g. `habit::`). Because slugs never contain `:`, `"habit::"` can never match `"habit-tracker::v1"`. Apps upgrading from v1.3.0 remove their own exact `LEGACY_CACHE` (e.g. `habit-v1`) once on activate without touching sibling apps.
  2. **Allowlist-only caching (`ALLOWLIST_PATHS` / `PRECACHE_ASSETS`)** — caches only static shell files between `/* precache:start */` and `/* precache:end */`, fetched with `cache: 'reload'` on install so updates never mix old and new files. Never caches API calls or private user data.
  3. **Navigation fallback** — handles deep links (`/?view=library`, `/settings`) cleanly: network-first with a **3-second timeout**, falling back to cached `./index.html`, then `./offline.html`.

### Keeping the Offline File List in Sync
Whenever you add, rename, or remove an HTML, CSS, JS, or icon file in a `multi` app, refresh `sw.js`:
```powershell
node "<skill-dir>/scripts/sync-precache.mjs" "<target-dir>"
# Check without writing (also run automatically by check-app.mjs):
node "<skill-dir>/scripts/sync-precache.mjs" "<target-dir>" --check
```

### HTTPS Requirement
Installing the app on a phone and using it offline **requires an `https://` address** (such as GitHub Pages, Netlify, or Cloudflare Pages). Opening `index.html` directly over `file://` skips service worker registration and cannot install or work as a PWA.

### Registering the Service Worker
`create-app.mjs` enables this block automatically for `--mode multi` (`http:`/`https:` only; skipped on `file://`). `bundle-single-file.mjs --no-sw` strips everything between `/* sw:start */` and `/* sw:end */`:
```js
/* sw:start */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js');
  });
}
/* sw:end */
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
