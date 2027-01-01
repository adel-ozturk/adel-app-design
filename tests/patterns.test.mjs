import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withHeadlessPage } from '../scripts/_cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const patternsMd = fs.readFileSync(path.join(root, 'references', 'patterns.md'), 'utf8');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adel-patterns-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

function extractPattern(name) {
  const re = new RegExp('```html\\s*<!--\\s*pattern:' + name + '\\s*-->([\\s\\S]*?)```');
  const m = patternsMd.match(re);
  assert.ok(m, `pattern:${name} not found in references/patterns.md`);
  return m[1].trim();
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function pressKey(send, key, code = key, vk = 0) {
  const text = key === ' ' ? ' ' : key === 'Enter' ? '\r' : undefined;
  await send('Input.dispatchKeyEvent', {
    type: 'keyDown',
    key,
    code,
    windowsVirtualKeyCode: vk,
    text
  });
  await send('Input.dispatchKeyEvent', {
    type: 'keyUp',
    key,
    code,
    windowsVirtualKeyCode: vk
  });
  await wait(80);
}

const KEYS = {
  Tab: () => ['Tab', 'Tab', 9],
  Enter: () => ['Enter', 'Enter', 13],
  Space: () => [' ', 'Space', 32],
  ArrowDown: () => ['ArrowDown', 'ArrowDown', 40],
  Escape: () => ['Escape', 'Escape', 27]
};

async function openFixture(name, bodyHtml, { phone = false, fn }) {
  const dir = path.join(tmp, name);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['tokens.css', 'shell.css', 'app.css', 'motion.js', 'backup.js']) {
    fs.copyFileSync(path.join(root, 'resources', f), path.join(dir, f));
  }
  const html = `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <link rel="stylesheet" href="tokens.css" />
  <link rel="stylesheet" href="shell.css" />
  <link rel="stylesheet" href="app.css" />
</head>
<body>
  <script src="motion.js"></script>
  <script src="backup.js"></script>
  ${bodyHtml}
  <div id="toast-root" class="toast-root" aria-live="polite"></div>
</body>
</html>`;
  fs.writeFileSync(path.join(dir, 'index.html'), html);

  await withHeadlessPage({
    serveRoot: dir,
    fn: async (page) => {
      await page.send('Emulation.setDeviceMetricsOverride', {
        width: phone ? 390 : 1280,
        height: phone ? 844 : 800,
        deviceScaleFactor: 1,
        mobile: phone
      });
      await page.send('Page.navigate', { url: `${page.baseUrl}/index.html` });
      for (let i = 0; i < 100; i++) {
        await wait(50);
        if (await page.evalJs(`document.readyState === 'complete' && Boolean(window.AdelMotion) && Boolean(window.AdelBackup)`).catch(() => false)) break;
      }
      await wait(120);
      await fn(page);
    }
  });
}

test('patterns.md: flashcards keyboard flow reveals, rates, focuses, and persists', async () => {
  await openFixture('flashcards', extractPattern('flashcards'), {
    fn: async ({ evalJs, send }) => {
      assert.equal(await evalJs(`document.getElementById('card-front').textContent`), 'Foramen magnum');
      assert.equal(await evalJs(`document.getElementById('card-answer').hidden`), true);

      await evalJs(`document.getElementById('reveal-btn').focus()`);
      await pressKey(send, ...KEYS.Enter());
      assert.equal(await evalJs(`document.getElementById('card-answer').hidden`), false);
      assert.equal(await evalJs(`document.activeElement.getAttribute('data-rate')`), 'again');

      await pressKey(send, ...KEYS.Tab()); // Good
      assert.equal(await evalJs(`document.activeElement.getAttribute('data-rate')`), 'good');
      await pressKey(send, ...KEYS.Space());

      const state = await evalJs(`({
        front: document.getElementById('card-front').textContent,
        answerHidden: document.getElementById('card-answer').hidden,
        focusId: document.activeElement.id,
        saved: JSON.parse(localStorage.getItem('anatomy_cards_state') || '{}')
      })`);
      assert.equal(state.front, 'Atlas (C1)');
      assert.equal(state.answerHidden, true);
      assert.equal(state.focusId, 'reveal-btn');
      assert.equal(state.saved.cardIndex, 1);
      assert.equal(state.saved.ratings['Foramen magnum'], 'good');
    }
  });
});

test('patterns.md: quiz keyboard flow locks radios, announces status, and shows results', async () => {
  await openFixture('quiz', extractPattern('quiz'), {
    fn: async ({ evalJs, send }) => {
      // role="status" exists before answering
      assert.equal(await evalJs(`document.getElementById('quiz-feedback')?.getAttribute('role')`), 'status');

      // Q1: choose phrenic (2nd radio) via ArrowDown
      await evalJs(`document.querySelector('input[name="quiz-choice"]').focus()`);
      await pressKey(send, ...KEYS.ArrowDown());
      assert.equal(await evalJs(`document.querySelector('input[name="quiz-choice"]:checked')?.value`), 'phrenic');

      // Tab to Check Answer and press Enter
      await pressKey(send, ...KEYS.Tab());
      assert.equal(await evalJs(`document.activeElement.id`), 'quiz-check');
      await pressKey(send, ...KEYS.Enter());

      const q1 = await evalJs(`({
        feedback: document.getElementById('quiz-feedback').textContent,
        allLocked: [...document.querySelectorAll('input[name="quiz-choice"]')].every((r) => r.disabled),
        focusId: document.activeElement.id
      })`);
      assert.match(q1.feedback, /^Correct\./);
      assert.equal(q1.allLocked, true);
      assert.equal(q1.focusId, 'quiz-next');

      // Next Question -> Q2: choose sphenoid (wrong) via ArrowDown
      await pressKey(send, ...KEYS.Enter());
      await pressKey(send, ...KEYS.ArrowDown());
      await pressKey(send, ...KEYS.Tab());
      await pressKey(send, ...KEYS.Enter());
      assert.match(await evalJs(`document.getElementById('quiz-feedback').textContent`), /^Incorrect\./);

      // Show Results
      await pressKey(send, ...KEYS.Enter());
      const res = await evalJs(`({
        resultsVisible: !document.getElementById('quiz-results').hidden,
        score: document.getElementById('quiz-score').textContent,
        correct: document.getElementById('quiz-correct').textContent,
        focusId: document.activeElement.id
      })`);
      assert.equal(res.resultsVisible, true);
      assert.equal(res.score, '50%');
      assert.equal(res.correct, '1 / 2');
      assert.equal(res.focusId, 'quiz-retry');
    }
  });
});

test('patterns.md: sortable table sorts numbers numerically and text with localeCompare via keyboard', async () => {
  await openFixture('table', extractPattern('sortable-table'), {
    fn: async ({ evalJs, send }) => {
      // Focus Accuracy sort button and press Enter -> ascending numeric: 9%, 72%, 100%
      await evalJs(`document.querySelector('button[data-sort-col="1"]').focus()`);
      await pressKey(send, ...KEYS.Enter());
      const asc = await evalJs(`({
        sort: document.querySelectorAll('thead th')[1].getAttribute('aria-sort'),
        arrow: document.querySelectorAll('thead th')[1].querySelector('.sort-arrow').textContent,
        vals: [...document.querySelectorAll('tbody tr td:nth-child(2)')].map((td) => td.textContent.trim())
      })`);
      assert.deepEqual(asc, { sort: 'ascending', arrow: '↑', vals: ['9%', '72%', '100%'] });

      // Press Enter again -> descending numeric: 100%, 72%, 9%
      await pressKey(send, ...KEYS.Enter());
      const desc = await evalJs(`({
        sort: document.querySelectorAll('thead th')[1].getAttribute('aria-sort'),
        arrow: document.querySelectorAll('thead th')[1].querySelector('.sort-arrow').textContent,
        vals: [...document.querySelectorAll('tbody tr td:nth-child(2)')].map((td) => td.textContent.trim())
      })`);
      assert.deepEqual(desc, { sort: 'descending', arrow: '↓', vals: ['100%', '72%', '9%'] });

      // Focus Topic and sort ascending then descending
      await evalJs(`document.querySelector('button[data-sort-col="0"]').focus()`);
      await pressKey(send, ...KEYS.Enter());
      await pressKey(send, ...KEYS.Enter());
      assert.deepEqual(
        await evalJs(`[...document.querySelectorAll('tbody tr td:first-child')].map((td) => td.textContent.trim())`),
        ['Cardiology', 'Biochemistry', 'Anatomy']
      );
    }
  });
});

test('patterns.md: delete-all opens inline confirm, focuses Cancel, and deletes only on second click', async () => {
  await openFixture('delete-all', extractPattern('delete-all'), {
    fn: async ({ evalJs, send }) => {
      await evalJs(`localStorage.setItem('my_app_state', JSON.stringify({ items: [1, 2, 3] }))`);

      // Trigger delete via keyboard
      await evalJs(`document.getElementById('reset-trigger').focus()`);
      await pressKey(send, ...KEYS.Enter());

      const opened = await evalJs(`({
        confirmVisible: !document.getElementById('reset-confirm').hidden,
        focusId: document.activeElement.id,
        stillThere: localStorage.getItem('my_app_state')
      })`);
      assert.equal(opened.confirmVisible, true);
      assert.equal(opened.focusId, 'reset-cancel');
      assert.equal(opened.stillThere, '{"items":[1,2,3]}');

      // Cancel via Enter keeps data intact and restores focus
      await pressKey(send, ...KEYS.Enter());
      assert.equal(await evalJs(`document.getElementById('reset-confirm').hidden`), true);
      assert.equal(await evalJs(`document.activeElement.id`), 'reset-trigger');
      assert.equal(await evalJs(`localStorage.getItem('my_app_state')`), '{"items":[1,2,3]}');

      // Reopen, Escape closes and keeps data
      await pressKey(send, ...KEYS.Enter());
      await pressKey(send, ...KEYS.Escape());
      assert.equal(await evalJs(`document.getElementById('reset-confirm').hidden`), true);
      assert.equal(await evalJs(`localStorage.getItem('my_app_state')`), '{"items":[1,2,3]}');

      // Reopen, Tab to Delete Everything, press Enter -> deletes via AdelBackup.deleteAll()
      await pressKey(send, ...KEYS.Enter());
      await pressKey(send, ...KEYS.Tab());
      assert.equal(await evalJs(`document.activeElement.id`), 'reset-confirm-btn');
      await pressKey(send, ...KEYS.Enter());
      assert.equal(await evalJs(`localStorage.getItem('my_app_state')`), null);
    }
  });
});

test('patterns.md: more-tab opens sheet via keyboard, navigates, closes sheet, and keeps More active', async () => {
  const snippet = extractPattern('more-tab');
  const html = `
    <div class="app-shell">
      <div class="workspace">
        <header class="topbar"><h1 class="topbar-title" id="topbar-title">Overview</h1></header>
        <main id="main-canvas" class="main-canvas">
          <div id="view-root">
            <div class="view is-active" data-view="overview">Overview</div>
            <div class="view" data-view="archive" hidden>Archive</div>
          </div>
        </main>
      </div>
      <nav class="tab-bar glass" id="mobile-tab-bar" aria-label="Primary navigation">
        <span class="tab-bar-indicator" id="tab-bar-indicator" aria-hidden="true"></span>
        <button type="button" class="tab-item is-active" data-nav="overview" aria-current="page"><span class="tab-label">Overview</span></button>
        ${snippet.replace(/<dialog[\s\S]*$/m, '')}
      </nav>
    </div>
    ${snippet.slice(snippet.indexOf('<dialog'))}
    <script>AdelMotion.initNav({ defaultView: 'overview', syncUrl: false });</script>
  `;
  await openFixture('more-tab', html, {
    phone: true,
    fn: async ({ evalJs, send }) => {
      await evalJs(`document.getElementById('more-tab').focus()`);
      await pressKey(send, ...KEYS.Enter());
      await wait(250);
      assert.equal(await evalJs(`document.getElementById('more-dialog').open`), true);

      await evalJs(`document.querySelector('#more-dialog [data-nav="archive"]').focus()`);
      await pressKey(send, ...KEYS.Enter());
      await wait(450);

      assert.deepEqual(
        await evalJs(`({
          open: document.getElementById('more-dialog').open,
          title: document.getElementById('topbar-title').textContent,
          activeView: document.querySelector('.view.is-active').dataset.view,
          moreActive: document.getElementById('more-tab').classList.contains('is-active')
        })`),
        { open: false, title: 'Archive', activeView: 'archive', moreActive: true }
      );
    }
  });
});
