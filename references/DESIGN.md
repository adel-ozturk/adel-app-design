---
name: Adel App Design System
description: Apple HIG & Liquid Glass design language for focused web apps, study trainers, and interactive dashboards.
colors:
  accent-light: "#007aff"
  accent-dark: "#0a84ff"
  accent-fill-light: "#0071ec"
  accent-fill-dark: "#0974df"
  accent-hover-light: "#005ec4"
  accent-hover-dark: "#0761bd"
  accent-text-light: "#0055b3"
  accent-text-dark: "#78bfff"
  accent-soft-light: "#e8f2ff"
  canvas-grouped-light: "#f2f2f7"
  surface-cell-light: "#ffffff"
  label-light: "#000000"
  canvas-grouped-dark: "#000000"
  surface-cell-dark: "#1c1c1e"
  surface-elevated-dark: "#2c2c2e"
  label-dark: "#ffffff"
  ok-light: "#34c759"
  ok-text-light: "#126129"
  warn-light: "#ff9500"
  warn-text-light: "#8a4300"
  bad-light: "#ff3b30"
  bad-fill-light: "#de332a"
  bad-fill-dark: "#d83b31"
  bad-text-light: "#b42318"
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
    backgroundColor: "{colors.accent-fill-light}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover-light}"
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

A calm, high-contrast Apple Human Interface Guidelines workspace built for sustained focus and rapid task execution. Functional navigation chrome floats in restrained Liquid Glass (`--glass-blur`: `blur(24px) saturate(180%)`), while every piece of content, data table, interactive plot, and form rests on solid, opaque surfaces with crisp responsive borders (`--border-width`: `1px` at 1x, `0.5px` at `≥ 2dppx`).

The aesthetic rejects decorative gradients, neon dark modes, generic SaaS drop shadows, and glass-on-glass clutter. Instead, clarity comes from tonal separation (`--bg-grouped` vs. `--bg-cell` vs. `--bg-2`), optical spacing (`--space-*`), tabular numerals, and physically grounded motion (`--ease-out` and `--ease-sheet`).

**Key Characteristics:**
- **Two-Layer Material Discipline:** Liquid Glass only on chrome (`.rail`, `.topbar.is-scrolled`, `.tab-bar`); opaque cards and wells for all content.
- **Single-Source Light/Dark Tokens:** Powered by CSS `light-dark()` + `color-scheme: light dark` in `tokens.css` — zero duplicated dark-mode blocks, automatic OS preference fallback even without JavaScript.
- **Verified WCAG AA Contrast:** Dedicated text/fill pairs (≥ 4.5:1) and non-text UI controls (≥ 3.0:1) verified in both Light and Dark themes via `scripts/check-contrast.mjs [path]`.
- **Fluid, Interruptible Micro-Interactions:** Tactile press scale (`0.93–0.975`) with minimum hold duration, sliding segmented thumbs, scroll-aware glass topbar, and native `<dialog>` bottom-sheet swipe-to-dismiss with animated `Escape` and backdrop light-dismiss.
- **Zero-Build Native Web:** Pure CSS custom properties, native `<dialog>`, native `[popover]`, `@starting-style`, and lightweight vanilla JS.

## Colors

High-clarity iOS/macOS system neutrals paired with Apple System Blue (`#007aff` light / `#0a84ff` dark) and WCAG-checked semantic status pairs.

### Primary
- **System Blue (`--accent`)**: `#007aff` (light) / `#0a84ff` (dark) — focus outlines, active icons, interactive indicators.
- **Action Blue (`--accent-fill` / `--accent-hover`)**: `#0071ec` / `#005ec4` (light); `#0974df` / `#0761bd` (dark) — primary button fills & hovers with guaranteed ≥ 4.5:1 contrast against `--accent-ink` (`#ffffff`).
- **Accessible Blue Ink (`--accent-text`)**: `#0055b3` (light) / `#78bfff` (dark) — links, active tab labels, and secondary buttons inside `.well` and `.inline-confirm` (all ≥ 4.5:1, including hover).
- **Blue Tint (`--accent-soft`)**: `#e8f2ff` (light) / `rgba(10, 132, 255, 0.18)` (dark) — selected chips, active tabs, callout fills.

### Semantic Status
- **Success (`--ok` / `--ok-bg` / `--ok-text`)**: `#34c759` / `#eaf8ee` / `#126129` (light); `#30d158` / `rgba(48, 209, 88, 0.16)` / `#5ee37d` (dark).
- **Warning (`--warn` / `--warn-bg` / `--warn-text`)**: `#ff9500` / `#fff5e5` / `#8a4300` (light); `#ff9f0a` / `rgba(255, 159, 10, 0.16)` / `#ffbe4d` (dark).
- **Danger (`--bad` / `--bad-fill` / `--bad-bg` / `--bad-text`)**: `#ff3b30` / `#de332a` / `#feeceb` / `#b42318` (light); `#ff453a` / `#d83b31` / `rgba(255, 69, 58, 0.18)` / `#ff8a82` (dark).

### Neutral
- **Grouped Canvas (`--bg-grouped`)**: `#f2f2f7` (light) / `#000000` (dark) — page backdrop behind opaque sheets.
- **Content Surface (`--bg-cell`)**: `#ffffff` (light) / `#1c1c1e` (dark) — primary opaque cards, dialogs, popovers, and toast backings.
- **Secondary Well (`--bg-2`)**: `#f2f2f7` (light) / `#2c2c2e` (dark) — nested wells, table headers, note boxes, and muted inputs.
- **Labels (`--label` / `--label-2`)**: `#000000` / `rgba(60, 60, 67, 0.78)` (light); `#ffffff` / `rgba(235, 235, 245, 0.74)` (dark) — guarantees ≥ 4.8:1 even for neutral badges inside `.well` or on `--bg-grouped`.
- **Separators (`--separator` / `--separator-strong`)**: `rgba(60, 60, 67, 0.22)` / `0.36` (light); `rgba(84, 84, 88, 0.58)` / `rgba(120, 120, 128, 0.52)` (dark).

### Named Rules
- **The Two-Layer Material Rule:** Glass (`--glass-bg` + `--glass-blur`) belongs strictly on persistent navigation chrome. Content sheets are always opaque `--bg-cell`. Under `prefers-reduced-transparency: reduce` or `@supports not (backdrop-filter: blur(1px))`, `--glass-bg` automatically falls back to solid `--bg-elevated` and `--glass-blur` to `none`.
- **The Opaque Toast Backing Rule:** Floating semantic toasts composite `--ok-bg` / `--warn-bg` / `--bad-bg` / `--accent-soft` over opaque `--bg-cell` (`linear-gradient(var(--ok-bg), var(--ok-bg)), var(--bg-cell)`) so dark-mode toasts never become translucent over underlying text.
- **The Accessible Ink Pair Rule:** Never place raw `--accent`, `--ok`, or `--warn` directly as small body text on light backgrounds; always use `--accent-text`, `--ok-text`, `--warn-text`, or `--bad-text`.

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

## Layout & Spacing

- **Spacing Scale:** `--space-xs: 6px`, `--space-sm: 10px`, `--space-md: 16px`, `--space-lg: 20px`, `--space-xl: 28px`.
- **App Shell:** Flex container with fixed desktop `.rail` (`--rail-width: 260px`) at `≥ 900px` and `.workspace` (`margin-left: 260px`).
- **Content Container (`.main-canvas`):** Centered `max-width: 1180px`, fluid horizontal padding `clamp(14px, 3.5vw, 28px)`, bottom clearance for the floating mobile tab bar + `env(safe-area-inset-bottom)`.
- **Vertical Rhythm (`.view-stack`):** `16px` mobile / `18px` desktop vertical stack gap between major `.sheet` surfaces.
- **Breakpoints:**
  - `≥ 900px`: Desktop sidebar rail visible; mobile floating tab bar and `.topbar-icon-btn--mobile` hidden.
  - `≤ 720px`: Multi-column `.split-grid` collapses to 1 column; `.kpi-grid` uses 2 columns (4 columns at `≥ 720px`).
  - `≤ 639px`: Native `<dialog class="modal-dialog">` docks to bottom as a swipe-dismissible mobile sheet (`border-radius: 24px 24px 0 0`).
  - `≤ 600px`: Compact topbar (theme label hidden, `44px` icon targets), tighter card padding (`16px`).

## Elevation, Depth & Shapes

Tonal layering leads; shadows are structural and whisper-quiet, paired with `--border-width` (`1px` on 1x displays, `0.5px` on `≥ 2dppx` HiDPI) borders and an inner top highlight (`--card-highlight`).

- **Shadow Vocabulary:** `--shadow-sm` (sheets, active segmented thumbs), `--shadow-md` (modals, popovers, toasts), `--shadow-glass` (Liquid Glass rail & scrolled topbar), `--shadow-tabbar` (floating mobile pill tab bar).
- **Radius Scale:** `--radius-xs: 6px`, `--radius-sm: 10px`, `--radius-md: 14px`, `--radius-lg: 22px`, `--radius-pill: 999px`, `28px` (floating mobile tab bar).

## Components

- **Buttons (`.btn`):** Tactile, `44px` min-height (`--radius-md`, `font-weight: 600`). Compact variants (`.btn--sm` at `36px`, `.btn--xs` at `32px`, `.chip` at `36px`, `.toast-close` at `30px`) keep crisp visual density while expanding their interactive hit area to **≥ 44×44px** via invisible `::after` pseudo-elements (matching `.segmented-btn::before`). Variants: `--primary`, `--secondary`, `--ghost`, `--ok`, `--danger`, `--destructive`, `--cta`.
- **KPI Cards (`.kpi-grid`, `.kpi-card`, `.kpi-label`, `.kpi-value`, `.kpi-bar`):** Opaque 2-up (mobile) / 4-up (desktop) metric cards with tabular numerals and optional progress bars.
- **Segmented Controls (`.segmented`):** Recessed `--segment-track` container (`11px` radius) with a sliding `.seg-thumb` pill animated via `240ms var(--ease-sheet)`.
- **Opaque Sheets, Wells & Lists (`.sheet`, `.well`, `.ios-list`, `.ios-row`):** Solid `--bg-cell` cards with inset hairlines; `.sheet--flush` for edge-to-edge list layouts.
- **Form Controls:** `.search-input`, `.text-input`, `.select-input`, `.textarea` (`44px` min-height); toggle switch (`.switch-row` + `<input type="checkbox" role="switch" class="switch">`); custom checkbox & radio (`.check-label` + `.checkbox` / `.radio` with `:indeterminate` and Forced Colors support).
- **Loading States:** `.skeleton` / `.skeleton-line` shimmer placeholders and `.spinner` / `.spinner--lg` indicators.
- **Popover / Dropdown Menus (`.popover-menu`, `.menu-item`, `.menu-divider`):** Native `[popover]` top-layer menus with `@starting-style` entrance and `transition-behavior: allow-discrete`. `.menu-item` uses `40px` height on fine pointers and `44px` on `@media (pointer: coarse)`.
- **Scroll-Aware Topbar (`.topbar`):** Blends seamlessly with `--bg-grouped` at `scrollY <= 8`, transitioning to frosted `.glass` (`.is-scrolled`) when content passes beneath.
- **Floating Mobile Tab Bar (`.tab-bar`):** Centered `min(94vw, 400px)` pill (**max 5 items**) with sliding `.tab-bar-indicator` and optional `.tab-badge`.
- **Modal / Bottom Sheet (`.modal-dialog`):** Native `<dialog closedby="any">` wired via `AdelMotion.wireDialog()` for `@starting-style` entrance, dynamic exit duration (`getAnimations()` / `transitionend`), smooth mobile swipe-to-dismiss without jump-back, animated `Escape` cancel, and backdrop light-dismiss.
- **Toasts (`.toast`):** Opaque-backed semantic variants (`--ok`, `--warn`, `--danger`, `--info`), close button, hover/focus pause, `role="alert"` + persistent by default for `danger`.

## Do's and Don'ts

**Do:**
- Start from `resources/shell-template.html` and keep outer shell chrome persistent while updating only `#view-root`.
- Gate every `:hover` rule inside `@media (hover: hover) and (pointer: fine)`.
- Run `node scripts/check-contrast.mjs` after changing any color token.
- Pair every visual indicator with accessible text, `aria-label`, or `aria-live` announcements, and use `tabular-nums` on numeric readouts.

**Don't:**
- Never apply `.glass` or `backdrop-filter` to content cards, list rows, or form wells.
- Never exceed 5 items in the mobile `.tab-bar`.
- Never add non-passive document-level `touchmove` scroll hijackers (let native OS overscroll handle rubber-banding).
- Never run `AdelMotion.syncSegmented()` on React/Vue/Svelte-managed DOM.
- Never ship unguarded `window.confirm()` / `window.alert()` dialogs — use `.inline-confirm` or `<dialog class="modal-dialog">`.
