# Changelog

All notable changes to `adel-app-design` are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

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
