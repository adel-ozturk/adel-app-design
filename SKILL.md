---
name: adel-app-design
description: >-
  Builds and restyles web apps in Adel's house style: Apple-like light and dark
  design, sidebar on desktop, floating tab bar on phones, sheets, toasts and
  offline support. Use whenever Adel wants to create, redesign, polish or fix a
  web app, dashboard, study trainer, tracker or PWA, or says "my style", "my
  design system" or "like my other apps", even if the skill isn't named. Not for
  native iOS or Android apps, slides, print, or sites with their own brand.
---

# Adel App Design System

Follow these five steps in order whenever building or restyling an app in Adel's style.

## 1. Choose the Mode

Pick the mode that matches the request before copying any files:
- **`multi`** — Default for web apps, dashboards, study trainers, and PWAs (`styles/`, `js/`, `icons/`, `manifest.webmanifest`, `sw.js`, `offline.html`).
- **`single`** — Shareable standalone `.html` file with all CSS/JS inlined (no service worker).
- **`react`** — React/Vite apps: reuse `tokens.css` and `shell.css` plus the React shell components in [references/react.md](./references/react.md) (never call `AdelMotion.syncSegmented()` on React-owned DOM).
- **Restyle existing app** — Keep the app's existing state/data logic intact, swap in `tokens.css`, `shell.css`, `theme-init.js`, and move custom styles into `app.css` using only semantic tokens.

## 2. Scaffold the Project

Run the scaffold script so `theme-init.js` is injected from its single source, `STORAGE_KEY` and `CACHE_PREFIX` are unique per app, and every asset exists:

```powershell
node "<skill-dir>/scripts/create-app.mjs" "<target-dir>" --name "<App Name>" --mode multi
```

*(Pass `--mode single` or `--mode react` when appropriate, and optional `--slug <slug>`.)*

> **Context tip:** Do **not** open `resources/shell.css` (~40 KB) unless debugging a style rule — copy markup straight from [references/components.md](./references/components.md).

## 3. Build the Screens

- Use [references/components.md](./references/components.md) for exact copy-paste HTML (shell, sheets, wells, KPI cards, buttons, forms + validation errors, switches, checkboxes, tables, code blocks, popovers, dialogs, toasts, and approved MIT icons).
- Use [references/patterns.md](./references/patterns.md) for learning trainers (question card, flashcards, results), dashboards (charts, sorting, loading/empty/error), settings/backup screens, and apps with more than 5 sections (`More` tab).
- Use [references/react.md](./references/react.md) when `--mode react`.
- Use [references/pwa.md](./references/pwa.md) when configuring manifest, icons, offline fallback, service worker rules, or browser minimums.

**Core rules (keep these as you build):**
- **Glass only on chrome** (`.rail`, `.topbar.is-scrolled`, `.tab-bar`) — keeps content cards opaque and readable.
- **Canonical tokens only** in `app.css` — preserves Light/Dark parity and `check-contrast.mjs` guarantees.
- **Max 5 items in mobile `.tab-bar`** — prevents cramped tap targets on 390px screens (put overflow in a `More` sheet).
- **Hover gated inside `@media (hover: hover) and (pointer: fine)`** — prevents sticky hover states on phones.
- **44×44px interactive targets** (compact `32–36px` visual variants already expand hit area via `::after`) and `16px` inputs on touch devices — prevents mis-taps and iOS Safari auto-zoom.

## 4. Connect Behaviour

For vanilla apps (`multi` / `single`), wire the persistent shell once on startup (full signatures in [references/API.md](./references/API.md)):

```js
AdelTheme.init({ storageKey: '<slug>_theme' });
AdelMotion.initPressFeedback();
AdelMotion.initScrollEdgeHeader('.topbar');
AdelMotion.initShortcuts();
AdelMotion.initPopovers();
AdelMotion.initNav({ defaultView: 'overview' });
AdelMotion.initSegmented(document, onFilterChange);
AdelMotion.wireDialog(document.getElementById('app-dialog'));
```

- Keep theme in its own `localStorage` key (`<slug>_theme`); if sharing a JSON state key, `AdelTheme` updates only `settings.theme` so app data is never wiped.
- Never parse caller HTML in `AdelMotion.toast(msg, variant)` — it renders plain text safely and mounts inside an open `<dialog>` automatically.
- For `--mode single`, bundle with `node "<skill-dir>/scripts/bundle-single-file.mjs" index.html dist.html --no-sw`.

## 5. Verify the Finished App

1. Run the real-browser app checker:
   ```powershell
   node "<skill-dir>/scripts/check-app.mjs" "<target-dir-or-html>" --screenshots "<tmp-dir>"
   ```
   Checks zero console/page errors, zero 404s, zero horizontal overflow (desktop & mobile), active `.tab-bar-indicator`, `16px` mobile inputs, `44px` tap targets, and focusable `.table-wrap`.
2. If you edited `styles/tokens.css`, also run:
   ```powershell
   node "<skill-dir>/scripts/check-contrast.mjs" "<target-dir>/styles/tokens.css"
   ```
3. Inspect the saved Light/Dark phone (`390×844`) and desktop (`1280×800`) screenshots before finishing.

## Companion Skills & Precedence

`adel-app-design` is the single source of truth for tokens, layout, and shell chrome. Optionally pair with these companion skills **if installed**: `emil-design-eng` (custom motion details), `impeccable` (audit/polish without overriding tokens), `apple-hig` / `apple-design` (HIG critique).

Full visual rationale: [references/DESIGN.md](./references/DESIGN.md).
