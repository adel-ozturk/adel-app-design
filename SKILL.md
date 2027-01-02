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

Follow these six steps in order whenever building or restyling an app in Adel's style.

## 1. Choose the Mode

Pick the mode that matches the request before copying any files:
- **`multi`** — Default for web apps, dashboards, study trainers, and PWAs (`styles/`, `js/`, `icons/`, `manifest.webmanifest`, `sw.js`, `offline.html`).
- **`single`** — Shareable standalone `.html` file with all CSS/JS inlined (no service worker). Edit the files in `src/`, never the built `index.html`.
- **`react`** — Runnable Vite + React starter with the shell components from [references/react.md](./references/react.md) (never call `AdelMotion.syncSegmented()` on React-owned DOM). For an existing React project add `--skip-existing`.
- **Restyle existing app** — The user's logic and data come first, so work in small steps:
  1. Make sure the current version is committed or copied.
  2. Copy in `tokens.css`, `shell.css`, `app.css` and `motion.js`, and inline `theme-init.js` in `<head>` with the app's own theme key. Do not scaffold over the project.
  3. Rebuild one view at a time from `components.md`. Keep existing ids, event handlers and storage keys.
  4. Check that each view still does what it did before you start the next one.

## 2. Scaffold the Project

Run the scaffold script so `theme-init.js` is injected from its single source, `STORAGE_KEY` and `CACHE_PREFIX` are unique per app, and every asset exists:

```powershell
node "<skill-dir>/scripts/create-app.mjs" "<target-dir>" --name "<App Name>" --mode multi
```

*(Pass `--mode single` or `--mode react` when appropriate, and `--lang en` for English — default is German `--lang de` with automatic first-letter app icons. Names without Latin letters need `--slug <slug>`.)*

The script stops without writing anything if files already exist. Use `--skip-existing` to add only what is missing. Use `--force` only when the user agreed to replace their files.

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

- Keep theme in its own `localStorage` key (`<slug>_theme`); if sharing a JSON state key, `AdelTheme` updates only `settings.theme` so app data is never wiped. Even when the user asks for dark mode, keep `pref = 'system'` as default so dark-mode devices start in dark mode automatically while Light mode remains switchable and passes `check-app.mjs`.
- Never parse caller HTML in `AdelMotion.toast(msg, variant)` — it renders plain text safely and mounts inside an open `<dialog>` automatically.
- Backup, restore and delete: use `AdelBackup` from `js/backup.js`. Never show a success toast for something that did not happen.
- Write the interface in the user's language: set `<html lang>`, the skip link, the theme `labels` and the toast `closeLabel`.
- After editing a `multi` app, refresh its offline file list. Without this step new files are missing offline:
  ```powershell
  node "<skill-dir>/scripts/sync-precache.mjs" "<target-dir>"
  ```
- After editing a `single` app, rebuild it: `node "<skill-dir>/scripts/bundle-single-file.mjs" src/index.html index.html --no-sw`.

## 5. Verify the Finished App

1. Run the real-browser app checker:
   ```powershell
   node "<skill-dir>/scripts/check-app.mjs" "<target-dir-or-html>" --screenshots "<tmp-dir>"
   ```
   Opens every view in light and dark at phone and desktop size. Checks errors, 404s, blank pages, horizontal overflow, `.tab-bar-indicator`, `16px` mobile inputs, `44px` tap targets, focusable `.table-wrap`, and that the app starts offline. For React, run `npm run build` first and check `dist`.
2. If you edited `styles/tokens.css`, also run:
   ```powershell
   node "<skill-dir>/scripts/check-contrast.mjs" "<target-dir>/styles/tokens.css"
   ```
3. Inspect the saved Light/Dark phone (`390×844`) and desktop (`1280×800`) screenshots before finishing.
4. No Chrome or Edge? Set `CHROME_PATH`. If there is no browser at all, tell the user which checks were not run.

## 6. Hand Over

Tell the user how to open the app and where their data is stored. Installing it on a phone and using it offline needs an `https://` address such as GitHub Pages; opening the file directly is not enough.

## Companion Skills & Precedence

`adel-app-design` is the single source of truth for tokens, layout, and shell chrome. Optionally pair with these companion skills **if installed**: `emil-design-eng` (custom motion details), `impeccable` (audit/polish without overriding tokens), `apple-hig` / `apple-design` (HIG critique).

Full visual rationale: [references/DESIGN.md](./references/DESIGN.md).
