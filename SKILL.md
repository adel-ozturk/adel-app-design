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

See [DESIGN.md](./references/DESIGN.md) for the full design specification and token rationale.

## Core Design Principles

1. **Two-Layer Liquid Glass Discipline:**
   - **Functional Layer (`.glass`):** Frosted Liquid Glass is reserved strictly for navigation chrome — the desktop left sidebar (`.rail`), scroll-aware sticky topbar (`.topbar.is-scrolled`), and floating mobile bottom tab bar (`.tab-bar`).
   - **Content Layer (Opaque):** All content cards (`.sheet`), grouped lists (`.ios-list`), inner wells (`.well`), tables, and interactive panels MUST use opaque surfaces (`--bg-cell`, `--bg-2`) on the grouped canvas (`--bg-grouped`). Never put `backdrop-filter` / `.glass` on content cards.
2. **Accessible 3-Way Theming (`system` → `light` → `dark`):**
   - Inline [theme-init.js](./resources/theme-init.js) in `<head>` before stylesheets to prevent FOUC and set `data-theme`, `data-theme-pref`, and `<meta name="theme-color">` (`#F2F2F7` light / `#000000` dark).
   - Pair every foreground/background surface to WCAG AA ≥ 4.5:1 contrast.
   - Smooth manual theme switches with `AdelMotion.applyThemeTransition(toggleBtn)` (adds `:root.theme-transitioning` briefly).
3. **Responsive Native-Feeling Shell:**
   - Desktop (`≥ 900px`): Fixed left `.rail` (`260px`) with brand mark, primary nav, optional 25m/90m focus timer, and footer utility button (e.g. Sync & Backup).
   - Mobile (`< 900px`): Floating pill `.tab-bar` at bottom with sliding `.tab-bar-indicator`, safe-area insets (`viewport-fit=cover`), and compact `.topbar` utility buttons.
   - Dialogs (`<dialog class="modal-dialog">`): Centered modal on desktop; native bottom sheet (`< 640px`) with drag handle (`::before`) and touch swipe-to-dismiss.
4. **System Accessibility & Touch Craft:**
   - Minimum `44px` interactive hit targets; `touch-action: manipulation`; `font-variant-numeric: tabular-nums` for counters, percentages, dates, and timers.
   - Gate all `:hover` styles inside `@media (hover: hover) and (pointer: fine)` so touch devices never get sticky hover states.
   - Honor `prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce`, and `prefers-contrast: more`.
   - Include `.skip-link` to `#main-canvas`, ARIA landmarks (`aria-current="page"`, `aria-live="polite"`), and keyboard shortcuts (`/` for search, `Escape` for dialogs).

## Integration Workflow

1. **Copy Foundation Files:**
   - [resources/tokens.css](./resources/tokens.css) → `styles/tokens.css`
   - [resources/shell.css](./resources/shell.css) → `styles/shell.css`
   - [resources/motion.js](./resources/motion.js) → `js/motion.js`
   - Inline [resources/theme-init.js](./resources/theme-init.js) in `<head>`, substituting the project's `STORAGE_KEY`.
2. **Keep Domain Styles Separate:**
   - Put project-specific layout and component styles in `styles/app.css`, referencing ONLY semantic tokens from `tokens.css` (`--bg-cell`, `--bg-2`, `--label`, `--label-2`, `--separator`, `--accent-fill`, `--accent-text`, `--ok-bg`, `--warn-bg`, `--bad-bg`, etc.).
   - Load stylesheets in exact order: `tokens.css` → `shell.css` → `app.css`.
3. **Wire Persistent Shell & Fluid Motion:**
   - Keep `.app-shell`, `.rail`, `.topbar`, `.tab-bar`, `<dialog id="sync-dialog">`, and `#toast-root` static in `index.html`; render view content into `#view-root` (never wipe the outer shell on state updates).
   - Call `AdelMotion.initPressFeedback()`, `AdelMotion.initScrollEdgeHeader('.topbar')`, `AdelMotion.initMobileRubberBand(canvas)`, and `AdelMotion.initDialogSwipeDismiss(dialog, closeFn)` on startup.
   - Add `data-seg-id="<unique-id>"` to segmented controls / tab bars and call `AdelMotion.syncSegmented(document)` after render (and `{ instant: true }` on resize).
   - Call `AdelMotion.updateTabIndicator(bar, indicator, didChange)` on navigation; tapping the active tab smooth-scrolls to top.
   - Use `AdelMotion.toast(msg, variant)` for feedback and inline `.inline-confirm` banners instead of browser `confirm()`.
4. **PWA & Offline Discipline:**
   - Use project-specific `localStorage` keys and `sw.js` cache names.
   - Ensure `sw.js` caches `tokens.css`, `shell.css`, `app.css`, and `motion.js` alongside app scripts/data.
   - Never persist tokens or secrets in exported JSON backups or repository files.

## Companion Skills & Final Verification

- Pair with global skills `apple-hig`, `emil-design-eng`, and `impeccable` (`audit` / `polish`) when doing deep UI reviews or motion polish.
- Before shipping, verify:
  1. All unit tests and JS syntax checks pass.
  2. Light, Dark, and System themes render cleanly with zero FOUC and readable charts/canvases.
  3. Desktop (`≥ 900px`) rail, tablet, and mobile (`390px`) floating tab bar + bottom-sheet modal work with zero console errors or horizontal overflow.
  4. `prefers-reduced-motion: reduce` disables spring/slide transforms cleanly.
