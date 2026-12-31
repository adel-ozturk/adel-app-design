# adel-app-design

Apple HIG & Liquid Glass design system, fluid motion helpers, and reusable Antigravity agent skill for focused web apps, study trainers, and interactive dashboards.

Built with zero build steps: single-source CSS `light-dark()` tokens, native `<dialog>`, native `[popover]`, `@starting-style`, and lightweight vanilla JavaScript.

## What's Inside

- **`SKILL.md`** — Antigravity agent skill instructions, framework boundaries, skill precedence, integration workflow, and QA checklist.
- **`references/DESIGN.md`** — Full design system specification (colors, WCAG AA ≥ 4.5:1 contrast pairs, typography, spacing, layout, elevation, shapes, components, and do's/don'ts).
- **`references/API.md`** — Formal public API reference for `theme-init.js`, `window.AdelTheme`, `window.AdelMotion`, and `sw-template.js`.
- **`demo/index.html`** — Live interactive integration demo exercising every shell, form, overlay, timer, popover, and toast component together.
- **`resources/shell-template.html`** — Copy-ready minimal HTML starter blueprint wiring the persistent rail, topbar, theme toggle, mobile tab bar, modal dialog, and `#toast-root`.
- **`resources/sw-template.js`** — Minimal offline-first Service Worker template pre-caching the design system assets.
- **`resources/tokens.css`** — Single-source Light/Dark design tokens (`light-dark()` + `color-scheme`), spacing tokens (`--space-*`), HiDPI hairline `--border-width`, and cascade-safe `prefers-reduced-transparency`, `@supports not (backdrop-filter)`, and `prefers-contrast: more` overrides.
- **`resources/shell.css`** — Responsive app shell (desktop Liquid Glass rail `≥ 900px`, scroll-aware sticky topbar, floating mobile bottom tab bar `< 900px`), opaque content sheets/KPI cards/wells, segmented controls, switches, checkboxes/radios, loading skeletons/spinners, native `[popover]` menus, native modal / mobile bottom sheet, opaque-backed toasts, `44px` expanded hit targets on compact controls, pointer hover gating, `prefers-reduced-motion`, and `forced-colors` support.
- **`resources/optional-widgets.css`** — Optional sidebar add-ons (e.g. `.rail-timer` focus timer) kept cleanly out of core `shell.css`.
- **`resources/theme-init.js`** — Inline `<head>` Anti-FOUC theme initializer (`system` / `light` / `dark`, default key `'adel_app_theme'`) synced with `<meta name="color-scheme">` and `<meta name="theme-color">`.
- **`resources/motion.js`** — Lightweight vanilla JS runtime exposing `window.AdelMotion` and `window.AdelTheme` (zero `innerHTML`; strictly `textContent` + `createElementNS`).
- **`scripts/check-contrast.mjs`** — Automated WCAG AA contrast verifier across 46 Light and Dark token pairs.
- **`tests/` & `.github/workflows/ci.yml`** — Zero-dependency `node:test` suite covering CSS/token contracts, `44px` hit targets, XSS safety, and runtime behavior on every push and PR.
- **`CHANGELOG.md`** — Versioned release history (`v1.0.0`).

## Core Design Discipline

- **Two-Layer Liquid Glass:** Frosted glass (`.glass`) is reserved strictly for functional navigation chrome (`.rail`, `.topbar.is-scrolled`, `.tab-bar`). All content cards (`.sheet`), KPI cards (`.kpi-card`), grouped lists, and wells stay opaque (`--bg-cell`, `--bg-2`).
- **Accessible by Default:** Verified WCAG AA ≥ 4.5:1 ink/surface pairs, `44px` minimum touch targets, `tabular-nums` for counters/timers, `.skip-link`, ARIA landmarks, `forced-colors` support, and hover rules gated behind `@media (hover: hover) and (pointer: fine)`.

## Quick Start (Web App)

1. Start from `resources/shell-template.html` and copy `resources/tokens.css`, `resources/shell.css`, and `resources/motion.js` into your project.
2. Inline `resources/theme-init.js` inside `<head>` right after `<meta name="color-scheme" content="light dark">` and before your stylesheets (adjust `STORAGE_KEY`).
3. Load stylesheets in exact order:
   ```html
   <link rel="stylesheet" href="styles/tokens.css" />
   <link rel="stylesheet" href="styles/shell.css" />
   <link rel="stylesheet" href="styles/app.css" />
   ```
4. Keep your project-specific styles in `styles/app.css` using only canonical tokens from `tokens.css`.
5. Verify syntax, contrast, and unit/contract tests:
   ```powershell
   npm test
   ```
6. Open `demo/index.html` in a browser to visually inspect all components across Light, Dark, System, desktop rail, and mobile bottom-sheet viewports.

## Using as an Antigravity Skill

Clone or link this repository into your global Antigravity skills directory (`~/.gemini/config/skills/adel-app-design`):

```powershell
git clone https://github.com/adel-ozturk/adel-app-design.git C:\Dev\adel-app-design
New-Item -ItemType Junction -Path "$env:USERPROFILE\.gemini\config\skills\adel-app-design" -Target "C:\Dev\adel-app-design"
```

## License

[MIT](LICENSE)
