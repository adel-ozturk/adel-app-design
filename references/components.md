# Component Guide

Copy-ready HTML for every class in `resources/shell.css` and `resources/optional-widgets.css`.
Use this guide instead of opening `shell.css`. For design rationale see [DESIGN.md](./DESIGN.md); for JS APIs see [API.md](./API.md).

---

## Layout & Surfaces

### Opaque Sheet (`.sheet`, `.sheet--flush`)
Use for primary content sections on the grouped canvas (`--bg-grouped`). Never add `.glass`.
```html
<section class="sheet">
  <div class="sheet-header">
    <div>
      <h2>Section Title</h2>
      <p class="sheet-subtitle">Short supporting context (max 72ch).</p>
    </div>
    <div class="action-bar">
      <button type="button" class="btn btn--secondary btn--sm">Secondary</button>
      <button type="button" class="btn btn--primary btn--sm">Primary</button>
    </div>
  </div>
  <p>Opaque content sits directly inside the sheet.</p>
</section>
```
Use `.sheet--flush` for edge-to-edge tables or lists where `.sheet-header` gets a bottom separator.

### Well (`.well`)
Nested tonal surface (`--bg-2`) inside a `.sheet` for grouped settings, notes, or loading placeholders.
```html
<div class="well">
  <p>Grouped secondary content.</p>
</div>
```

### Grids (`.view-stack`, `.split-grid`, `.kpi-grid`)
- `.view-stack` — vertical stack gap (`16px` mobile / `18px` desktop).
- `.split-grid.split-grid--2` / `.split-grid--3` / `.split-grid--aside` — collapses to 1 column at `≤ 720px`.
- `.kpi-grid` — 2 columns mobile, 4 columns at `≥ 720px`.
```html
<section class="kpi-grid" aria-label="Key metrics">
  <article class="kpi-card">
    <span class="kpi-label">Completed</span>
    <span class="kpi-value">68%</span>
    <div class="kpi-bar"><div class="kpi-bar-fill kpi-bar-fill--accent" style="width: 68%"></div></div>
  </article>
  <article class="kpi-card">
    <span class="kpi-label">Streak</span>
    <span class="kpi-value">12 days</span>
    <div class="kpi-bar"><div class="kpi-bar-fill kpi-bar-fill--ok" style="width: 80%"></div></div>
  </article>
</section>
```

### Grouped List (`.ios-list`, `.ios-row`)
```html
<section class="ios-list" aria-label="Items">
  <button type="button" class="ios-row">
    <span class="badge badge--info">New</span>
    <span style="flex: 1 1 auto;">Row label</span>
    <span class="mono" style="color: var(--label-2);">12</span>
  </button>
  <button type="button" class="ios-row">
    <span class="badge badge--ok">Done</span>
    <span style="flex: 1 1 auto;">Second row</span>
  </button>
</section>
```

### Section Heading (`.section-heading`)
```html
<h2 class="section-heading">Upcoming</h2>
```

---

## Navigation Chrome (Liquid Glass ONLY)

Use `.glass` **only** on `.rail`, `.topbar.is-scrolled`, and `.tab-bar`. Keep outer chrome static and swap only `.view[data-view]` panels inside `#view-root`. See `resources/shell-template.html` for full markup.

- Desktop sidebar: `.rail.glass` > `.rail-brand` (`.rail-brand-mark`, `.brand-svg`, `.rail-brand-text`, `.rail-brand-title`, `.rail-brand-sub`), `.rail-nav` (`.rail-item`, `.rail-item-label`, `.rail-badge`), optional `.rail-widget`, `.rail-footer` (`.rail-footer-btn`, `.rail-footer-label`, `.status-dot[data-status="ok|active|pending|error"]`).
- Sticky topbar: `.topbar` > `.topbar-left` (`.topbar-title`), `.topbar-utils` (`.topbar-icon-btn.topbar-icon-btn--mobile`, `.theme-toggle` with `.icon-system`, `.icon-sun`, `.icon-moon`, `.theme-toggle-label`).
- Mobile floating tab bar (**max 5 items**): `.tab-bar.glass` > `.tab-bar-indicator`, `.tab-item` (`.tab-icon-wrap`, `.tab-badge`, `.tab-label`).
- Skip link & screen-reader utility: `.skip-link`, `.sr-only`, `.main-canvas`.

### Desktop Rail Item (`.rail-item`)
```html
<button type="button" class="rail-item" data-nav="items" data-nav-title="Library">
  <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
    <circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" />
  </svg>
  <span class="rail-item-label">Library</span>
  <span class="rail-badge">2</span>
</button>
```
*(Add `.is-active` and `aria-current="page"` on the active item; `initNav()` reads `.rail-item-label` so `.rail-badge` is never copied into `#topbar-title`.)*

### Mobile Tab Item (`.tab-item`)
```html
<button type="button" class="tab-item" data-nav="items" data-nav-title="Library">
  <span class="tab-icon-wrap">
    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" />
      <circle cx="4" cy="6" r="1" /><circle cx="4" cy="12" r="1" /><circle cx="4" cy="18" r="1" />
    </svg>
    <span class="tab-badge">2</span>
  </span>
  <span class="tab-label">Library</span>
</button>
```
*(For `> 5` sections, use `data-nav-more aria-haspopup="dialog"` on the 5th **More** `.tab-item` — see [patterns.md](./patterns.md).)*

### Optional Sidebar Focus Timer (`resources/optional-widgets.css`)
```html
<section class="rail-timer" id="focus-timer" aria-label="Focus timer">
  <div class="rail-timer-head">
    <span class="rail-timer-label">Focus Timer</span>
    <div class="rail-timer-modes" data-seg-id="timer-modes" role="group" aria-label="Timer duration">
      <button type="button" class="rail-mode-btn is-active" data-value="25" aria-pressed="true">25m</button>
      <button type="button" class="rail-mode-btn" data-value="90" aria-pressed="false">90m</button>
    </div>
  </div>
  <div class="rail-timer-display">25:00</div>
  <div class="rail-timer-controls">
    <button type="button" class="rail-timer-btn rail-timer-btn--primary">Start</button>
    <button type="button" class="rail-timer-btn">Reset</button>
  </div>
</section>
```

---

## Buttons, Badges & Keyboard Hints

### Buttons (`.btn`, `.icon-btn`)
Every variant defines its own hover and press contrast. Compact sizes (`.btn--sm` 36px, `.btn--xs` 32px) expand hit targets to 44px via `::after`.
```html
<div class="action-bar">
  <button type="button" class="btn btn--primary">Primary</button>
  <button type="button" class="btn btn--secondary">Secondary</button>
  <button type="button" class="btn btn--ghost">Ghost</button>
  <button type="button" class="btn btn--ok">Confirm</button>
  <button type="button" class="btn btn--danger">Soft Danger</button>
  <button type="button" class="btn btn--destructive">Delete</button>
  <button type="button" class="btn btn--secondary btn--sm">Small</button>
  <button type="button" class="btn btn--secondary btn--xs">XS</button>
  <button type="button" class="btn btn--primary btn--cta">Full-width CTA</button>
  <button type="button" class="icon-btn" aria-label="More options">...</button>
</div>
```

### Badges, Pills & Keycaps (`.badge`, `.pill`, `.kbd`)
```html
<span class="badge badge--neutral">Neutral</span>
<span class="badge badge--info">Info</span>
<span class="badge badge--ok">Pass</span>
<span class="badge badge--warn">Warning</span>
<span class="badge badge--danger">Error</span>
<kbd class="kbd">/</kbd>
```

---

## Filters & Segmented Controls

### Filter Buttons (`role="group"` + `aria-pressed`)
Use `role="group"` for filters (not `role="tablist"`, which requires tab panels). Wire with `AdelMotion.initSegmented(document, onChange)`.
```html
<div class="filter-bar">
  <div class="search-wrap">
    <svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
    <input class="search-input" type="search" placeholder="Filter..." aria-label="Filter items" />
    <kbd class="kbd" aria-hidden="true">/</kbd>
  </div>

  <div class="segmented" data-seg-id="status-filter" role="group" aria-label="Filter by status">
    <button type="button" class="segmented-btn is-active" data-value="all" aria-pressed="true">All</button>
    <button type="button" class="segmented-btn" data-value="active" aria-pressed="false">Active</button>
  </div>
</div>
```
Add `.segmented--full` for equal-width mobile segments. For true tab-panel switchers, use `role="tablist"` + `role="tab"` + `aria-selected` — `initSegmented()` automatically enables `ArrowLeft`/`ArrowRight`/`Home`/`End`.

### Chips (`.chip`)
```html
<button type="button" class="chip is-active">All (12)</button>
<button type="button" class="chip">Due (3)</button>
```

---

## Forms & Validation

All inputs use `44px` min-height, `--input-border` (`>= 3:1` WCAG 1.4.11 contrast on both `--bg-cell` and `.well`), `background: var(--bg-cell)`, and switch to `16px` font size on touch devices to prevent iOS Safari zoom.

```html
<div class="field">
  <label class="field-label" for="title-input">Title</label>
  <input id="title-input" type="text" class="text-input" placeholder="Enter title" />
  <span class="field-hint">Shown in the sidebar and exports.</span>
</div>

<div class="field">
  <label class="field-label" for="email-input">Email</label>
  <input id="email-input" type="email" class="text-input is-invalid" aria-invalid="true" aria-describedby="email-error" />
  <span id="email-error" class="field-error" role="alert">Enter a valid email address.</span>
</div>

<label class="field">
  <span class="field-label">Code / ID</span>
  <input type="text" class="text-input text-input--mono" />
</label>

<label class="field">
  <span class="field-label">Category</span>
  <select class="select-input"><option>General</option></select>
</label>

<label class="field">
  <span class="field-label">Notes</span>
  <textarea class="textarea"></textarea>
</label>
```

### Switch, Checkbox & Radio
```html
<label class="switch-row">
  <span>Enable offline cache</span>
  <input type="checkbox" role="switch" class="switch" checked />
</label>

<label class="check-label">
  <input type="checkbox" class="checkbox" checked />
  <span>Remember choice</span>
</label>

<label class="check-label">
  <input type="radio" name="choice" class="radio" checked />
  <span>Option A</span>
</label>
```

---

## Data Display & States

### Keyboard-Focusable Table (`.table-wrap`, `.data-table`)
Always add `tabindex="0" role="region" aria-label="..."` on `.table-wrap` so keyboard users can scroll wide tables horizontally on small screens.
```html
<div class="table-wrap" tabindex="0" role="region" aria-label="Results table">
  <table class="data-table">
    <thead>
      <tr><th>Name</th><th class="num-col">Score</th></tr>
    </thead>
    <tbody>
      <tr><td>Linear Algebra</td><td class="num-col">92%</td></tr>
    </tbody>
    <tfoot>
      <tr><td>Average</td><td class="num-col">92%</td></tr>
    </tfoot>
  </table>
</div>
```

### Code Block (`.code-block`)
Uses the dedicated dark `--code-*` tokens in both Light and Dark themes.
```html
<div class="code-block">
  <div class="code-block-header">
    <span>quicksort.c</span>
    <span>Line 2 active</span>
  </div>
  <pre tabindex="0" role="region" aria-label="Code: quicksort.c"><code><span class="code-line"><span class="code-ln">1</span><span>int pivot = a[hi];</span></span>
<span class="code-line is-active"><span class="code-ln">2</span><span>int i = lo - 1;</span></span>
<span class="code-line"><span class="code-ln">3</span><span>int j = hi;</span></span></code></pre>
</div>
```

### Progress, Skeleton & Spinner
```html
<div class="progress-bar" role="progressbar" aria-label="Course progress" aria-valuenow="60" aria-valuemin="0" aria-valuemax="100">
  <div class="progress-fill" style="width: 60%"></div>
</div>
<div class="progress-bar"><div class="progress-fill progress-fill--info" style="width: 40%"></div></div>

<div class="skeleton skeleton-line"></div>
<div class="skeleton skeleton-line skeleton-line--short"></div>

<span class="spinner" role="status" aria-label="Loading"></span>
<span class="spinner spinner--lg" role="status" aria-label="Loading"></span>
```

### Empty State, Error Banner & Inline Confirm
```html
<div class="empty-state">
  <p class="empty-state-title">No matching items</p>
  <p class="empty-state-text">Clear your search filter or add a new item.</p>
  <button type="button" class="btn btn--primary btn--sm">Reset filters</button>
</div>

<div class="error-banner" role="alert">
  <span>Could not load saved data. Check your backup file and retry.</span>
</div>

<div class="inline-confirm">
  <span>Delete all saved progress? This cannot be undone.</span>
  <div class="inline-confirm-actions">
    <button type="button" class="btn btn--secondary btn--sm">Cancel</button>
    <button type="button" class="btn btn--destructive btn--sm">Delete</button>
  </div>
</div>
```

---

## Overlays: Popover Menu, Modal / Bottom Sheet & Toasts

### Anchored Popover Menu (`[popover].popover-menu`)
Wire with `AdelMotion.initPopovers()`. Opens next to its `[popovertarget]` trigger, flips near viewport edges, supports `ArrowDown`/`ArrowUp`/`Home`/`End`/`Escape`.
```html
<button type="button" class="btn btn--secondary" popovertarget="actions-menu">Actions</button>
<div id="actions-menu" popover class="popover-menu" role="menu">
  <button type="button" class="menu-item" role="menuitem">Duplicate</button>
  <hr class="menu-divider" />
  <button type="button" class="menu-item menu-item--danger" role="menuitem">Delete</button>
</div>
```

### Native Modal / Mobile Bottom Sheet (`<dialog class="modal-dialog">`)
Wire with `AdelMotion.wireDialog(el)`. Centered on desktop; swipe-dismissible bottom sheet below `640px`.
```html
<dialog id="my-dialog" class="modal-dialog" closedby="any" aria-labelledby="my-dialog-title">
  <div class="modal-header">
    <h2 class="modal-title" id="my-dialog-title">Dialog Title</h2>
    <button type="button" class="icon-btn" data-dialog-close aria-label="Close dialog">×</button>
  </div>
  <div class="modal-body">
    <p class="field-hint">Body content.</p>
    <div class="action-bar">
      <button type="button" class="btn btn--primary">Save</button>
      <button type="button" class="btn btn--secondary" data-dialog-close>Cancel</button>
    </div>
  </div>
</dialog>
```

### Toasts (`#toast-root`)
Place `<div id="toast-root" class="toast-root" aria-live="polite"></div>` at the bottom of `<body>`. Call `AdelMotion.toast('Saved.', 'ok')`. When a `<dialog open>` is visible, toasts automatically mount inside it so they remain unblurred and clickable.

---

## Approved Inline SVG Icons

Use crisp 24×24 stroke icons (`stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" fill="none"`). Style adapted from Lucide/Feather (MIT License — https://lucide.dev/license).

```html
<!-- Size modifiers: .icon (18px), .icon--sm (16px), .icon--xs (14px), .icon--lg (28px) -->
<!-- Grid / Overview -->
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
<!-- Search -->
<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
<!-- Close -->
<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
<!-- Check -->
<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>
<!-- Download / Export -->
<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
<!-- Alert -->
<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
<!-- More (for >5 nav items overflow) -->
<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg>
```
