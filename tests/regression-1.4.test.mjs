import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { withHeadlessPage } from '../scripts/_cdp.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adel-reg-'));
test.after(() => fs.rmSync(tmp, { recursive: true, force: true }));

const run = (script, ...args) => {
  const r = spawnSync(process.execPath, [path.join(root, 'scripts', script), ...args], { encoding: 'utf8' });
  return { code: r.status, out: r.stdout + r.stderr };
};
const scaffold = (dir, name, ...extra) => run('create-app.mjs', path.join(tmp, dir), '--name', name, ...extra);
const read = (...p) => fs.readFileSync(path.join(tmp, ...p), 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Opens a scaffolded app. size: 'phone' | 'desktop'. url overrides the address (used for file://).
async function open(dir, size, fn, url) {
  await withHeadlessPage({
    serveRoot: path.join(tmp, dir),
    fn: async (page) => {
      const phone = size === 'phone';
      await page.send('Emulation.setDeviceMetricsOverride', {
        width: phone ? 390 : 1280, height: phone ? 844 : 800, deviceScaleFactor: 1, mobile: phone
      });
      await page.send('Page.navigate', { url: url || `${page.baseUrl}/index.html` });
      for (let i = 0; i < 100; i++) {
        await wait(60);
        if (await page.evalJs(`document.readyState === 'complete' && Boolean(window.AdelMotion)`).catch(() => false)) break;
      }
      await wait(150);
      await fn(page);
    }
  });
}

test('S1 create-app never overwrites existing files unless told to', () => {
  fs.mkdirSync(path.join(tmp, 's1'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 's1', 'index.html'), 'MINE');
  assert.notEqual(scaffold('s1', 'Demo').code, 0);
  assert.equal(read('s1', 'index.html'), 'MINE');
  assert.equal(fs.existsSync(path.join(tmp, 's1', 'sw.js')), false, 'nothing may be written on conflict');
  assert.equal(scaffold('s1', 'Demo', '--skip-existing').code, 0);
  assert.equal(read('s1', 'index.html'), 'MINE');
  assert.equal(fs.existsSync(path.join(tmp, 's1', 'sw.js')), true);
});

test('S2 React shell keeps a stable tab list and ships a runnable project', () => {
  assert.equal(scaffold('s2', 'React App', '--mode', 'react').code, 0);
  for (const f of ['package.json', 'vite.config.js', 'src/main.jsx', 'src/App.jsx']) {
    assert.ok(fs.existsSync(path.join(tmp, 's2', f)), `missing ${f}`);
  }
  assert.match(read('s2', 'src', 'components', 'AppShell.jsx'), /mobileTabs\s*=\s*useMemo\(/);
});

test('S3 an app never matches the cache of an app whose name starts the same', () => {
  scaffold('habit', 'Habit');
  const sw = read('habit', 'sw.js');
  const prefix = sw.match(/CACHE_PREFIX = '([^']+)'/)[1];
  scaffold('habit-tracker', 'Habit Tracker');
  const other = read('habit-tracker', 'sw.js').match(/CACHE_PREFIX = '([^']+)'/)[1];
  assert.equal(`${other}v1`.startsWith(prefix), false, `"${prefix}" also matches "${other}v1"`);
});

test('S4 slugs handle umlauts and never fall back to a shared name', () => {
  assert.match(scaffold('s4', 'Prüfungstrainer').out, /pruefungstrainer/);
  assert.notEqual(scaffold('s4b', '日本語').code, 0);
});

test('S5 every app file works offline', async () => {
  scaffold('s5', 'Offline');
  fs.writeFileSync(path.join(tmp, 's5', 'js', 'app.js'), 'window.appLoaded = true;');
  const html = read('s5', 'index.html').replace('<script src="js/motion.js"></script>', '$&<script src="js/app.js"></script>');
  fs.writeFileSync(path.join(tmp, 's5', 'index.html'), html);
  assert.notEqual(run('check-app.mjs', path.join(tmp, 's5')).code, 0, 'check-app must notice the stale file list');
  assert.equal(run('sync-precache.mjs', path.join(tmp, 's5')).code, 0);
  await open('s5', 'desktop', async ({ evalJs, send, baseUrl, stopServer }) => {
    await evalJs(`navigator.serviceWorker.ready.then(() => true)`);
    await wait(500);
    await stopServer();
    await send('Page.navigate', { url: `${baseUrl}/?view=items` });
    await wait(1200);
    assert.equal(await evalJs(`window.appLoaded === true`), true);
    assert.equal(await evalJs(`document.querySelector('.view.is-active').dataset.view`), 'items');
  });
});

test('S6-S8 navigation: scroll, titles and the More tab', async () => {
  scaffold('nav', 'Nav');
  await open('nav', 'phone', async ({ evalJs }) => {
    await evalJs(`(() => {
      for (const v of ['overview', 'items']) {
        const d = document.createElement('div'); d.style.height = '3000px';
        document.querySelector('.view[data-view=' + v + ']').append(d);
      }
      document.getElementById('view-root').insertAdjacentHTML('beforeend', '<div class="view" data-view="archive" hidden>Archive</div>');
      document.querySelector('.tab-item[data-nav=settings]').outerHTML = '<button type="button" class="tab-item" data-nav-more><span class="tab-label">More</span></button>';
      document.body.insertAdjacentHTML('beforeend', '<dialog id="more" class="modal-dialog"><div class="modal-body"><button class="ios-row" data-nav="archive"><span data-nav-label>Archive</span><span class="rail-badge">3</span></button></div></dialog>');
      scrollTo(0, 1800);
    })()`);
    await wait(100);
    await evalJs(`document.querySelector('.tab-item[data-nav=items]').click()`);
    await wait(400);
    assert.equal(await evalJs(`scrollY`), 0, 'a new view must start at the top');
    await evalJs(`history.back()`);
    await wait(500);
    assert.ok((await evalJs(`scrollY`)) > 1500, 'Back must return to the old position');

    await evalJs(`document.getElementById('more').showModal()`);
    await wait(300);
    await evalJs(`document.querySelector('#more [data-nav]').click()`);
    await wait(700);
    assert.deepEqual(
      await evalJs(`[document.getElementById('more').open, document.getElementById('topbar-title').textContent, document.querySelector('.tab-item.is-active')?.textContent]`),
      [false, 'Archive', 'More']
    );
  });
});

test('S9 the skip link keeps the current view in single-file apps', async () => {
  scaffold('solo', 'Solo', '--mode', 'single');
  await open('solo', 'desktop', async ({ evalJs }) => {
    await evalJs(`document.querySelector('.rail-item[data-nav=settings]').click()`);
    await wait(200);
    await evalJs(`document.querySelector('.skip-link').click()`);
    await wait(300);
    assert.equal(await evalJs(`document.querySelector('.view.is-active').dataset.view`), 'settings');
  }, pathToFileURL(path.join(tmp, 'solo', 'index.html')).href);
});

test('S10-S12 toasts and menus', async () => {
  scaffold('ui', 'UI');
  await open('ui', 'desktop', async ({ evalJs }) => {
    await evalJs(`document.getElementById('app-dialog').showModal()`);
    await wait(300);
    await evalJs(`AdelMotion.toast('Export failed', 'danger')`);
    await wait(400);
    assert.equal(await evalJs(`[...document.querySelectorAll('#app-dialog .action-bar .btn')].every((b) => {
      const r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; })`), true, 'toast covers the dialog buttons');

    assert.equal(await evalJs(`(() => {
      document.body.insertAdjacentHTML('afterbegin', '<dialog id="top"><button>ok</button></dialog>');
      document.getElementById('top').showModal();
      const id = AdelMotion.toast('x', 'danger').el.closest('dialog').id;
      document.getElementById('top').close(); document.getElementById('app-dialog').close();
      return id; })()`), 'top', 'toast must open in the topmost dialog');

    assert.equal(await evalJs(`(async () => {
      const el = AdelMotion.toast('hi', 'ok', { duration: 700 }).el;
      for (const type of ['mouseenter', 'focusin', 'mouseleave']) el.dispatchEvent(new Event(type));
      await new Promise((r) => setTimeout(r, 1100));
      return el.isConnected && !el.classList.contains('is-leaving'); })()`), true, 'toast must stay while it has focus');

    await evalJs(`document.querySelector('.rail-item[data-nav=items]').click()`);
    await wait(200);
    await evalJs(`document.querySelector('[popovertarget]').click()`);
    await wait(300);
    await evalJs(`document.querySelector('.menu-item').click()`);
    await wait(200);
    assert.equal(await evalJs(`document.querySelector('.popover-menu').matches(':popover-open')`), false, 'menu must close after a choice');
  });
});

test('S13 bundler refuses incomplete bundles and keeps module scripts', () => {
  const dir = path.join(tmp, 'bundle');
  fs.mkdirSync(dir);
  fs.writeFileSync(path.join(dir, 'a.css'), 'p { color: green }');
  fs.writeFileSync(path.join(dir, 'm.js'), 'document.title = "module";');
  const page = (extra) => `<!doctype html><html><head><link href="a.css" rel="stylesheet" />${extra}<script type="module" src="m.js"></script></head><body></body></html>`;
  fs.writeFileSync(path.join(dir, 'bad.html'), page('<link rel="stylesheet" href="missing.css" />'));
  assert.notEqual(run('bundle-single-file.mjs', path.join(dir, 'bad.html'), path.join(dir, 'bad.out.html')).code, 0);
  fs.writeFileSync(path.join(dir, 'good.html'), page(''));
  assert.equal(run('bundle-single-file.mjs', path.join(dir, 'good.html'), path.join(dir, 'good.out.html')).code, 0);
  const out = read('bundle', 'good.out.html');
  assert.match(out, /color: green/);
  assert.match(out, /<script[^>]*type="module"/);
});

test('S14 check-app opens every view', () => {
  scaffold('hidden', 'Hidden');
  const file = path.join(tmp, 'hidden', 'index.html');
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(/(<h2>(?:Library|Bibliothek)<\/h2>)/, '$1<div style="width:1600px">wide</div>');
  assert.notEqual(after, before, 'failed to inject wide element into library view');
  fs.writeFileSync(file, after);
  run('sync-precache.mjs', path.join(tmp, 'hidden'));
  const r = run('check-app.mjs', path.join(tmp, 'hidden'));
  assert.notEqual(r.code, 0);
  assert.match(r.out, /items\] horizontal overflow/);
});

test('S15 backup exports real data and never accepts a bad file', async () => {
  scaffold('bk', 'Backup');
  await open('bk', 'desktop', async ({ evalJs }) => {
    const r = await evalJs(`(async () => {
      const KEY = 'backup_state';
      localStorage.setItem(KEY, JSON.stringify({ cards: [1, 2] }));
      let blob; URL.createObjectURL = (b) => { blob = b; return 'blob:x'; };
      HTMLAnchorElement.prototype.click = () => {};
      document.getElementById('export-btn').click();
      const text = await blob.text();
      const backup = AdelBackup.create({ stateKey: KEY, schema: 1 });
      const errors = [];
      for (const bad of ['{oops', '{"app":"other","schema":1,"data":{}}', '{"app":"backup_state","schema":9,"data":{}}', '{"app":"backup_state","schema":1,"data":[]}']) {
        await backup.importBackup(new File([bad], 'b.json')).catch((e) => errors.push(e.message));
      }
      const untouched = localStorage.getItem(KEY);
      backup.deleteAll();
      await backup.importBackup(new File([text], 'b.json'));
      return { errors: errors.length, untouched, restored: localStorage.getItem(KEY) };
    })()`);
    assert.deepEqual(r, { errors: 4, untouched: '{"cards":[1,2]}', restored: '{"cards":[1,2]}' });
  });
});
