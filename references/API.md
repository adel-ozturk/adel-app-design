# Public API Reference

Runtime reference for `resources/theme-init.js`, `resources/motion.js` (`window.AdelMotion` and `window.AdelTheme`), and `resources/sw-template.js`.

All runtime modules are zero-dependency vanilla JavaScript. For React, Vue, or Svelte, import `resources/tokens.css` and `resources/shell.css` and follow [react.md](./react.md) instead of calling `AdelMotion.syncSegmented()`.

---

## `resources/theme-init.js` (Inline `<head>` Snippet)

Place inline in `<head>` immediately after `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color">`, **before** any `<link rel="stylesheet">`. `scripts/create-app.mjs` injects this from the single source file automatically.

### Storage Contract
- Default key: `'adel_app_theme'` (override `STORAGE_KEY` if integrating with an existing app store).
- Accepted `localStorage` values:
  - Plain string: `'light' | 'dark' | 'system'`
  - JSON state object: `{ "settings": { "theme": "light" | "dark" | "system" } }`
  - Missing, invalid, corrupt JSON, or throwing `localStorage` safely falls back to `'system'` while still applying `data-theme` and `<meta>` attributes.

---

## `window.AdelTheme`

### `AdelTheme.init(options)`

Initializes the 3-way theme controller (`system → light → dark`), wires click delegation, listens live to OS color-scheme changes, and syncs across tabs via the `storage` event.

- **JSON state safety:** If `storageKey` currently holds a JSON object (`{...}`), changing theme (including back to `'system'`) updates **only** `parsed.settings.theme` and preserves all other saved app data.

**Options:**
| Property | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `storageKey` | `string` | `'adel_app_theme'` | `localStorage` key (prefer a dedicated key per app). |
| `toggleSelector` | `string` | `'.theme-toggle'` | Selector for theme cycle button(s). |
| `labels` | `object` | `{ system: 'System', light: 'Light', dark: 'Dark', ariaSystem: 'Theme: {pref} ({resolved}). Click to switch.', ariaExplicit: 'Theme: {pref}. Click to switch.' }` | Localized text & full ARIA sentence templates. |
| `formatAria` | `({ preference, resolved, prefLabel, resolvedLabel, labels }) => string` | `undefined` | Optional custom ARIA formatter overriding `ariaSystem`/`ariaExplicit`. |
| `onChange` | `({ preference, resolved }) => void` | `undefined` | Fired whenever preference or resolved theme changes. |

**Returned Controller:** `getPreference()`, `getResolved()`, `setTheme(pref, { persist?, animate?, toggleBtn? })`, `cycle(toggleBtn?)`, `destroy()`.

---

## `window.AdelMotion`

### `prefersReducedMotion()`
Returns `boolean` for `matchMedia('(prefers-reduced-motion: reduce)').matches`.

### `initPressFeedback(extraSelector?)`
Applies `.is-pressed` with a `90ms` minimum hold using passive pointer events and tracks recent `[data-seg-id]` interactions.

### `syncSegmented(root?, opts?)`
Positions/slides `<span class="seg-thumb">` inside visible `[data-seg-id]` containers (uses `getClientRects().length > 0`). Options: `{ instant?: boolean, forceAnimate?: boolean }`. Do not call on VDOM-managed DOM.

### `initSegmented(root?, onChange?)`
Wires click delegation on `[data-seg-id]` containers:
- Updates `.is-active`, plus `aria-pressed` (`role="group"`) or `aria-selected` + roving `tabindex` (`role="tablist"`).
- Wires `ArrowLeft`/`ArrowRight`/`Home`/`End` keyboard nav for `role="tablist"`.
- Invokes `onChange({ segId, value, button, container })` where `value` reads `data-value` → `data-filter` → `data-minutes` → `textContent`.
- Returns `destroy()`.

### `initScrollEdgeHeader(topbarSelector?)`
Toggles `.is-scrolled` when `window.scrollY > 8`. Returns `sync()`.

### `updateTabIndicator(barEl, indicatorEl, animate?)`
Positions `.tab-bar-indicator` behind the active `.tab-item` using `getClientRects().length > 0` (works cleanly on `position: fixed` tab bars).

### `initNav(opts?)`
Complete navigation controller with URL history sync:
- **Options:** `{ defaultView, titles, topbarTitleSelector = '#topbar-title', tabBarSelector = '#mobile-tab-bar', indicatorSelector = '#tab-bar-indicator', syncUrl = true, onNavigate }`.
- Reads initial view from `?view=<id>` (`http:`/`https:`) or `#<id>` (`file:`).
- Clicking `[data-nav]` switches `.view[data-view]` panels, updates `#topbar-title`, updates `aria-current="page"`, slides `.tab-bar-indicator`, re-syncs segmented controls, and pushes URL state so browser Back/Forward works.
- Tapping the active tab smooth-scrolls to top.
- Returns `{ navigate, getView, destroy }`.

### `closeDialogAnimated(dialogEl, opts?)`
Plays the exit animation before `dialogEl.close()`. Options: `{ fromSwipe?: boolean, returnValue?: string }`.

### `initDialogSwipeDismiss(dialogEl, onClose?)`
Adds mobile (`< 640px`) touch swipe-to-dismiss on `.modal-header` without snapping back before closing.

### `wireDialog(dialogEl, opts?)`
Idempotent one-call modal setup:
- Guards against repeat/double `onClose` calls while closing.
- Ignores `cancel` events bubbling from child elements (e.g. `<input type="file">`).
- Requires **both** `pointerdown` and `click` on the backdrop before light-dismissing (drag-select never closes the dialog).
- Wires `[data-dialog-close]` buttons and `initDialogSwipeDismiss()`.
- Moves any active toasts inside `.toast-root--in-dialog` back to `#toast-root` on `close`.
- Options: `{ lightDismiss?: boolean (default true), onClose?: (closeOpts) => void }`.

### `wirePopover(menuEl)` / `initPopovers(root?)`
Anchors `[popover].popover-menu` elements next to their `[popovertarget]` trigger button, flips above when near the bottom edge, clamps horizontally, closes on scroll, repositions on resize, focuses the first enabled item on open, and supports `ArrowDown`, `ArrowUp`, `Home`, `End`, and `Escape` (restoring trigger focus).

### `initShortcuts(opts?)`
Wires `/` to focus the first visible search input (`searchSelector`, default `'.search-input, [data-search-input]'`) and `Escape` inside search to clear/blur. Returns `destroy()`.

### `applyThemeTransition(toggleBtn?)`
Briefly adds `:root.theme-transitioning` and `.is-cycling` (no-op under reduced motion).

### `toast(message, variant?, opts?)`
Renders plain text safely (`textContent` + `createElementNS`, **never** `innerHTML`). Automatically mounts inside `.toast-root--in-dialog` when a `<dialog open>` is visible so errors remain unblurred and clickable.
- `variant`: `'info' | 'ok' | 'warn' | 'danger'` (default `'info'`).
- `opts`: `{ duration?, dismissible? (default true), closeLabel?, iconNode? }`.
- `danger` defaults to `duration: 0` (persistent), `role="alert"`, `aria-live="assertive"`. Other variants default to `4000ms`, `role="status"`, `aria-live="polite"`, pausing on hover/focus.
- Returns `{ dismiss, el }` (or `null` if no toast root exists).

---

## `resources/sw-template.js`

- Deletes **only** caches matching `CACHE_PREFIX` (never deletes sibling apps' caches on the same domain).
- Caches **only** URLs in `ALLOWLIST_PATHS` (never stores private API responses).
- Navigation requests (`req.mode === 'navigate'`, including `/?view=...` and subpaths) fall back to cached `./index.html`, then `./offline.html`.
