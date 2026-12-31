---
name: adel-app-design
description: >-
  Applies Adel's Apple HIG & Liquid Glass web app design system, fluid motion
  interactions, accessible Light/Dark/System theming, responsive app shell
  (desktop rail + mobile floating tab bar), and PWA/offline UX standards.
  Use whenever creating, redesigning, or polishing a web app, learning trainer,
  or interactive dashboard in Adel's standard visual style.
---

# Adel App Design System

Standard visual language, responsive shell, motion grammar, and UX baseline for Adel's web apps, learning trainers, and interactive dashboards.

See [references/DESIGN.md](./references/DESIGN.md) for the full design specification, [references/API.md](./references/API.md) for the runtime API contract, [resources/shell-template.html](./resources/shell-template.html) for the copy-ready HTML blueprint, and [demo/index.html](./demo/index.html) for the live interactive integration demo.

## Scope, Framework Boundaries & Skill Precedence

- **Primary Runtime:** Zero-build **Vanilla HTML/CSS/JS** (`window.AdelMotion` + `window.AdelTheme`).
- **React / Vue / Svelte / Vite Apps:** Reuse `resources/tokens.css` (and `resources/shell.css` for layout/primitives) plus the inline `resources/theme-init.js` snippet in `index.html`. **Do NOT** call `AdelMotion.syncSegmented()` on framework-managed DOM (it imperatively inserts `<span class="seg-thumb">`, which breaks VDOM reconciliation/hydration); compute the sliding indicator via component state/refs instead.
- **Skill Precedence:** `adel-app-design` is the **single source of truth** for color tokens, typography, spacing, elevation, and the responsive app shell. Pair with `emil-design-eng` only for bespoke custom interactions, and `impeccable` / `apple-hig` / `apple-design` only for UX audits or polish — never override `tokens.css` palettes or violate the Two-Layer Liquid Glass rule.

## Core Design Principles

1. **Two-Layer Liquid Glass Discipline:**
   - **Functional Layer (`.glass`):** Frosted Liquid Glass (`var(--glass-bg)` + `var(--glass-blur)`) is reserved strictly for navigation chrome — the desktop left sidebar (`.rail`), scroll-aware sticky topbar (`.topbar.is-scrolled`), and floating mobile bottom tab bar (`.tab-bar`).
   - **Content Layer (Opaque):** All content cards (`.sheet`), KPI cards (`.kpi-card`), grouped lists (`.ios-list`), inner wells (`.well`), tables, and interactive panels MUST use opaque surfaces (`--bg-cell`, `--bg-2`) on the grouped canvas (`--bg-grouped`). Never put `backdrop-filter` / `.glass` on content cards.
2. **Accessible 3-Way Theming (`system` → `light` → `dark`):**
   - Single-source tokens via CSS `light-dark()` + `color-scheme: light dark` in [resources/tokens.css](./resources/tokens.css).
   - Inline [resources/theme-init.js](./resources/theme-init.js) in `<head>` immediately after `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color">` (before stylesheets) to prevent FOUC.
   - Wire `AdelTheme.init({ storageKey })` on startup to cycle `system → light → dark`, persist to `localStorage`, sync across tabs, react live to OS theme changes, and animate manual switches.
   - Every foreground/background pair MUST pass WCAG AA ≥ 4.5:1 (3:1 non-text). Run `node scripts/check-contrast.mjs` after any token tweak.
3. **Responsive Native-Feeling Shell:**
   - Desktop (`≥ 900px`): Fixed left `.rail` (`260px`) with `.rail-brand`, `.rail-nav`, optional `.rail-widget` (or `.rail-timer` via `optional-widgets.css`), and `.rail-footer` (`.rail-footer-btn`).
   - Mobile (`< 900px`): Floating pill `.tab-bar` at bottom (**cap at ≤ 5 items**) with sliding `.tab-bar-indicator`, safe-area insets (`viewport-fit=cover`), and compact `.topbar` utility buttons.
   - Dialogs (`<dialog class="modal-dialog" closedby="any">`): Centered modal on desktop; native bottom sheet (`< 640px`) with drag handle (`::before`) and swipe-to-dismiss, animated `Escape` cancel, and backdrop light-dismiss via `AdelMotion.wireDialog(dialog)`.
4. **System Accessibility & Touch Craft:**
   - Minimum **`44×44px` interactive hit targets** on every control (compact `32–36px` visual variants such as `.btn--sm`, `.btn--xs`, `.chip`, `.toast-close`, `.rail-timer-btn`, `.rail-mode-btn`, and desktop `40px` `.topbar-icon-btn` / `.theme-toggle` expand their invisible hit area to `44px` via `::after`; `.menu-item` enforces `44px` on `@media (pointer: coarse)`). Always set `touch-action: manipulation` and `font-variant-numeric: tabular-nums` for counters, percentages, dates, and timers.
   - Gate all `:hover` styles inside `@media (hover: hover) and (pointer: fine)` so touch devices never get sticky hover states.
   - Honor `prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce`, `prefers-contrast: more`, `forced-colors: active`, and `@supports not (backdrop-filter: blur(1px))`.
   - Use `--border-width` (`1px` on 1x displays, `0.5px` on `≥ 2dppx` HiDPI) so borders never vanish on standard Windows screens.
   - Include `.skip-link` to `#main-canvas`, ARIA landmarks (`aria-current="page"`, `aria-live`), and keyboard shortcuts (`/` for search, `Escape` for dialogs/search via `AdelMotion.initShortcuts()`).

## Integration Workflow

1. **Copy Foundation Files & Blueprint:**
   - Start from [resources/shell-template.html](./resources/shell-template.html) for the exact DOM structure.
   - [resources/tokens.css](./resources/tokens.css) → `styles/tokens.css`
   - [resources/shell.css](./resources/shell.css) → `styles/shell.css`
   - *(Optional)* [resources/optional-widgets.css](./resources/optional-widgets.css) → `styles/optional-widgets.css` (e.g. sidebar focus timer)
   - [resources/motion.js](./resources/motion.js) → `js/motion.js`
   - Inline [resources/theme-init.js](./resources/theme-init.js) in `<head>`, setting your project's `STORAGE_KEY`.
2. **Keep Domain Styles Separate:**
   - Put project-specific layout and component styles in `styles/app.css`, referencing ONLY canonical tokens from `tokens.css` (`--bg-grouped`, `--bg-cell`, `--bg-2`, `--label`, `--label-2`, `--separator`, `--border-width`, `--space-*`, `--accent-fill`, `--accent-text`, `--ok-bg`/`--ok-text`, `--warn-bg`/`--warn-text`, `--bad-bg`/`--bad-text`, etc.).
   - Load stylesheets in exact order: `tokens.css` → `shell.css` → *(optional-widgets.css)* → `app.css`.
3. **Wire Persistent Shell & Fluid Motion:**
   - Keep `.app-shell`, `.rail`, `.topbar`, `.tab-bar`, `<dialog class="modal-dialog">`, and `#toast-root` static in `index.html`; render view content into `#view-root` (never wipe the outer shell on state updates).
   - On startup call:
     - `AdelTheme.init({ storageKey: '<app>_theme' })`
     - `AdelMotion.initPressFeedback()`
     - `AdelMotion.initScrollEdgeHeader('.topbar')`
     - `AdelMotion.initShortcuts()`
     - `AdelMotion.wireDialog(dialog)` for each `<dialog class="modal-dialog">`
   - Add `data-seg-id="<unique-id>"` to segmented controls and call `AdelMotion.syncSegmented(document)` after render (and `{ instant: true }` on resize).
   - Call `AdelMotion.updateTabIndicator(bar, indicator, didChange)` on navigation; tapping the active tab smooth-scrolls to top.
   - Use `AdelMotion.toast(msg, variant)` for feedback (opaque-backed in Dark mode, hover/focus-pausing, dismissible, `role="alert"` and persistent for `danger`) and `.inline-confirm` banners instead of browser `confirm()`.
4. **PWA & Offline Discipline:**
   - Use project-specific `localStorage` keys (default `'adel_app_theme'`) and cache names.
   - Start from [resources/sw-template.js](./resources/sw-template.js) (`sw.js`) so `tokens.css`, `shell.css`, `app.css`, and `motion.js` are pre-cached with stale-while-revalidate updates.
   - Never persist tokens or secrets in exported JSON backups or repository files.

## Final Verification Checklist

Before shipping, verify:
1. Run `npm test` (JS syntax checks, 46/46 WCAG AA contrast checks, CSS/token/hit-target contract tests, and `vm` runtime tests for `theme-init.js`, `AdelTheme`, and `AdelMotion`).
2. Light, Dark, and System themes render cleanly with zero FOUC, live OS switching, and opaque dark-mode semantic toasts.
3. Desktop (`≥ 900px`) rail, tablet, and mobile (`390px`) floating tab bar (≤ 5 items) + swipe-to-dismiss bottom-sheet modal (`Escape` + backdrop click) work with zero console errors or horizontal overflow.
4. `prefers-reduced-motion: reduce` and `prefers-reduced-transparency: reduce` behave cleanly.
