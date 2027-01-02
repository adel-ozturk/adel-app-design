# Changelog

All notable changes to `adel-app-design` are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.5.0] - 2027-01-02

### Added
- **React overlay components (`resources/react/src/components/`):**
  - `Toast.jsx` (`ToastProvider` + `useToast()`): independent hover/focus pause, persistent `danger` alerts, localized close labels, and automatic rendering inside the topmost open `Dialog`.
  - `Dialog.jsx` (`Dialog`): native `<dialog className="modal-dialog">` with animated close, child `cancel` guard, drag-select-safe backdrop light-dismiss, mobile swipe-to-dismiss, and automatic in-dialog toast slot.
  - `PopoverMenu.jsx` (`PopoverMenu`): native `[popover].popover-menu` with `offsetWidth`/`offsetHeight` anchoring, edge flipping, arrow/Home/End/Escape keyboard nav, and auto-close (`keepOpen` opt-out).
- Documented `Toast`, `Dialog`, and `PopoverMenu` in `references/react.md` and wrapped `resources/react/src/main.jsx` in `<ToastProvider>`.

### Fixed & Improved (from v1.4.0 A/B Eval Findings)
- **Relative React icon path:** switched `/icons/icon.svg` to `./icons/icon.svg` in `resources/react/index.html` to match Vite's `base: './'`.
- **Canvas 2D `light-dark()` helper:** updated `references/patterns.md` with a probe-element `resolveTokenColor()` helper so Canvas charts resolve `light-dark(...)` tokens to `rgb(...)`.
- **Dark-mode default guidance:** clarified in `SKILL.md` to keep `pref = 'system'` as default so dark-mode devices start dark while Light mode stays switchable and passes `check-app.mjs`.
- **Single-file bundle size note:** documented the ~`200 KB` standalone bundle size for `--mode single` in `README.md`.

## [1.4.0] - 2027-01-02

### Fixed
1. **Overwrite protection (`scripts/create-app.mjs`):** builds in a temp staging folder and aborts without writing if any target file already exists. Added `--skip-existing` and `--force`.
2. **React crash on phones with `> 5` sections & runnable starter (`resources/react/`):** memoized `mobileTabs` and `overflowItems` in `AppShell.jsx`, moved React code out of `references/react.md` into `resources/react/`, and added `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, and `src/App.jsx`, plus `item.icon` and `storageKey`.
3. **Cache isolation (`resources/sw-template.js`, `scripts/create-app.mjs`):** switched `CACHE_PREFIX` from `<slug>-` to `<slug>::` so sibling apps whose names share a prefix (e.g. "Habit" and "Habit Tracker") never wipe each other's caches. Added one-time `LEGACY_CACHE` cleanup for the app's own pre-1.4 cache.
4. **Unicode/non-Latin slugs (`scripts/create-app.mjs`):** transliterates umlauts/accents (`ä`→`ae`, `ö`→`oe`, `ü`→`ue`, `ß`→`ss`, etc.) and fails cleanly with `--slug` guidance instead of falling back to a shared slug.
5. **Reliable offline precaching & updates (`scripts/sync-precache.mjs`, `resources/sw-template.js`):** added `sync-precache.mjs` (and `--check`), `cache: 'reload'` during install so updates never mix old and new files, and network-first navigation with a 3-second timeout.
6. **View scroll positions (`resources/motion.js`):** resets scroll to `0` on new views and restores the prior scroll position on browser Back/Forward.
7. **Clean page titles (`resources/motion.js`):** `initNav()` reads `.rail-item-label`, `.tab-label`, `[data-nav-label]`, or `data-nav-title` so badge counts never appear in `#topbar-title`.
8. **Overflow "More" tab (`resources/motion.js`):** added `data-nav-more` support so overflow views highlight **More** and close the sheet on navigation.
9. **Skip link on `file://` (`resources/motion.js`):** ignores non-view anchor hashes such as `#main-canvas` in `onPopState()`.
10. **In-dialog toast placement (`resources/motion.js`, `resources/shell.css`):** `.toast-root--in-dialog` sits in normal flex flow directly beneath `.modal-header` so error toasts never cover dialog buttons.
11. **Topmost dialog & focus pause (`resources/motion.js`):** mounts in-dialog toasts inside the focused/topmost `dialog[open]` and tracks hover/focus independently so focused toasts never auto-dismiss.
12. **Menu auto-close & alignment (`resources/motion.js`):** clicking a menu item closes the popover (`data-menu-keep-open` opts out) and measures width/height with `offsetWidth`/`offsetHeight` so entrance scaling never shifts right-aligned menus.
13. **Strict single-file bundler (`scripts/bundle-single-file.mjs`):** collects all missing assets/errors and fails loudly, handles CSS `url()`/icons/`<img>`, preserves `type="module"` scripts, moves `defer` scripts to end of `<body>`, and strips `/* sw:start ... sw:end */`.
14. **Multi-view & real offline `check-app.mjs` (`scripts/check-app.mjs`, `scripts/_cdp.mjs`):** runs `sync-precache.mjs --check`, visits every `[data-nav]` view checking blank pages and `tabCount > 5`, and reloads after `stopServer()` to verify real offline startup.
15. **Working backup, restore & delete (`resources/backup.js`, `resources/shell-template.html`):** replaced the no-op export toast with `AdelBackup.create({ stateKey, schema })`, strict JSON/app/schema/object validation, Import JSON button (with `:has(> input:focus-visible)` ring), and `deleteAll()`.

### Added & Changed
- **Input border contrast (`resources/tokens.css`, `resources/shell.css`, `scripts/check-contrast.mjs`):** added a soft 3:1 `--input-border` token (light `3.19:1` / `3.06:1`, dark `3.29:1` / `3.11:1`) on `background: var(--bg-cell)` and expanded `check-contrast.mjs` to 78 checks.
- **First-letter app icons (`scripts/_icons.mjs`, `scripts/create-app.mjs`):** dynamically generates app-specific SVG (`icon.svg` + `.brand-svg`) and anti-aliased RGBA PNGs (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png`) with zero external dependencies.
- **German default language (`--lang de|en`):** `create-app.mjs` now scaffolds apps in German by default (with `--lang en` for English), adds optional `messages` localization to `AdelBackup.create()`, and adds `lang = 'de'` prop to React `AppShell`.
- Added keyboard-tested vanilla JS scripts to all 5 interactive patterns in `references/patterns.md` (quiz, flashcards, sortable table, delete-all, More tab) and `tests/patterns.test.mjs`.
- Added `tests/regression-1.4.test.mjs` covering S1–S15.
- Fixed accessibility labels/contrast/keyboard focus in `demo/index.html`, `references/components.md`, and `references/patterns.md`.
- Updated `SKILL.md` (6-step workflow, safe restyling, sync/rebuild steps, language/no-browser guidance, handover), `references/react.md`, `references/API.md`, `references/pwa.md`, `references/components.md`, and `README.md`.
- Renamed `expected` to `expectations` in `evals/evals.json`.

### Upgrading from v1.3.0
- **Cache prefix change:** existing apps should switch `CACHE_PREFIX` in `sw.js` from `<slug>-` to `<slug>::` and set `LEGACY_CACHE = '<slug>-v1'` for one release so each app removes only its own pre-1.4 cache without affecting sibling apps.
- **Service worker template:** copy the updated `resources/sw-template.js` (keeping `/* precache:start */` … `/* precache:end */`) and run `node scripts/sync-precache.mjs <app-dir>` after adding or renaming assets.
- **Overwrite protection:** `scripts/create-app.mjs` now aborts when target files exist. Pass `--skip-existing` to add only missing files to an existing project, or `--force` only when intentionally overwriting files.

## [1.3.0] - 2027-01-01

### Added
- **React integration guide** (`references/react.md`) with copy-ready `useTheme`, `SegmentedControl`, and `AppShell` components (including `More` bottom-sheet overflow for `> 5` sections).
- **Single-file bundler** (`scripts/bundle-single-file.mjs`) producing standalone shareable HTML builds (`--no-sw`).
- **Eval suite** (`evals/evals.json`) covering 5 trigger scenarios and 1 negative exclusion (slide decks).

## [1.2.0] - 2027-01-01

### Added
- **App patterns guide** (`references/patterns.md`): learning trainer (question card, flashcard, results), dashboard (light/dark chart colors, sortable table, loading/empty/error trio), settings/backup/destructive confirm, master-detail, welcome card, and `> 5`-section navigation overflow.
- **PWA files & guide** (`resources/app.css`, `resources/manifest.webmanifest`, `resources/offline.html`, `resources/icons/`, `references/pwa.md`) with explicit minimum browser matrix (Chrome/Edge 123+, Firefox 120+, Safari 17.5+).

## [1.1.0] - 2027-01-01

### Added
- **Component guide** (`references/components.md`) documenting every CSS class in `shell.css` and `optional-widgets.css`, plus approved MIT inline SVG icons.
- **Scaffold & app checker scripts** (`scripts/create-app.mjs`, `scripts/check-app.mjs`).
- **Rewritten `SKILL.md`** as a 5-step operational workflow with updated trigger description, "(if installed)" companion skill notes, and Claude Code + Antigravity install instructions in `README.md`.
- **New components:** form validation error (`.is-invalid` / `.field-error`) and `.code-block` using `--code-*` tokens.

## [1.0.2] - 2027-01-01

### Fixed
- **Non-text control contrast (WCAG 1.4.11 >= 3:1):** added `--switch-on`, darkened `--switch-off`, and added `--control-border` for checkboxes/radios.
- **Dark secondary button contrast:** brightened dark `--accent-text` to `#78bfff` and light to `#0055b3` so secondary buttons pass >= 4.5:1 inside `.well` and `.inline-confirm` (including hover).
- **Dynamic contrast checker:** `scripts/check-contrast.mjs` now accepts an optional `tokens.css` file path and checks all 74 Light & Dark text + UI control pairs.
- **Accessible filters, menus & tables:** filter segmented controls use `role="group"` + `aria-pressed`; `role="tablist"` supports arrow keys; `.popover-menu` supports arrow/Home/End/Escape keys; `.table-wrap` supports keyboard scrolling with focus-visible outline.
- **Translatable theme ARIA labels:** added `labels.ariaSystem`, `labels.ariaExplicit`, and `formatAria` on `AdelTheme.init()`.
- **Skeleton animation:** replaced horizontal marquee shimmer with a subtle opacity pulse (`skeleton-pulse`).

## [1.0.1] - 2027-01-01

### Fixed (All 10 Real-Browser Audit Bugs)
1. **Theme saves no longer wipe JSON app state** — `AdelTheme` updates only `settings.theme` when `localStorage` contains a JSON object.
2. **Button variant hover & press contrast** — added explicit hover/press tokens and rules for `.btn--ok`, `.btn--danger`, and `.btn--destructive`.
3. **Multi-app-safe Service Worker** — `sw-template.js` deletes only caches matching `CACHE_PREFIX` and caches only `ALLOWLIST_PATHS` static files (never private API responses).
4. **Toasts inside open dialogs** — `AdelMotion.toast()` automatically mounts inside `.toast-root--in-dialog` when a `<dialog open>` is visible and moves remaining toasts back on close.
5. **Accident-proof dialogs** — ignores child `cancel` events (e.g. file picker), requires `pointerdown` + `click` on backdrop before closing, and guards against double `onClose` calls.
6. **Anchored popover menus** — `AdelMotion.initPopovers()` positions `[popover].popover-menu` next to its trigger and flips near viewport edges.
7. **Working template navigation & URL sync** — added `AdelMotion.initNav()` (with `?view=`/`#` history support) and `AdelMotion.initSegmented()`.
8. **Offline deep links & starter `app.css`** — `sw-template.js` falls back to cached `index.html` / `offline.html` for navigation requests; shipped `resources/app.css`.
9. **Fixed mobile tab bar indicator** — switched visibility checks from `offsetParent` to `getClientRects().length > 0`.
10. **iOS Safari input zoom prevention** — inputs use `16px` font size on touch devices / narrow viewports.

## [1.0.0] - 2026-12-31

### Added
- Initial versioned release with `tokens.css`, `shell.css`, `optional-widgets.css`, `motion.js`, `theme-init.js`, `shell-template.html`, `sw-template.js`, `demo/index.html`, `references/DESIGN.md`, `references/API.md`, `scripts/check-contrast.mjs`, `tests/`, and GitHub Actions CI.
