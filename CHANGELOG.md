# Changelog

All notable changes to `adel-app-design` are documented in this file.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and [Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-31

### Added
- **Interactive integration demo** (`demo/index.html`) exercising the full shell, optional focus timer widget, KPI cards, table filtering, form controls, loading states, native `[popover]` menu, native `<dialog>` bottom sheet, and XSS-safe toasts together.
- **Public API reference** (`references/API.md`) documenting `theme-init.js`, `window.AdelTheme`, `window.AdelMotion`, and `sw-template.js`.
- **Offline-first Service Worker template** (`resources/sw-template.js`) linked to the PWA workflow.
- **Copy-ready starter blueprint** (`resources/shell-template.html`) with exact shell DOM, ARIA landmarks, and startup wiring.
- **Optional sidebar widget stylesheet** (`resources/optional-widgets.css`) isolating `.rail-timer` from core `shell.css`.
- **Automated contrast checker** (`scripts/check-contrast.mjs`) asserting 46 Light & Dark WCAG AA pairs.
- **Zero-dependency test suite & CI** (`package.json`, `tests/tokens-and-css.test.mjs`, `tests/runtime.test.mjs`, `.github/workflows/ci.yml`).
- **UI primitives:** toggle switch (`.switch-row`/`.switch`), accessible checkbox & radio (with `:indeterminate` and `forced-colors`), `.skeleton`/`.spinner`, and native `[popover]` dropdown menus (`.popover-menu`).
- **Runtime helpers:** `window.AdelTheme.init()` (3-way cycle, `localStorage`, live OS `matchMedia` listener, cross-tab `storage` sync) and `AdelMotion.initShortcuts()` (`/` search focus + `Escape` clear/blur).

### Fixed
- Expanded hit targets to **44×44px minimum** via invisible `::after` pseudo-elements on compact visual controls (`.btn--sm`, `.btn--xs`, `.chip`, `.toast-close`, `.topbar-icon-btn`, `.theme-toggle`, `.rail-timer-btn`, `.rail-mode-btn`) and `min-height: 44px` on `.menu-item` under `@media (pointer: coarse)`.
- Made `prefers-reduced-transparency: reduce` and `@supports not (backdrop-filter)` cascade-safe by overriding `--glass-bg` and `--glass-blur` tokens in `tokens.css`.
- Added opaque `--bg-cell` backing to dark-mode semantic toasts (`linear-gradient(..., ...), var(--bg-cell)`).
- Fixed dark-mode `--accent-hover` contrast (`#0761bd`, `6.08:1`) and `--label-2` neutral badge contrast in `.well` / `--bg-grouped` (`4.84:1` light, `5.75:1–8.32:1` dark).
- Eliminated `innerHTML` usage in `AdelMotion.toast()` (uses `textContent` + `createElementNS` exclusively), added close button, hover/focus timer pause, and persistent `role="alert"` for `danger` toasts.
- Fixed mobile bottom-sheet swipe-dismiss snap-back, dynamic exit timing via `getAnimations()`/`transitionend`, and wired `Escape`/backdrop light-dismiss via `AdelMotion.wireDialog()`.
- Removed non-passive document `touchmove` hijacker (`initMobileRubberBand`) and dead code (`pulsePopClass`, `.is-popping`, `data-seg-variant`).
- Deduplicated `tokens.css` using CSS `light-dark()` + `color-scheme` and standardized default `STORAGE_KEY` to `'adel_app_theme'`.
- Added responsive `--border-width` (`1px` at 1x displays, `0.5px` at `≥ 2dppx` HiDPI).
- De-domained core classes (`.readiness-metric` → `.kpi-card`, `.rail-sync-btn` → `.rail-footer-btn`, `.sync-dot` → `.status-dot`, `.topbar-icon-btn--sync` → `.topbar-icon-btn--mobile`).
