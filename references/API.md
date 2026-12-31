# Public API Reference

Runtime reference for `resources/theme-init.js`, `resources/motion.js` (`window.AdelMotion` and `window.AdelTheme`), and `resources/sw-template.js`.

All runtime modules are zero-dependency vanilla JavaScript targeting modern browsers. For React, Vue, Svelte, or other virtual-DOM frameworks, import `resources/tokens.css` and `resources/shell.css` only — do **not** call `AdelMotion.syncSegmented()` on framework-managed DOM.

---

## `resources/theme-init.js` (Inline `<head>` Snippet)

Place inline in `<head>` immediately after `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color">`, **before** any `<link rel="stylesheet">`.

### Storage Contract
- Default key: `'adel_app_theme'` (override `STORAGE_KEY` if integrating with an existing app store).
- Accepted `localStorage` values:
  - Plain string: `'light' | 'dark' | 'system'`
  - JSON state object: `{ "settings": { "theme": "light" | "dark" | "system" } }`
  - Missing, invalid, or throwing `localStorage` gracefully defaults to `'system'`.

### Side Effects on `document`
- Sets `data-theme="light" | "dark"` (resolved theme) on `<html>`.
- Sets `data-theme-pref="system" | "light" | "dark"` (user preference) on `<html>`.
- Syncs `<meta name="color-scheme">` (`'light dark'`, `'light'`, or `'dark'`).
- Syncs `<meta name="theme-color">` (`'#000000'` dark / `'#F2F2F7'` light).

---

## `window.AdelTheme`

### `AdelTheme.init(options)`

Initializes the 3-way theme controller (`system → light → dark`), wires click delegation, listens live to OS color-scheme changes, and syncs across browser tabs via the `storage` event.

**Options:**
| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `storageKey` | `string` | `'adel_app_theme'` | `localStorage` key (matches `theme-init.js`). |
| `toggleSelector` | `string` | `'.theme-toggle'` | Selector for theme cycle button(s). |
| `labels` | `{ system, light, dark }` | `{ system: 'System', light: 'Light', dark: 'Dark' }` | Localized labels for `.theme-toggle-label` and `aria-label`. |
| `onChange` | `(state: { preference, resolved }) => void` | `undefined` | Optional callback fired whenever preference or resolved theme changes. |

**Returns `ThemeController`:**
| Method | Signature | Behavior |
| :--- | :--- | :--- |
| `getPreference()` | `() => 'system' \| 'light' \| 'dark'` | Returns the stored user preference. |
| `getResolved()` | `() => 'light' \| 'dark'` | Returns the active computed theme. |
| `setTheme(pref, opts?)` | `(pref: string, opts?: { persist?: boolean, animate?: boolean, toggleBtn?: Element \| null }) => { preference, resolved }` | Sets theme explicitly. `persist: false` skips `localStorage` write; `animate: true` runs `AdelMotion.applyThemeTransition(toggleBtn)`. |
| `cycle(toggleBtn?)` | `(toggleBtn?: Element \| null) => { preference, resolved }` | Cycles `system → light → dark → system`, persists, and animates. |
| `destroy()` | `() => void` | Removes `click`, `matchMedia` `change`, and `storage` listeners. |

---

## `window.AdelMotion`

### `prefersReducedMotion()`
Returns `boolean` reflecting `matchMedia('(prefers-reduced-motion: reduce)').matches`.

### `initPressFeedback(extraSelector?)`
Registers passive pointer listeners (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) to apply `.is-pressed` with a minimum `90ms` hold duration and cancel when dragged `> 10px`.
- Default selector: `'button:not(:disabled), a.btn, a.chip, label.btn, .ios-row'`
- Also tracks the most recent `[data-seg-id]` container interacted with so `syncSegmented()` animates only user-triggered changes.

### `syncSegmented(root?, opts?)`
Measures active options inside every `[data-seg-id]` container within `root` (default `document`) and positions or slides `<span class="seg-thumb">`.
- Active selectors checked in order: `:scope > .is-active`, `:scope > [aria-selected="true"]`, `:scope > [aria-pressed="true"]`.
- **Options:** `{ instant?: boolean, forceAnimate?: boolean }`.
- Pass `{ instant: true }` on initial paint and `window.resize`.
- **DOM note:** Imperatively inserts `<span class="seg-thumb" aria-hidden="true">` — do not call on VDOM-managed containers.

### `initScrollEdgeHeader(topbarSelector?)`
Toggles `.is-scrolled` on `topbarSelector` (default `'.topbar'`) when `window.scrollY > 8` using a passive scroll listener. Returns a `sync()` function to re-evaluate manually.

### `updateTabIndicator(barEl, indicatorEl, animate?)`
Positions `.tab-bar-indicator` (`indicatorEl`) behind the active `.tab-item` inside `barEl` (`.tab-item.is-active` or `.tab-item[aria-current="page"]`). Pass `animate = false` on first render / resize, `true` on user tab switches.

### `closeDialogAnimated(dialogEl, opts?)`
Plays the exit transition on an open `<dialog>` before calling `dialogEl.close()`.
- **Options:**
  - `fromSwipe?: boolean` — preserves current inline `transform` drag offset so mobile bottom sheets slide down cleanly to `100%` without jumping back to `0px`.
  - `returnValue?: string` — optional value passed to `dialogEl.close(returnValue)`.
- Uses `getAnimations()` (with `transitionend` and timeout fallback) to match CSS durations automatically. Closes immediately when `prefers-reduced-motion: reduce` is active.

### `initDialogSwipeDismiss(dialogEl, onClose?)`
Adds touch swipe-to-dismiss to `.modal-header` for viewports `< 640px`. Releases downward drags `> 90px` (or `> 28px` with velocity `> 0.35 px/ms`) via `onClose({ fromSwipe: true })`; snaps back otherwise.

### `wireDialog(dialogEl, opts?)`
Idempotent one-call setup for `<dialog class="modal-dialog">` (safe to call once per element):
- Intercepts `cancel` (`Escape` and native `closedby="any"` close requests) so exits animate instead of snapping shut.
- Enables backdrop light-dismiss via bounding-rect hit testing (works across Safari, Chrome, and Firefox).
- Wires any `[data-dialog-close]` button inside `dialogEl`.
- Calls `initDialogSwipeDismiss(dialogEl, closeFn)`.
- **Options:** `{ lightDismiss?: boolean (default true), onClose?: (closeOpts) => void }`.

### `initShortcuts(opts?)`
Registers global keyboard shortcuts and returns a `destroy()` cleanup function:
- `/` focuses the first visible search input (`searchSelector`, default `'.search-input, [data-search-input]'`) unless focus is already inside an editable field or a `<dialog open>` is visible.
- `Escape` inside a matching search input clears its value (dispatching an `input` event) or blurs if already empty.

### `applyThemeTransition(toggleBtn?)`
Briefly adds `:root.theme-transitioning` (`220ms`) and `.is-cycling` on `toggleBtn` so theme switches crossfade cleanly. No-op under `prefers-reduced-motion: reduce`.

### `toast(message, variant?, opts?)`
Appends an accessible, opaque-backed notification to `#toast-root` and returns `{ dismiss, el }` (or `null` if `#toast-root` is missing).

- **Security:** Always renders `message` via `span.textContent` and icons via `document.createElementNS`. **Never accepts or parses raw HTML strings.**
- **Parameters:**
  - `message` (`string`): Plain text message.
  - `variant` (`'info' | 'ok' | 'warn' | 'danger'`, default `'info'`).
  - `opts` (`object`, optional):
    - `duration?: number` — auto-dismiss delay in ms. Defaults to `4000` for `info`/`ok`/`warn`, and `0` (persistent until dismissed, WCAG 2.2.1) for `danger`.
    - `dismissible?: boolean` (default `true`) — renders a `.toast-close` button.
    - `closeLabel?: string` (default `'Close notification'`) — accessible label for `.toast-close`.
    - `iconNode?: Element` — optional pre-built DOM/SVG Element node (never an HTML string).
- **ARIA behavior:** `danger` uses `role="alert"` and `aria-live="assertive"`; all other variants use `role="status"` and `aria-live="polite"`.
- **Timers:** Auto-dismiss pauses on `mouseenter` and `focusin`, resuming on `mouseleave` / `focusout`.

---

## `resources/sw-template.js`

Starter offline-first Service Worker template:
- Rename `CACHE_NAME` when bumping cached assets (old caches are deleted on `activate`).
- Pre-caches `./`, `./index.html`, `./styles/tokens.css`, `./styles/shell.css`, `./styles/app.css`, and `./js/motion.js` on `install`.
- Uses stale-while-revalidate for same-origin `GET` requests (never intercepts cross-origin requests or API mutations).
