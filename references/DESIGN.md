---
name: Adel App Design System
description: Apple HIG & Liquid Glass design language for focused web apps, study trainers, and interactive dashboards.
colors:
  accent: "#007aff"
  accent-fill: "#0071ec"
  accent-hover: "#005ec4"
  accent-text: "#0062ce"
  accent-soft: "#e8f2ff"
  canvas-grouped-light: "#f2f2f7"
  surface-cell-light: "#ffffff"
  label-light: "#000000"
  canvas-grouped-dark: "#000000"
  surface-cell-dark: "#1c1c1e"
  surface-elevated-dark: "#2c2c2e"
  label-dark: "#ffffff"
  ok: "#34c759"
  ok-text-light: "#126129"
  warn: "#ff9500"
  warn-text-light: "#8a4300"
  danger: "#ff3b30"
  danger-fill: "#de332a"
  danger-text-light: "#b42318"
typography:
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.48
  headline:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  section:
    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.1875rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.02em"
  mono:
    fontFamily: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace'
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.55
rounded:
  xs: "6px"
  sm: "10px"
  md: "14px"
  lg: "22px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "10px"
  md: "16px"
  lg: "20px"
  xl: "28px"
components:
  button-primary:
    backgroundColor: "{colors.accent-fill}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  sheet:
    backgroundColor: "{colors.surface-cell-light}"
    rounded: "{rounded.lg}"
    padding: "20px 22px"
  well:
    backgroundColor: "{colors.canvas-grouped-light}"
    rounded: "{rounded.md}"
    padding: "14px 16px"
---

# Design System: Adel App Design System

## Overview

**Creative North Star: "Tactile Precision Studio"**

A calm, high-contrast Apple Human Interface Guidelines workspace built for sustained focus and rapid task execution. Functional navigation chrome floats in restrained Liquid Glass (`backdrop-filter: blur(24px) saturate(180%)`), while every piece of study content, data table, interactive plot, and form rests on solid, opaque surfaces with crisp hairline borders.

The aesthetic rejects decorative gradients, neon dark modes, generic SaaS drop shadows, and glass-on-glass clutter. Instead, clarity comes from tonal separation (`--bg-grouped` vs. `--bg-cell` vs. `--bg-2`), optical spacing, tabular numerals, and physically grounded spring-like motion (`--ease-out` and `--ease-sheet`).

**Key Characteristics:**
- **Two-Layer Material Discipline:** Liquid Glass only on chrome (`.rail`, `.topbar.is-scrolled`, `.tab-bar`); opaque cards and wells for all content.
- **WCAG AA ≥ 4.5:1 Contrast:** Dedicated accessible text/fill pairs (`--accent-text`, `--ok-text`, `--warn-text`, `--bad-text`) in both Light and Dark themes.
- **Fluid, Interruptible Micro-Interactions:** Tactile press scale (`0.94–0.975`) with minimum hold duration, sliding segmented thumbs, scroll-aware glass topbar, and mobile bottom-sheet swipe-to-dismiss.
- **Zero-Build Native Web:** Pure CSS custom properties, native `<dialog>`, `@starting-style`, and lightweight vanilla JS.

## Colors

High-clarity iOS/macOS system neutrals paired with Apple System Blue (`#007aff` light / `#0a84ff` dark) and WCAG-checked semantic status pairs.

### Primary
- **System Blue (`--accent`)**: `#007aff` (light) / `#0a84ff` (dark) — focus outlines, active icons, interactive indicators.
- **Action Blue (`--accent-fill`)**: `#0071ec` (light) / `#0974df` (dark) — primary button fills with guaranteed ≥ 4.5:1 contrast against white ink.
- **Accessible Blue Ink (`--accent-text`)**: `#0062ce` (light) / `#56abff` (dark) — links, active tab labels, and tinted pill text.
- **Blue Tint (`--accent-soft`)**: `#e8f2ff` (light) / `rgba(10, 132, 255, 0.18)` (dark) — selected chips, active tabs, callout fills.

### Semantic Status
- **Success (`--ok-bg` / `--ok-text` / `--green`)**: `#eaf8ee` / `#126129` / `#34c759` (light); `rgba(48, 209, 88, 0.16)` / `#5ee37d` / `#30d158` (dark).
- **Warning (`--warn-bg` / `--warn-text` / `--orange`)**: `#fff5e5` / `#8a4300` / `#ff9500` (light); `rgba(255, 159, 10, 0.16)` / `#ffbe4d` / `#ff9f0a` (dark).
- **Danger (`--bad-bg` / `--bad-text` / `--red-fill`)**: `#feeceb` / `#b42318` / `#de332a` (light); `rgba(255, 69, 58, 0.18)` / `#ff8a82` / `#d83b31` (dark).

### Neutral
- **Grouped Canvas (`--bg-grouped`)**: `#f2f2f7` (light) / `#000000` (dark) — page backdrop behind opaque sheets.
- **Content Surface (`--bg-cell`)**: `#ffffff` (light) / `#1c1c1e` (dark) — primary opaque cards, dialogs, and canvas plots (`--canvas-bg`).
- **Secondary Well (`--bg-2`)**: `#f2f2f7` (light) / `#2c2c2e` (dark) — nested wells, table headers, note boxes, and muted inputs.
- **Labels (`--label` / `--label-2`)**: `#000000` / `rgba(60, 60, 67, 0.73)` (light); `#ffffff` / `rgba(235, 235, 245, 0.68)` (dark).
- **Hairline Separators (`--separator` / `--separator-strong`)**: `rgba(60, 60, 67, 0.24)` / `0.36` (light); `rgba(84, 84, 88, 0.60)` / `rgba(120, 120, 128, 0.52)` (dark).

### Named Rules
- **The Two-Layer Material Rule:** Glass (`--glass-bg`) belongs strictly on persistent navigation chrome. Content sheets are always opaque `--bg-cell`.
- **The Accessible Ink Pair Rule:** Never place raw `--accent`, `--green`, or `--orange` directly as small body text on light backgrounds; always use `--accent-text`, `--ok-text`, `--warn-text`, or `--bad-text`.

## Typography

**System Sans (`--font-sans`):** `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` — zero font-loading latency, native platform optical rendering.
**System Mono (`--font-mono`):** `ui-monospace, "SF Mono", Menlo, Consolas, monospace` with ligatures disabled (`font-variant-ligatures: none`) for code, formulas, timers, and numeric readouts.

### Hierarchy
- **Hero / Page Title** (`700`, `1.25rem`, `line-height: 1.25`, `letter-spacing: -0.02em`, `text-wrap: balance`): Primary view heading.
- **Topbar Title** (`700`, `1.125rem`, `letter-spacing: -0.02em`): Sticky header context title.
- **Section Heading (`h2`)** (`600`, `1.1875rem`, `letter-spacing: -0.02em`): Card and section titles.
- **Subsection (`h3`)** (`600`, `1rem`, `letter-spacing: -0.015em`): Group headers and list titles.
- **Body** (`400`, `0.9375rem` / `15px`, `line-height: 1.48`): Default reading copy; prose constrained to `68–72ch`.
- **Meta / Label** (`500–600`, `0.75rem–0.84rem`, `font-variant-numeric: tabular-nums`): Badges, KPI labels, timestamps, counters.

## Layout

- **App Shell:** Flex container with fixed desktop `.rail` (`--rail-width: 260px`) at `≥ 900px` and `.workspace` (`margin-left: 260px`).
- **Content Container (`.main-canvas`):** Centered `max-width: 1180px`, fluid horizontal padding `clamp(14px, 3.5vw, 28px)`, bottom clearance for the floating mobile tab bar + `env(safe-area-inset-bottom)`.
- **Vertical Rhythm (`.view-stack`):** `16px` mobile / `18px` desktop vertical stack gap between major `.sheet` surfaces.
- **Breakpoints:**
  - `≥ 900px`: Desktop sidebar rail visible; mobile floating tab bar and topbar sync button hidden.
  - `≤ 720px`: Multi-column `.split-grid` collapses to 1 column.
  - `≤ 639px`: Native `<dialog class="modal-dialog">` docks to bottom as a swipe-dismissible mobile sheet (`border-radius: 24px 24px 0 0`).
  - `≤ 600px`: Compact topbar (theme label hidden, `44px` icon targets), tighter card padding (`16px`).

## Elevation & Depth

Tonal layering leads; shadows are structural and whisper-quiet, paired with `0.5px` hairline borders and a `0.5px` inner top highlight (`--card-highlight`).

- **Shadow Vocabulary:**
  - `--shadow-sm`: `0 1px 2px rgba(0, 0, 0, 0.05)` (light) / `0.32` (dark) — opaque content sheets and active segmented thumbs.
  - `--shadow-md`: `0 12px 32px rgba(0, 0, 0, 0.14), 0 2px 6px rgba(0, 0, 0, 0.06)` — modals and floating toasts.
  - `--shadow-glass`: `inset 0 1px 0 var(--glass-highlight), 0 1px 3px rgba(0, 0, 0, 0.07)` — Liquid Glass chrome.
  - `--shadow-tabbar`: `inset 0 1px 0 var(--glass-highlight), 0 8px 28px rgba(0, 0, 0, 0.14)` — floating mobile pill tab bar.

## Shapes

- **Radius Scale:** `--radius-xs: 6px` (code pills, kbd, micro-badges), `--radius-sm: 10px` (compact buttons, nav items, inputs inside bars), `--radius-md: 14px` (buttons, wells, inputs, toasts), `--radius-lg: 22px` (sheets, dialogs, main cards), `--radius-pill: 999px` (chips, badges, icon buttons, progress tracks), `28px` (floating mobile tab bar).
- **Borders:** `0.5px solid var(--separator)` on cards, headers, and list dividers; `0.5px solid var(--glass-border)` on Liquid Glass chrome.

## Components

- **Buttons (`.btn`):** Tactile, `44px` min-height (`36px` `.btn--sm`, `32px` `.btn--xs`), `--radius-md`, `font-weight: 600`. Variants: `--primary`, `--secondary`, `--ghost`, `--ok`, `--danger`, `--destructive`, `--cta`. Active/pressed scales to `0.97` over `140ms var(--ease-out)`.
- **Segmented Controls (`.segmented`):** Recessed `--segment-track` container (`11px` radius) with a sliding `.seg-thumb` pill animated via `240ms var(--ease-sheet)` (`cubic-bezier(0.32, 0.72, 0, 1)`).
- **Opaque Sheets & Wells (`.sheet`, `.well`, `.ios-list`):** Solid `--bg-cell` cards with `20px 22px` padding (`.sheet--flush` for edge-to-edge list rows separated by inset `0.5px` hairlines).
- **Inputs (`.search-input`, `.text-input`, `.select-input`, `.textarea`):** `44px` min-height, `--fill-2` background, `--radius-md`, focus ring `border-color: var(--accent)` + `0 0 0 3px var(--accent-soft)`.
- **Scroll-Aware Topbar (`.topbar`):** Blends seamlessly with `--bg-grouped` at `scrollY <= 8`, transitioning to frosted `.glass` (`.is-scrolled`) when content passes beneath.
- **Floating Mobile Tab Bar (`.tab-bar`):** Centered `min(94vw, 400px)` pill with sliding `.tab-bar-indicator` and optional `.tab-badge`.
- **Modal / Bottom Sheet (`.modal-dialog`):** Native `<dialog>` with `@starting-style` entrance, `.is-closing` exit, blurred backdrop, and mobile swipe-to-dismiss handle.
- **Toasts (`.toast`):** Bottom-right stack (shifted above `.tab-bar` on `< 900px`), semantic variants (`--ok`, `--warn`, `--danger`, `--info`), `@starting-style` slide-in and `.is-leaving` fade-out.

## Do's and Don'ts

**Do:**
- Gate every `:hover` rule inside `@media (hover: hover) and (pointer: fine)`.
- Keep `index.html` shell chrome persistent and update only `#view-root` / targeted regions so sliding indicators, focus, and dialogs never flicker.
- Pair every visual indicator with accessible text, `aria-label`, or `aria-live` announcements.
- Use `tabular-nums` on all percentages, fractions, countdowns, and table numbers.

**Don't:**
- Never apply `.glass` or `backdrop-filter` to content cards, list rows, or form wells.
- Never ship unguarded `window.confirm()` / `window.alert()` dialogs — use `.inline-confirm` or `<dialog class="modal-dialog">`.
- Never use raw bright accent colors for small light-mode text without checking 4.5:1 contrast.
- Never leave `prefers-reduced-motion: reduce`, `prefers-reduced-transparency: reduce`, or `prefers-contrast: more` unhandled.
