# adel-app-design

Apple HIG & Liquid Glass design system, fluid motion helpers, and reusable Antigravity agent skill for focused web apps, study trainers, and interactive dashboards.

Built with zero build steps: pure CSS custom properties, native `<dialog>`, `@starting-style`, and lightweight vanilla JavaScript.

## What's Inside

- **`SKILL.md`** — Antigravity agent skill instructions, integration workflow, and QA checklist.
- **`references/DESIGN.md`** — Full design system specification (colors, WCAG AA ≥ 4.5:1 contrast pairs, typography, layout, elevation, shapes, components, and do's/don'ts).
- **`resources/tokens.css`** — Light, OS-auto Dark, and explicit Dark design tokens plus `prefers-reduced-transparency` and `prefers-contrast: more` overrides.
- **`resources/shell.css`** — Responsive app shell (desktop Liquid Glass rail `≥ 900px`, scroll-aware sticky topbar, floating mobile bottom tab bar `< 900px`), opaque content sheets/wells, segmented controls with sliding thumbs, native modal / mobile swipe-to-dismiss bottom sheet, toasts, pointer hover gating, and `prefers-reduced-motion` support.
- **`resources/theme-init.js`** — Inline `<head>` Anti-FOUC theme initializer (`system` / `light` / `dark`) and `<meta name="theme-color">` sync.
- **`resources/motion.js`** — Lightweight vanilla JS module (`window.AdelMotion`) providing tactile press feedback, sliding segmented thumbs, mobile tab indicator, scroll-aware header, dialog swipe-to-dismiss, mobile rubber-band overscroll, theme transitions, and semantic toasts.

## Core Design Discipline

- **Two-Layer Liquid Glass:** Frosted glass (`.glass`) is reserved strictly for functional navigation chrome (`.rail`, `.topbar.is-scrolled`, `.tab-bar`). All content cards (`.sheet`), grouped lists, and wells stay opaque (`--bg-cell`, `--bg-2`).
- **Accessible by Default:** WCAG AA ≥ 4.5:1 ink/surface pairs, `44px` minimum touch targets, `tabular-nums` for counters/timers, `.skip-link`, ARIA landmarks, and hover rules gated behind `@media (hover: hover) and (pointer: fine)`.

## Quick Start (Web App)

1. Copy `resources/tokens.css`, `resources/shell.css`, and `resources/motion.js` into your project.
2. Inline `resources/theme-init.js` inside `<head>` before your stylesheets (adjust `STORAGE_KEY`).
3. Load stylesheets in order:
   ```html
   <link rel="stylesheet" href="styles/tokens.css" />
   <link rel="stylesheet" href="styles/shell.css" />
   <link rel="stylesheet" href="styles/app.css" />
   ```
4. Keep your project-specific styles in `styles/app.css` using only semantic tokens from `tokens.css`.

## Using as an Antigravity Skill

Clone or link this repository into your global Antigravity skills directory (`~/.gemini/config/skills/adel-app-design`):

```powershell
git clone https://github.com/adel-ozturk/adel-app-design.git C:\Dev\adel-app-design
New-Item -ItemType Junction -Path "$env:USERPROFILE\.gemini\config\skills\adel-app-design" -Target "C:\Dev\adel-app-design"
```

## License

[MIT](LICENSE)
