# Reusable App Patterns

Copy-ready patterns for learning trainers, dashboards, common screens, and navigation overflow (`> 5` sections). Style custom classes in `styles/app.css` using only tokens from `tokens.css`. Every interactive pattern below includes working vanilla JavaScript tested via keyboard in `tests/patterns.test.mjs`.

---

## 1. Learning Trainer Patterns

### Question Card + Answer Options + Right/Wrong Feedback
Keep the `role="status"` feedback element in the DOM **before** the answer is checked so screen readers announce `"Correct."` or `"Incorrect."` reliably. Lock the radio inputs after checking and move focus to **Next Question**.

```html
<!-- pattern:quiz -->
<section class="sheet view-stack" id="quiz-card" aria-labelledby="quiz-title">
  <div class="sheet-header" style="margin-bottom: 0;">
    <span class="badge badge--info num" id="quiz-counter">Question 1 / 2</span>
    <span class="badge badge--neutral" id="quiz-topic">Topic: Anatomy</span>
  </div>
  <div class="progress-bar" id="quiz-progress" role="progressbar" aria-label="Quiz progress" aria-valuenow="50" aria-valuemin="0" aria-valuemax="100">
    <div class="progress-fill progress-fill--info" id="quiz-progress-fill" style="width: 50%"></div>
  </div>

  <h2 id="quiz-title"></h2>
  <div class="ios-list" id="quiz-options" role="radiogroup" aria-labelledby="quiz-title"></div>

  <div class="well" id="quiz-feedback" role="status" aria-live="polite"></div>

  <div class="action-bar">
    <button type="button" class="btn btn--primary" id="quiz-check" disabled>Check Answer</button>
    <button type="button" class="btn btn--primary" id="quiz-next" hidden>Next Question</button>
  </div>
</section>

<section class="sheet view-stack" id="quiz-results" hidden aria-labelledby="quiz-results-title">
  <h2 id="quiz-results-title">Session Complete</h2>
  <div class="kpi-grid">
    <article class="kpi-card"><span class="kpi-label">Score</span><span class="kpi-value" id="quiz-score">0%</span></article>
    <article class="kpi-card"><span class="kpi-label">Correct</span><span class="kpi-value" id="quiz-correct">0 / 0</span></article>
  </div>
  <div class="action-bar">
    <button type="button" class="btn btn--primary" id="quiz-retry">Retry Quiz</button>
  </div>
</section>

<script>
(function () {
  var QUESTIONS = [
    {
      topic: 'Anatomy',
      prompt: 'Which nerve innervates the diaphragm?',
      options: [
        { value: 'vagus', label: 'Vagus nerve (CN X)' },
        { value: 'phrenic', label: 'Phrenic nerve (C3-C5)' }
      ],
      answer: 'phrenic',
      explanation: 'C3, C4, C5 keep the diaphragm alive.'
    },
    {
      topic: 'Anatomy',
      prompt: 'Which bone contains the foramen magnum?',
      options: [
        { value: 'occipital', label: 'Occipital bone' },
        { value: 'sphenoid', label: 'Sphenoid bone' }
      ],
      answer: 'occipital',
      explanation: 'The brainstem passes through the occipital bone.'
    }
  ];

  var card = document.getElementById('quiz-card');
  var results = document.getElementById('quiz-results');
  var counter = document.getElementById('quiz-counter');
  var topic = document.getElementById('quiz-topic');
  var bar = document.getElementById('quiz-progress');
  var fill = document.getElementById('quiz-progress-fill');
  var title = document.getElementById('quiz-title');
  var optionsEl = document.getElementById('quiz-options');
  var feedback = document.getElementById('quiz-feedback');
  var checkBtn = document.getElementById('quiz-check');
  var nextBtn = document.getElementById('quiz-next');
  var retryBtn = document.getElementById('quiz-retry');

  var index = 0;
  var correctCount = 0;

  function renderQuestion() {
    var q = QUESTIONS[index];
    var pct = Math.round(((index + 1) / QUESTIONS.length) * 100);
    card.hidden = false;
    results.hidden = true;
    counter.textContent = 'Question ' + (index + 1) + ' / ' + QUESTIONS.length;
    topic.textContent = 'Topic: ' + q.topic;
    bar.setAttribute('aria-valuenow', String(pct));
    fill.style.width = pct + '%';
    title.textContent = q.prompt;
    feedback.textContent = '';
    feedback.style.background = '';
    feedback.style.color = '';
    feedback.style.border = '';
    checkBtn.hidden = false;
    checkBtn.disabled = true;
    nextBtn.hidden = true;
    optionsEl.replaceChildren();

    q.options.forEach(function (opt) {
      var label = document.createElement('label');
      label.className = 'ios-row check-label';
      var input = document.createElement('input');
      input.type = 'radio';
      input.className = 'radio';
      input.name = 'quiz-choice';
      input.value = opt.value;
      input.addEventListener('change', function () { checkBtn.disabled = false; });
      var text = document.createElement('span');
      text.textContent = opt.label;
      label.appendChild(input);
      label.appendChild(text);
      optionsEl.appendChild(label);
    });
  }

  checkBtn.addEventListener('click', function () {
    var selected = optionsEl.querySelector('input[type="radio"]:checked');
    if (!selected) return;
    var q = QUESTIONS[index];
    var ok = selected.value === q.answer;
    if (ok) correctCount += 1;

    optionsEl.querySelectorAll('input[type="radio"]').forEach(function (r) { r.disabled = true; });
    checkBtn.hidden = true;
    nextBtn.hidden = false;
    nextBtn.textContent = index === QUESTIONS.length - 1 ? 'Show Results' : 'Next Question';

    feedback.textContent = (ok ? 'Correct. ' : 'Incorrect. ') + q.explanation;
    feedback.style.background = ok ? 'var(--ok-bg)' : 'var(--bad-bg)';
    feedback.style.color = ok ? 'var(--ok-text)' : 'var(--bad-text)';
    feedback.style.border = 'var(--border-width) solid ' + (ok ? 'var(--ok-border)' : 'var(--bad-border)');
    nextBtn.focus();
  });

  nextBtn.addEventListener('click', function () {
    if (index < QUESTIONS.length - 1) {
      index += 1;
      renderQuestion();
      var firstRadio = optionsEl.querySelector('input[type="radio"]');
      if (firstRadio) firstRadio.focus();
      return;
    }
    card.hidden = true;
    results.hidden = false;
    document.getElementById('quiz-score').textContent = Math.round((correctCount / QUESTIONS.length) * 100) + '%';
    document.getElementById('quiz-correct').textContent = correctCount + ' / ' + QUESTIONS.length;
    retryBtn.focus();
  });

  retryBtn.addEventListener('click', function () {
    index = 0;
    correctCount = 0;
    renderQuestion();
    var firstRadio = optionsEl.querySelector('input[type="radio"]');
    if (firstRadio) firstRadio.focus();
  });

  renderQuestion();
})();
</script>
```
Never rely on color alone — keep the words **"Correct."** and **"Incorrect."** in `#quiz-feedback`.

### Flashcard Pattern (Accessible Reveal + Self-Rating)
Avoid 3D flip animations under `prefers-reduced-motion`; reveal the answer inside the same opaque `.sheet`, move focus to the next useful action, and persist progress under `<slug>_state`.

```html
<!-- pattern:flashcards -->
<section class="sheet view-stack" id="flashcard-deck" aria-live="polite">
  <div class="sheet-header" style="margin-bottom: 0;">
    <span class="badge badge--neutral num" id="card-counter">Card 1 / 2</span>
    <span class="badge badge--warn" id="card-status">Review</span>
  </div>
  <div class="well" style="min-height: 160px; display: grid; place-items: center; text-align: center;">
    <h2 id="card-front" style="font-size: 1.35rem;"></h2>
  </div>
  <div class="well" id="card-answer" hidden>
    <p id="card-back"></p>
  </div>
  <div class="action-bar">
    <button type="button" class="btn btn--primary btn--cta" id="reveal-btn">Show Answer</button>
    <button type="button" class="btn btn--danger" data-rate="again" hidden>Again</button>
    <button type="button" class="btn btn--secondary" data-rate="good" hidden>Good</button>
    <button type="button" class="btn btn--ok" data-rate="easy" hidden>Easy</button>
  </div>
</section>

<script>
(function () {
  var STATE_KEY = 'anatomy_cards_state';
  var CARDS = [
    { front: 'Foramen magnum', back: 'Large opening in the occipital bone allowing passage of the brainstem.' },
    { front: 'Atlas (C1)', back: 'First cervical vertebra; supports the skull and lacks a vertebral body.' }
  ];

  var counter = document.getElementById('card-counter');
  var status = document.getElementById('card-status');
  var front = document.getElementById('card-front');
  var answer = document.getElementById('card-answer');
  var back = document.getElementById('card-back');
  var revealBtn = document.getElementById('reveal-btn');
  var rateButtons = Array.prototype.slice.call(document.querySelectorAll('#flashcard-deck [data-rate]'));

  function loadState() {
    try {
      var parsed = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch (_e) {
      return {};
    }
  }

  function saveState(next) {
    try { localStorage.setItem(STATE_KEY, JSON.stringify(next)); } catch (_e) {}
  }

  var state = loadState();
  var index = Number.isInteger(state.cardIndex) && state.cardIndex < CARDS.length ? state.cardIndex : 0;
  var ratings = state.ratings && typeof state.ratings === 'object' ? state.ratings : {};

  function render() {
    var card = CARDS[index];
    counter.textContent = 'Card ' + (index + 1) + ' / ' + CARDS.length;
    status.textContent = ratings[card.front] ? 'Rated: ' + ratings[card.front] : 'Review';
    front.textContent = card.front;
    back.textContent = card.back;
    answer.hidden = true;
    revealBtn.hidden = false;
    rateButtons.forEach(function (b) { b.hidden = true; });
  }

  revealBtn.addEventListener('click', function () {
    answer.hidden = false;
    revealBtn.hidden = true;
    rateButtons.forEach(function (b) { b.hidden = false; });
    if (rateButtons[0]) rateButtons[0].focus();
  });

  rateButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var card = CARDS[index];
      ratings[card.front] = btn.getAttribute('data-rate');
      index = (index + 1) % CARDS.length;
      state.cardIndex = index;
      state.ratings = ratings;
      saveState(state);
      render();
      revealBtn.focus();
    });
  });

  render();
})();
</script>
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
`tokens.css` uses CSS `light-dark(...)`, so `getComputedStyle(document.documentElement).getPropertyValue('--accent-fill')` returns the literal `light-dark(...)` string — **Canvas 2D cannot parse that**. Resolve tokens through a probe element's computed `color` (and redraw on `AdelTheme` `onChange`) so Canvas/SVG charts always stay readable:

```js
function resolveTokenColor(varName) {
  var probe = document.createElement('span');
  probe.style.color = 'var(' + varName + ')';
  document.body.appendChild(probe);
  var rgb = getComputedStyle(probe).color;
  probe.remove();
  return rgb;
}
```
- Series 1 (primary): `--accent-fill` / `--accent-text`
- Series 2 (positive): `--ok` / `--ok-text`
- Series 3 (warning): `--warn` / `--warn-text`
- Series 4 (alert): `--bad` / `--bad-text`
- Axis/grid lines: `--separator`
- Tick labels: `--label-2`
- Chart surface: `--bg-cell`

### Sortable Table Header
Use `<button>` inside `<th>`, compare numbers numerically and text with `localeCompare`, and update `aria-sort="ascending" | "descending" | "none"` plus the arrow.

```html
<!-- pattern:sortable-table -->
<div class="table-wrap" tabindex="0" role="region" aria-label="Sortable metrics">
  <table class="data-table" id="metrics-table">
    <thead>
      <tr>
        <th aria-sort="ascending" data-sort-type="text">
          <button type="button" class="btn btn--ghost btn--xs" data-sort-col="0">Topic <span class="sort-arrow" aria-hidden="true">↑</span></button>
        </th>
        <th class="num-col" aria-sort="none" data-sort-type="number">
          <button type="button" class="btn btn--ghost btn--xs" data-sort-col="1">Accuracy <span class="sort-arrow" aria-hidden="true"></span></button>
        </th>
      </tr>
    </thead>
    <tbody>
      <tr><td>Anatomy</td><td class="num-col">9%</td></tr>
      <tr><td>Biochemistry</td><td class="num-col">100%</td></tr>
      <tr><td>Cardiology</td><td class="num-col">72%</td></tr>
    </tbody>
  </table>
</div>

<script>
(function () {
  var table = document.getElementById('metrics-table');
  var headers = Array.prototype.slice.call(table.querySelectorAll('thead th'));
  var tbody = table.querySelector('tbody');

  headers.forEach(function (th, colIdx) {
    var btn = th.querySelector('button[data-sort-col]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var nextDir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
      var type = th.getAttribute('data-sort-type') || 'text';
      var rows = Array.prototype.slice.call(tbody.querySelectorAll('tr'));

      rows.sort(function (a, b) {
        var av = (a.children[colIdx] && a.children[colIdx].textContent || '').trim();
        var bv = (b.children[colIdx] && b.children[colIdx].textContent || '').trim();
        var cmp = type === 'number'
          ? (parseFloat(av.replace(/[^\d.-]/g, '')) || 0) - (parseFloat(bv.replace(/[^\d.-]/g, '')) || 0)
          : av.localeCompare(bv);
        return nextDir === 'ascending' ? cmp : -cmp;
      });

      headers.forEach(function (h) {
        var active = h === th;
        h.setAttribute('aria-sort', active ? nextDir : 'none');
        var arrow = h.querySelector('.sort-arrow');
        if (arrow) arrow.textContent = active ? (nextDir === 'ascending' ? '↑' : '↓') : '';
      });

      rows.forEach(function (row) { tbody.appendChild(row); });
    });
  });
})();
</script>
```

### Loading, Empty & Error Trio
Swap cleanly inside one `#data-region`:
1. **Loading:** 3 `.skeleton.skeleton-line` rows + `.spinner` inside `.well`.
2. **Empty:** `.empty-state` with one clear reset/create button.
3. **Error:** `.error-banner[role="alert"]` with a **Retry** button (`.btn--secondary.btn--sm`).

---

## 3. Common Screens

### Settings, Backup, Restore & Destructive Delete
Always isolate app theme under `<slug>_theme` separately from app state `<slug>_state`. Gate destructive resets with `.inline-confirm` (never `window.confirm()`), move focus to **Cancel** when opening, and call `AdelBackup.deleteAll()` only after the second click.

```html
<!-- pattern:delete-all -->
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
      <button type="button" class="btn btn--primary" id="settings-export-btn">Export JSON</button>
      <label class="btn btn--secondary">
        Import JSON
        <input type="file" accept="application/json,.json" class="sr-only" id="settings-import-input" />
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

<script>
(function () {
  var backup = AdelBackup.create({ stateKey: 'my_app_state', schema: 1 });
  var trigger = document.getElementById('reset-trigger');
  var box = document.getElementById('reset-confirm');
  var cancelBtn = document.getElementById('reset-cancel');
  var confirmBtn = document.getElementById('reset-confirm-btn');

  function closeConfirm() {
    box.hidden = true;
    trigger.focus();
  }

  trigger.addEventListener('click', function () {
    box.hidden = false;
    cancelBtn.focus();
  });

  cancelBtn.addEventListener('click', closeConfirm);

  box.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeConfirm();
    }
  });

  confirmBtn.addEventListener('click', function () {
    backup.deleteAll();
    closeConfirm();
    if (window.AdelMotion) AdelMotion.toast('All data deleted.', 'ok');
  });

  document.getElementById('settings-export-btn').addEventListener('click', function () {
    backup.exportBackup();
  });

  document.getElementById('settings-import-input').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    backup.importBackup(file).then(
      function () { if (window.AdelMotion) AdelMotion.toast('Backup imported.', 'ok'); },
      function (err) { if (window.AdelMotion) AdelMotion.toast(err.message, 'danger'); }
    ).finally(function () { e.target.value = ''; });
  });
})();
</script>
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
- Add a 5th **More** `.tab-item` with `data-nav-more` and `aria-haspopup="dialog"` that opens a native `<dialog class="modal-dialog" closedby="any">` bottom sheet containing the remaining sections as `.ios-list` > `.ios-row` items with `data-nav` and `<span data-nav-label>`.
- On desktop (`≥ 900px`), list all sections normally inside `.rail-nav` (it scrolls vertically when needed).
- `AdelMotion.initNav()` automatically highlights the **More** tab for overflow views, strips badge counts from `#topbar-title`, and closes the sheet after a selection.

```html
<!-- pattern:more-tab -->
<!-- Fifth item in .tab-bar -->
<button type="button" class="tab-item" data-nav-more aria-haspopup="dialog" id="more-tab">
  <span class="tab-label">More</span>
</button>

<dialog id="more-dialog" class="modal-dialog" closedby="any" aria-labelledby="more-title">
  <div class="modal-header">
    <h2 class="modal-title" id="more-title">More</h2>
    <button type="button" class="icon-btn" data-dialog-close aria-label="Close">×</button>
  </div>
  <div class="modal-body">
    <div class="ios-list">
      <button type="button" class="ios-row" data-nav="archive"><span data-nav-label>Archive</span></button>
    </div>
  </div>
</dialog>

<script>
  var moreDialog = document.getElementById('more-dialog');
  AdelMotion.wireDialog(moreDialog);
  document.getElementById('more-tab').addEventListener('click', function () { moreDialog.showModal(); });
</script>
```
