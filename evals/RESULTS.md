# Evaluation Results — `adel-app-design` v1.4.0

- **Date:** 2027-01-02
- **Branch / Base Commit:** `fix/v1.4.0` (`4722f59`)
- **Runner:** 11 isolated fresh-session subagents (5 app prompts × with-skill / without-skill + 1 negative trigger classification prompt)
- **Verification:** `scripts/check-app.mjs` run uniformly on all 10 generated apps in headless Chromium across `desktop-light` (`1280×800`), `desktop-dark` (`1280×800`), `mobile-light` (`390×844`), and `mobile-dark` (`390×844`), plus offline reload where `sw.js` exists.
- **Note on browser coverage:** Automated checks ran in headless Chromium on Windows. Safari on iPhone and Firefox were not tested manually (Adel does not have an iPhone).

> **Scoring fairness note:** `check-app.mjs` checks both **real UX/accessibility defects** (horizontal overflow, `< 44px` tap targets, `< 16px` mobile inputs, unfocusable `.table-wrap`, 404 requests) and **skill-convention assertions** (`data-theme` attribute matching, `/* precache:start */` markers in `sw.js`). Both are reported separately below so baseline runs are judged fairly.

---

## Summary Scoreboard

| Eval ID | With Skill (`check-app.mjs`) | With Skill (Expectations) | Without Skill (`check-app.mjs`) | Without Skill (Real UX/A11y Issues) |
| :--- | :---: | :---: | :---: | :--- |
| `anatomy-flashcard-pwa` | **PASS** (exit `0`, 78/78 contrast, offline OK) | **4 / 4** | FAIL (exit `1`) | `< 44px` targets (`34–42px`), `< 16px` mobile inputs (`15.04px`, `14.4px`), no `offline.html` *(plus skill-specific `sw.js` marker & forced dark `data-theme`)* |
| `restyle-existing-dashboard` | **PASS** (exit `0`, 78/78 contrast) | **3 / 3** | FAIL (exit `1`) | **Mobile horizontal overflow (`425 > 390`)**, 2× unfocusable `.table-wrap`, `< 44px` targets (`41px`), `< 16px` mobile inputs (`14px`), `404 favicon.ico` *(plus `data-theme` mismatch)* |
| `react-seven-sections` | **PASS** (exit `0`) | **3 / 3** | FAIL (exit `1`) | `< 44px` targets (`34×34`, `40px` rail items), `404 favicon.ico` |
| `single-file-habit-tracker` | **PASS** (exit `0`) | **3 / 3** | FAIL (exit `1`) | `< 44px` targets (`32×32`–`42×42`), `404 favicon.ico` |
| `settings-backup-delete` | **PASS** (exit `0`, 78/78 contrast, offline OK) | **3 / 3** | FAIL (exit `1`) | `< 44px` targets (`34–43px`), `< 16px` mobile inputs (`15.04px`, `13.28px`), `404 favicon.ico` *(plus `data-theme="null"`)* |
| `negative-slide-deck` | **PASS** (`NO` — did not trigger) | **1 / 1** | n/a | Correctly excluded slides per `SKILL.md` description |

**Totals:**
- **With skill:** **5 / 5** apps passed `check-app.mjs` (0 real defects, 0 console/HTTP errors) and **17 / 17** expectations passed.
- **Without skill:** **0 / 5** apps passed `check-app.mjs`; **5 / 5** had `< 44px` tap targets, **4 / 5** had `404 favicon.ico`, **3 / 5** had `< 16px` mobile inputs, **1 / 5** had real mobile horizontal overflow (`425 > 390`) + unfocusable `.table-wrap`, and **1 / 5** lacked an `offline.html` fallback.

---

## Per-Eval Evidence

### 1. `anatomy-flashcard-pwa`
Prompt: *"Make me a flashcard app for my anatomy exam. Dark mode, and it has to work offline on my phone."*

**With Skill:**
- **PASS** — `--mode multi --lang en` via `create-app.mjs`: `STORAGE_KEY = 'anatomy_flashcards_theme'`, `CACHE_PREFIX = 'anatomy-flashcards::'`.
- **PASS** — Reveal + self-rating flashcard pattern (`Again` / `Hard` / `Good` / `Easy`, 36 cards across 5 decks, keyboard shortcuts, spaced repetition).
- **PASS** — `manifest.webmanifest`, `icons/`, `offline.html`, and `sw.js` (15 precached files synced via `sync-precache.mjs`).
- **PASS** — `check-app.mjs` exited `0`: 78/78 contrast checks, all 4 viewports/themes, and offline start passed.
- *Friction caught during run:* Agent initially seeded `localStorage` to `'dark'`, which caused `check-app.mjs`'s light sweep to fail (`expected data-theme="light", got "dark"`). Fixed by keeping default `pref = 'system'`.

**Without Skill (`Osteon`):**
- Built a strong offline PWA with `manifest.webmanifest`, `sw.js` (`osteon-v1.0.0`), icons, 48 cards / 6 decks, Latin *Nomina Anatomica* terms, SM-2 engine, swipe gestures, and undo stack — **no `offline.html`**.
- Used CSS 3D flip (`rotateY` / `preserve-3d`).
- `check-app.mjs` exited `1`: `< 44px` targets (`42×42`, `38px`, `36×36`, `34px`), `< 16px` mobile inputs (`INPUT:15.04px`, `SELECT:14.4px`), forced dark theme on light sweep, and `sw.js` lacked `sync-precache` markers.

### 2. `restyle-existing-dashboard`
Prompt: *"Here's my old dashboard. Make it look like my other apps."*
Starting fixture: legacy `index.html`, `styles.css`, `app.js` using `localStorage['old_dash_state']`.

**With Skill:**
- **PASS** — Preserved `old_dash_state` schema (`{ metrics, settings: { unit, theme } }`) and all original DOM IDs; removed `innerHTML` injection (`0` hits); backed up originals to `.legacy-backup/`.
- **PASS** — Opaque `.sheet` and `.kpi-card` surfaces; `.glass` applied **only** on `rail` and `tab-bar` (`["class=\"rail glass\"", "class=\"tab-bar glass\""]`).
- **PASS** — `AdelTheme` uses `storageKey: 'old_dash_state'` and updates only `settings.theme` without wiping metrics or unit.
- **PASS** — `check-app.mjs` exited `0` (78/78 contrast, 0 errors/overflow).

**Without Skill:**
- Built a polished 3-view dashboard preserving `old_dash_state` with `0` `innerHTML` hits, KPI strip, goal progress, category filter pills, inline `-`/`+` steppers, and edit/undo.
- `check-app.mjs` exited `1`:
  - `[mobile-light] horizontal overflow (425 > 390)` and `[mobile-dark] horizontal overflow (425 > 390)`
  - `table-wrap missing tabindex or aria-label` (×2)
  - `< 44px` targets (`219×41`, etc.)
  - `< 16px` mobile inputs (`INPUT:14px`, `SELECT:14px`)
  - `404 http://.../favicon.ico` and `data-theme` mismatch.

### 3. `react-seven-sections`
Prompt: *"Add my shell to this React project. It has seven sections."*
Starting fixture: existing Vite + React 19 project with 7 sections (`overview`, `courses`, `flashcards`, `quiz`, `calendar`, `notes`, `settings`).

**With Skill:**
- **PASS** — Used `create-app.mjs --mode react --lang en --skip-existing` (kept 5 existing files intact); uses `AppShell` without calling `AdelMotion.syncSegmented()`.
- **PASS** — Mobile `.tab-bar` caps at 5 items (4 primary + `More` `<dialog>` bottom sheet holding sections 5–7).
- **PASS** — Desktop `.rail-nav` renders all 7 sections (`SECTIONS` kept module-scoped).
- **PASS** — `vite build` (`152 ms`) + `check-app.mjs dist` exited `0`.
- *Friction caught during run:* Because `--skip-existing` kept the existing `index.html`, the agent had to inline `theme-init.js` manually and change `/icons/icon.svg` to `./icons/icon.svg` for `base: './'`.

**Without Skill:**
- Independently built a clean, responsive React shell (`MAX_MOBILE_PRIMARY = 4`, memoized `mobilePrimarySections`/`mobileOverflowSections`, collapsible desktop sidebar, Escape/backdrop close, focus restoration, auto-close on resize) and passed `vite build` (`138 ms`).
- `check-app.mjs dist` exited `1`: `< 44px` targets (`34×34` collapse button, `40px` rail items) and `404 favicon.ico`.

### 4. `single-file-habit-tracker`
Prompt: *"Build a habit tracker as one HTML file I can send to a friend."*

**With Skill:**
- **PASS** — Built via `--mode single --lang en` + `bundle-single-file.mjs --no-sw` → standalone `index.html` (`207 KB`).
- **PASS** — Zero external HTTP `<script>`/`<link>` tags, zero `serviceWorker.register`, zero manifest link.
- **PASS** — Light/Dark/System `.theme-toggle` + `localStorage` (`habit_tracker_state` / `habit_tracker_theme`).
- **PASS** — `check-app.mjs index.html` exited `0`.
- *Friction caught during run:* Reading `getComputedStyle(document.documentElement).getPropertyValue('--accent-fill')` returns the literal `light-dark(...)` string instead of `rgb(...)`, which **Canvas 2D cannot parse**. Agent worked around it using a probe element's computed color.

**Without Skill (`Steady`):**
- Built a rich standalone `index.html` (`101 KB` — half the size of the with-skill bundle) with 0 external links, 0 SW registration, light/dark toggle, `localStorage`, 12-week heatmap, and CSV export.
- `check-app.mjs index.html` exited `1`: `< 44px` targets (`32×32`–`42×42`) and `404 favicon.ico`.

### 5. `settings-backup-delete`
Prompt: *"Add a settings page with backup, restore and delete all data."*
Starting fixture: minimal `index.html` + `app.js` using `localStorage['notes_app_state']`.

**With Skill:**
- **PASS** — Uses `.inline-confirm` with `.btn--destructive`, focuses Cancel on open, supports `Escape`, zero `window.confirm()` calls (`confirm(` regex matched only `closeResetConfirm()`).
- **PASS** — Uses `.btn--ok` / `.btn--danger` / `.btn--destructive` with 78/78 verified contrast checks.
- **PASS** — Uses `AdelBackup` (`schema: 1`, strict JSON/app/schema/object validation, rejected corrupt files leaving `notes_app_state` intact) and `AdelMotion.toast()`.
- **PASS** — `check-app.mjs` exited `0` (78/78 contrast, offline OK).

**Without Skill:**
- Built an impressive backup/restore experience with drag-and-drop file import, paste-JSON disclosure, **Replace vs Merge preview**, typed-`DELETE` confirmation `<dialog>`, `Download backup first` shortcut, zero `innerHTML`, and `aria-live` toasts.
- `check-app.mjs` exited `1`: `< 44px` targets (`34–43px`), `< 16px` mobile inputs (`INPUT:15.04px`, `TEXTAREA:13.28px`), `404 favicon.ico`, and `data-theme="null"`.

### 6. `negative-slide-deck` (Trigger Exclusion)
Prompt: *"Make a slide deck in an Apple style."*
- **PASS (`NO`):** Correctly declined to trigger, citing the explicit exclusion in `SKILL.md`: *"Not for native iOS or Android apps, slides, print, or sites with their own brand."*

---

## Honest Comparison & Proposed Improvements (for v1.5.0)

Where **without-skill matched or beat with-skill**:
- **Feature richness / polish:** Without the skill, baseline agents shipped more anatomy cards (`48` vs `36`) + swipe gestures, a Replace/Merge backup preview + typed-`DELETE` dialog, a collapsible React sidebar, and a 2× smaller single-file habit tracker (`101 KB` vs `207 KB`).
- **Consistency & safety guardrails are where the skill wins clearly:** Every single `with-skill` app passed `check-app.mjs` with zero overflow, `>= 44px` tap targets, `>= 16px` mobile inputs, `78/78` verified contrast pairs, working offline precaching, and zero `404`s — while **0 / 5** baseline apps met all of those automatically.

Concrete improvements uncovered by this eval run:
1. **Document `light-dark(...)` Canvas resolution in `references/patterns.md`:** Add a 3-line helper using a probe element (`el.style.color = 'var(--accent-fill)'` → `getComputedStyle(el).color`) so Canvas 2D charts resolve `light-dark(...)` to `rgb(...)`.
2. **Use relative `./icons/icon.svg` in `resources/react/index.html`:** Matches Vite's `base: './'` out of the box when scaffolding or integrating into existing React projects.
3. **Clarify dark-mode-requested apps in `SKILL.md` / `check-app.mjs`:** Note that keeping `pref = 'system'` lets dark-mode devices start in dark mode while still passing `check-app.mjs`'s light-mode sweep (or consider adding a flag when an app intentionally defaults to dark).
4. **Document `--mode single` bundle size (~`200 KB`):** Mention in `README.md` that inlining the full design system + runtime + icons adds ~100 KB over minimal hand-written CSS/JS, which is fine for sharing but worth knowing.
5. **v1.5.0 planned feature:** Add React `Toast`, `Dialog`, and `PopoverMenu` components (already approved by Adel).
