# Reusable App Patterns

Copy-ready patterns for learning trainers, dashboards, common screens, and navigation overflow (`> 5` sections). Style custom classes in `styles/app.css` using only tokens from `tokens.css`.

---

## 1. Learning Trainer Patterns

### Question Card + Answer Options + Right/Wrong Feedback
```html
<section class="sheet view-stack" aria-labelledby="q-title">
  <div class="sheet-header" style="margin-bottom: 0;">
    <span class="badge badge--info num">Question 4 / 12</span>
    <span class="badge badge--neutral">Topic: Anatomy</span>
  </div>
  <div class="progress-bar" role="progressbar" aria-label="Quiz progress" aria-valuenow="33" aria-valuemin="0" aria-valuemax="100">
    <div class="progress-fill progress-fill--info" style="width: 33%"></div>
  </div>

  <h2 id="q-title">Which nerve innervates the diaphragm?</h2>

  <div class="ios-list" role="radiogroup" aria-labelledby="q-title">
    <label class="ios-row check-label">
      <input type="radio" class="radio" name="q4" value="vagus" />
      <span>Vagus nerve (CN X)</span>
    </label>
    <label class="ios-row check-label">
      <input type="radio" class="radio" name="q4" value="phrenic" checked />
      <span>Phrenic nerve (C3–C5)</span>
    </label>
  </div>

  <div class="well" role="status" style="background: var(--ok-bg); color: var(--ok-text); border: var(--border-width) solid var(--ok-border);">
    <strong>Correct.</strong> C3, C4, C5 keep the diaphragm alive.
  </div>

  <div class="action-bar">
    <button type="button" class="btn btn--primary">Next Question</button>
    <button type="button" class="btn btn--ghost">Flag for Review</button>
  </div>
</section>
```
For wrong feedback, swap `--ok-bg`/`--ok-text`/`--ok-border` with `--bad-bg`/`--bad-text`/`--bad-border` and include the word **"Incorrect."** (never rely on color alone).

### Flashcard Pattern (Accessible Reveal + Self-Rating)
Avoid 3D flip animations under `prefers-reduced-motion`; reveal the answer smoothly inside the same opaque `.sheet`.
```html
<section class="sheet view-stack" aria-live="polite">
  <div class="sheet-header" style="margin-bottom: 0;">
    <span class="badge badge--neutral num">Card 7 / 30</span>
    <span class="badge badge--warn">Review</span>
  </div>
  <div class="well" style="min-height: 160px; display: grid; place-items: center; text-align: center;">
    <h2 style="font-size: 1.35rem;">Foramen magnum</h2>
  </div>
  <!-- Answer section toggled via hidden attribute -->
  <div class="well" id="card-answer" hidden>
    <p>Large opening in the occipital bone allowing passage of the brainstem / spinal cord.</p>
  </div>
  <div class="action-bar">
    <button type="button" class="btn btn--primary btn--cta" id="reveal-btn">Show Answer</button>
    <button type="button" class="btn btn--danger" hidden>Again</button>
    <button type="button" class="btn btn--secondary" hidden>Good</button>
    <button type="button" class="btn btn--ok" hidden>Easy</button>
  </div>
</section>
```

### Session Results Summary
```html
<section class="sheet view-stack">
  <h2>Session Complete</h2>
  <div class="kpi-grid">
    <article class="kpi-card"><span class="kpi-label">Score</span><span class="kpi-value">83%</span></article>
    <article class="kpi-card"><span class="kpi-label">Correct</span><span class="kpi-value">10 / 12</span></article>
    <article class="kpi-card"><span class="kpi-label">Flagged</span><span class="kpi-value">2</span></article>
    <article class="kpi-card"><span class="kpi-label">Time</span><span class="kpi-value mono">06:42</span></article>
  </div>
  <div class="action-bar">
    <button type="button" class="btn btn--primary">Retry Missed (2)</button>
    <button type="button" class="btn btn--secondary">Back to Deck</button>
  </div>
</section>
```

---

## 2. Dashboard Patterns

### Chart Colors (Light & Dark Safe)
Read resolved CSS variables via `getComputedStyle(document.documentElement)` (and redraw on `AdelTheme` `onChange`) so Canvas/SVG charts always stay readable:
- Series 1 (primary): `--accent-fill` / `--accent-text`
- Series 2 (positive): `--ok` / `--ok-text`
- Series 3 (warning): `--warn` / `--warn-text`
- Series 4 (alert): `--bad` / `--bad-text`
- Axis/grid lines: `--separator`
- Tick labels: `--label-2`
- Chart surface: `--bg-cell`

### Sortable Table Header
Use `<button>` inside `<th>` and update `aria-sort="ascending" | "descending" | "none"`.
```html
<div class="table-wrap" tabindex="0" role="region" aria-label="Sortable metrics">
  <table class="data-table">
    <thead>
      <tr>
        <th aria-sort="ascending"><button type="button" class="btn btn--ghost btn--xs">Topic ↑</button></th>
        <th class="num-col" aria-sort="none"><button type="button" class="btn btn--ghost btn--xs">Accuracy</button></th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Anatomy</td><td class="num-col">88%</td></tr>
    </tbody>
  </table>
</div>
```

### Loading, Empty & Error Trio
Swap cleanly inside one `#data-region`:
1. **Loading:** 3 `.skeleton.skeleton-line` rows + `.spinner` inside `.well`.
2. **Empty:** `.empty-state` with one clear reset/create button.
3. **Error:** `.error-banner[role="alert"]` with a **Retry** button (`.btn--secondary.btn--sm`).

---

## 3. Common Screens

### Settings, Backup, Restore & Destructive Delete
Always isolate app theme under `<slug>_theme` separately from app state `<slug>_state`. Gate destructive resets with `.inline-confirm` (never `window.confirm()`).
```html
<div class="view-stack">
  <section class="sheet">
    <h2 class="section-heading">Preferences</h2>
    <div class="well">
      <label class="switch-row">
        <span>Offline mode</span>
        <input type="checkbox" role="switch" class="switch" checked />
      </label>
    </div>
  </section>

  <section class="sheet view-stack">
    <h2>Data &amp; Backup</h2>
    <div class="action-bar">
      <button type="button" class="btn btn--primary">Export JSON</button>
      <label class="btn btn--secondary">
        Import JSON
        <input type="file" accept="application/json" class="sr-only" />
      </label>
      <button type="button" class="btn btn--danger" id="reset-trigger">Delete All Data</button>
    </div>
    <div class="inline-confirm" id="reset-confirm" hidden>
      <span>Delete all local records permanently?</span>
      <div class="inline-confirm-actions">
        <button type="button" class="btn btn--secondary btn--sm" id="reset-cancel">Cancel</button>
        <button type="button" class="btn btn--destructive btn--sm" id="reset-confirm-btn">Delete Everything</button>
      </div>
    </div>
  </section>
</div>
```

### Master-Detail List
Use `.split-grid.split-grid--aside`: `.ios-list` on the left, opaque `.sheet` detail pane on the right. On mobile (`≤ 720px`), open the selected detail in a `<dialog class="modal-dialog">` or switch to a dedicated detail view with a Back button.

### First-Run Welcome Card
```html
<section class="sheet">
  <div class="empty-state">
    <h2>Welcome to App Name</h2>
    <p class="empty-state-text">Everything stays stored locally on this device and works offline.</p>
    <div class="action-bar">
      <button type="button" class="btn btn--primary">Create First Item</button>
      <button type="button" class="btn btn--secondary">Import Backup</button>
    </div>
  </div>
</section>
```

---

## 4. Apps With More Than 5 Navigation Sections

Never place more than **5 items** inside the mobile `.tab-bar`:
- Keep the **4 most-used sections** directly in `.tab-bar`.
- Add a 5th **More** `.tab-item` that opens a native `<dialog class="modal-dialog" closedby="any">` bottom sheet containing the remaining sections as `.ios-list` > `.ios-row` items.
- On desktop (`≥ 900px`), list all sections normally inside `.rail-nav` (it scrolls vertically when needed).
