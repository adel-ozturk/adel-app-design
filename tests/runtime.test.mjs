import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const themeInitSrc = fs.readFileSync(path.join(rootDir, 'resources/theme-init.js'), 'utf8');
const motionSrc = fs.readFileSync(path.join(rootDir, 'resources/motion.js'), 'utf8');
const swSrc = fs.readFileSync(path.join(rootDir, 'resources/sw-template.js'), 'utf8');

function createClassList() {
  const set = new Set();
  return {
    add: (...names) => names.forEach((n) => set.add(n)),
    remove: (...names) => names.forEach((n) => set.delete(n)),
    contains: (n) => set.has(n),
    toggle: (n, force) => {
      if (force === true) { set.add(n); return true; }
      if (force === false) { set.delete(n); return false; }
      if (set.has(n)) { set.delete(n); return false; }
      set.add(n); return true;
    }
  };
}

function createEmitter() {
  const map = new Map();
  return {
    addEventListener(type, fn) {
      if (!map.has(type)) map.set(type, []);
      map.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = map.get(type);
      if (!list) return;
      map.set(type, list.filter((f) => f !== fn));
    },
    dispatchEvent(evt) {
      const event = typeof evt === 'string' ? { type: evt } : evt;
      event.defaultPrevented = Boolean(event.defaultPrevented);
      event.preventDefault = () => { event.defaultPrevented = true; };
      if (!('target' in event)) event.target = this;
      const list = map.get(event.type) || [];
      for (const fn of [...list]) fn(event);
      return event;
    },
    listenerCount(type) {
      return (map.get(type) || []).length;
    }
  };
}

function createElement(tag, id = '') {
  const emitter = createEmitter();
  const attrs = new Map();
  if (id) attrs.set('id', id);
  const el = {
    tagName: tag.toUpperCase(),
    nodeType: 1,
    id,
    className: '',
    textContent: '',
    value: '',
    open: false,
    offsetParent: {},
    offsetLeft: 0,
    offsetTop: 0,
    offsetWidth: 80,
    offsetHeight: 40,
    style: {},
    classList: createClassList(),
    children: [],
    parentNode: null,
    isContentEditable: false,
    getClientRects() { return [{ width: this.offsetWidth, height: this.offsetHeight }]; },
    setAttribute(k, v) {
      attrs.set(k, String(v));
      if (k === 'id') this.id = String(v);
      if (k === 'class') this.className = String(v);
    },
    getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
    hasAttribute(k) { return attrs.has(k); },
    removeAttribute(k) { attrs.delete(k); },
    appendChild(child) {
      if (child.parentNode && child.parentNode.removeChild) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    insertBefore(child) {
      child.parentNode = this;
      this.children.unshift(child);
      return child;
    },
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx !== -1) this.children.splice(idx, 1);
      child.parentNode = null;
      return child;
    },
    querySelector(sel) {
      if (sel === '.toast-root--in-dialog') return this.children.find((c) => c.className.includes('toast-root--in-dialog')) || null;
      return null;
    },
    querySelectorAll() { return []; },
    contains(node) {
      if (node === this) return true;
      return this.children.some((c) => c.contains && c.contains(node));
    },
    closest() { return null; },
    matches() { return false; },
    getBoundingClientRect() { return { top: 100, left: 100, width: 300, height: 200, right: 400, bottom: 300 }; },
    getAnimations() { return []; },
    focus() { this._focused = true; },
    blur() { this._blurred = true; },
    select() { this._selected = true; },
    close(returnValue) {
      this.open = false;
      this.returnValue = returnValue;
      this.dispatchEvent({ type: 'close', target: this });
    },
    ...emitter
  };
  return el;
}

function createEnv({ systemDark = false, reducedMotion = true, storage = {}, throwOnStorage = false } = {}) {
  const store = new Map(Object.entries(storage));
  const localStorage = {
    getItem(k) { if (throwOnStorage) throw new Error('blocked'); return store.has(k) ? store.get(k) : null; },
    setItem(k, v) { if (throwOnStorage) throw new Error('blocked'); store.set(k, String(v)); },
    removeItem(k) { if (throwOnStorage) throw new Error('blocked'); store.delete(k); }
  };

  const darkMqlListeners = [];
  const darkMql = {
    matches: systemDark,
    addEventListener(type, fn) { if (type === 'change') darkMqlListeners.push(fn); },
    removeEventListener(type, fn) {
      const idx = darkMqlListeners.indexOf(fn);
      if (idx !== -1) darkMqlListeners.splice(idx, 1);
    },
    setMatches(next) {
      this.matches = next;
      for (const fn of [...darkMqlListeners]) fn({ matches: next });
    },
    listenerCount: () => darkMqlListeners.length
  };

  const html = createElement('html');
  const csMeta = createElement('meta'); csMeta.setAttribute('name', 'color-scheme'); csMeta.setAttribute('content', 'light dark');
  const tcMeta = createElement('meta'); tcMeta.setAttribute('name', 'theme-color'); tcMeta.setAttribute('content', '#F2F2F7');
  const toastRoot = createElement('div', 'toast-root');
  const themeToggleLabel = createElement('span');
  const themeToggle = createElement('button');
  themeToggle.className = 'theme-toggle';
  themeToggle.querySelector = (sel) => (sel === '.theme-toggle-label' ? themeToggleLabel : null);
  const searchInput = createElement('input');
  searchInput.className = 'search-input';
  searchInput.matches = (sel) => sel.includes('.search-input');

  const docEmitter = createEmitter();
  const winEmitter = createEmitter();
  let openDialog = null;

  const document = {
    documentElement: html,
    activeElement: null,
    getElementById(id) { return id === 'toast-root' ? toastRoot : null; },
    querySelector(sel) {
      if (sel === 'meta[name="color-scheme"]') return csMeta;
      if (sel === 'meta[name="theme-color"]') return tcMeta;
      if (sel === 'dialog[open]') return openDialog;
      if (sel.includes('.search-input')) return searchInput;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '.theme-toggle') return [themeToggle];
      if (sel === 'dialog[open]') return openDialog ? [openDialog] : [];
      return [];
    },
    createElement: (tag) => createElement(tag),
    createElementNS: (_ns, tag) => createElement(tag),
    ...docEmitter
  };

  const timers = [];
  const win = {
    document,
    localStorage,
    innerWidth: 1024,
    innerHeight: 768,
    scrollY: 0,
    performance: { now: () => 0 },
    setTimeout(fn, ms) { const t = { fn, ms, cleared: false }; timers.push(t); return t; },
    clearTimeout(t) { if (t) t.cleared = true; },
    matchMedia(q) {
      if (q.includes('prefers-color-scheme: dark')) return darkMql;
      if (q.includes('prefers-reduced-motion: reduce')) return { matches: reducedMotion, addEventListener() {}, removeEventListener() {} };
      return { matches: false, addEventListener() {}, removeEventListener() {} };
    },
    ...winEmitter
  };
  win.window = win;

  const context = vm.createContext({
    window: win, document, localStorage, performance: win.performance,
    setTimeout: win.setTimeout, clearTimeout: win.clearTimeout,
    Event: class Event { constructor(type, opts) { this.type = type; this.bubbles = Boolean(opts && opts.bubbles); } }
  });

  return { context, win, document, html, csMeta, tcMeta, toastRoot, themeToggle, themeToggleLabel, searchInput, darkMql, store, timers, setOpenDialog: (d) => { openDialog = d; } };
}

test('theme-init.js resolves system, explicit, JSON state, corrupt JSON, and blocked storage', () => {
  let env = createEnv({ systemDark: true });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'dark');
  assert.equal(env.html.getAttribute('data-theme-pref'), 'system');
  assert.equal(env.tcMeta.getAttribute('content'), '#000000');

  env = createEnv({ systemDark: true, storage: { adel_app_theme: 'light' } });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'light');
  assert.equal(env.csMeta.getAttribute('content'), 'light');

  env = createEnv({ systemDark: false, storage: { adel_app_theme: JSON.stringify({ settings: { theme: 'dark' } }) } });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'dark');

  env = createEnv({ systemDark: false, storage: { adel_app_theme: '{not-json' } });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'light');
  assert.equal(env.html.getAttribute('data-theme-pref'), 'system');

  env = createEnv({ systemDark: true, throwOnStorage: true });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'dark');
});

test('Bug #1: AdelTheme preserves existing JSON app state across all theme switches', () => {
  const initialState = { progress: { completed: 42 }, notes: ['hello'], settings: { theme: 'light', sound: true } };
  const env = createEnv({ storage: { my_app_state: JSON.stringify(initialState) } });
  vm.runInContext(motionSrc, env.context);
  const ctrl = env.win.AdelTheme.init({ storageKey: 'my_app_state' });

  ctrl.setTheme('dark');
  let saved = JSON.parse(env.store.get('my_app_state'));
  assert.deepEqual(saved.progress, { completed: 42 });
  assert.deepEqual(saved.notes, ['hello']);
  assert.equal(saved.settings.sound, true);
  assert.equal(saved.settings.theme, 'dark');

  ctrl.setTheme('system');
  saved = JSON.parse(env.store.get('my_app_state'));
  assert.deepEqual(saved.progress, { completed: 42 }, 'switching to system must NOT delete JSON state');
  assert.equal(saved.settings.theme, 'system');
  ctrl.destroy();
});

test('AdelTheme supports full translatable ARIA sentences', () => {
  const env = createEnv({ systemDark: true });
  vm.runInContext(motionSrc, env.context);
  const ctrl = env.win.AdelTheme.init({
    labels: {
      system: 'Sistem',
      light: 'Acik',
      dark: 'Koyu',
      ariaSystem: 'Tema: {pref} ({resolved}). Degistirmek icin tikla.',
      ariaExplicit: 'Tema: {pref}. Degistirmek icin tikla.'
    }
  });
  assert.equal(env.themeToggle.getAttribute('aria-label'), 'Tema: Sistem (Koyu). Degistirmek icin tikla.');
  ctrl.setTheme('light');
  assert.equal(env.themeToggle.getAttribute('aria-label'), 'Tema: Acik. Degistirmek icin tikla.');
  ctrl.destroy();
});

test('Bug #4: AdelMotion.toast mounts inside open dialog and migrates back on close', () => {
  const env = createEnv({ reducedMotion: true });
  vm.runInContext(motionSrc, env.context);
  const dialog = createElement('dialog', 'd-toast');
  dialog.open = true;
  env.win.AdelMotion.wireDialog(dialog);
  env.setOpenDialog(dialog);

  const t = env.win.AdelMotion.toast('Inside dialog error', 'danger');
  const inDialogRoot = dialog.querySelector('.toast-root--in-dialog');
  assert.ok(inDialogRoot, 'toast root should be mounted inside open dialog');
  assert.ok(inDialogRoot.contains(t.el));

  dialog.close();
  assert.ok(env.toastRoot.contains(t.el), 'toast should migrate back to #toast-root on dialog close');
});

test('Bug #5: wireDialog ignores child cancel, ignores drag-select backdrop release, prevents double onClose', () => {
  const env = createEnv({ reducedMotion: true });
  vm.runInContext(motionSrc, env.context);
  const dialog = createElement('dialog', 'd1');
  dialog.open = true;
  let calls = 0;
  env.win.AdelMotion.wireDialog(dialog, { onClose: () => { calls++; dialog.close(); } });

  // Child file-input cancel event MUST NOT close dialog
  const fileInput = createElement('input');
  const childCancel = dialog.dispatchEvent({ type: 'cancel', target: fileInput });
  assert.equal(childCancel.defaultPrevented, false);
  assert.equal(dialog.open, true);
  assert.equal(calls, 0);

  // Drag-select starting inside dialog and ending on backdrop MUST NOT close dialog
  dialog.dispatchEvent({ type: 'pointerdown', target: dialog, clientX: 150, clientY: 150 });
  dialog.dispatchEvent({ type: 'click', target: dialog, clientX: 10, clientY: 10 });
  assert.equal(dialog.open, true);
  assert.equal(calls, 0);

  // Genuine backdrop press+click closes EXACTLY ONCE even if repeated
  dialog.dispatchEvent({ type: 'pointerdown', target: dialog, clientX: 10, clientY: 10 });
  dialog.dispatchEvent({ type: 'click', target: dialog, clientX: 10, clientY: 10 });
  dialog.dispatchEvent({ type: 'click', target: dialog, clientX: 10, clientY: 10 });
  assert.equal(dialog.open, false);
  assert.equal(calls, 1);
});

test('Bug #9: updateTabIndicator works on fixed elements whose offsetParent is null', () => {
  const env = createEnv({ reducedMotion: true });
  vm.runInContext(motionSrc, env.context);
  const bar = createElement('nav');
  bar.offsetParent = null; // Simulate position: fixed!
  const indicator = createElement('span');
  const activeTab = createElement('button');
  activeTab.offsetLeft = 12;
  activeTab.offsetWidth = 96;
  bar.querySelector = () => activeTab;

  env.win.AdelMotion.updateTabIndicator(bar, indicator, false);
  assert.ok(indicator.classList.contains('is-ready'));
  assert.equal(indicator.style.width, '96px');
  assert.equal(indicator.style.transform, 'translate3d(12px, 0, 0)');
});

test('Bug #3 & #8: sw-template deletes only own CACHE_PREFIX, skips private APIs, falls back for navigations', async () => {
  const listeners = new Map();
  const storedCaches = new Map([
    ['other-app-v1', new Map([['https://example.com/app/index.html', { ok: true, id: 'wrong-sibling-shell' }]])],
    ['adel-app-other-v1', new Map()],
    ['adel-app-v1', new Map()],
    ['adel-app::v0', new Map()],
    ['adel-app::v1', new Map([['https://example.com/app/index.html', { ok: true, id: 'shell' }]])]
  ]);
  const cachesMock = {
    async keys() { return [...storedCaches.keys()]; },
    async delete(k) { storedCaches.delete(k); return true; },
    async open(k) {
      if (!storedCaches.has(k)) storedCaches.set(k, new Map());
      const m = storedCaches.get(k);
      return {
        async addAll() {},
        async match(req) { return m.get(typeof req === 'string' ? req : req.url); },
        async put(req, res) { m.set(typeof req === 'string' ? req : req.url, res); }
      };
    },
    async match(key) {
      for (const m of storedCaches.values()) {
        if (m.has(key)) return m.get(key);
      }
      return undefined;
    }
  };
  const swContext = vm.createContext({
    URL,
    setTimeout,
    caches: cachesMock,
    fetch: async () => { throw new Error('offline'); },
    self: {
      location: { href: 'https://example.com/app/sw.js', origin: 'https://example.com' },
      registration: { scope: 'https://example.com/app/' },
      addEventListener(type, fn) { listeners.set(type, fn); },
      skipWaiting() {},
      clients: { claim() {} }
    }
  });
  vm.runInContext(swSrc, swContext);

  // Activate deletes adel-app-v0 ONLY, leaving other-app-v1 intact
  let waitPromise;
  listeners.get('activate')({ waitUntil: (p) => { waitPromise = p; } });
  await waitPromise;
  assert.equal(storedCaches.has('other-app-v1'), true, 'sibling app cache must survive');
  assert.equal(storedCaches.has('adel-app-other-v1'), true, 'app whose name starts with this one must survive');
  assert.equal(storedCaches.has('adel-app::v0'), false, 'old cache with same prefix must be deleted');
  assert.equal(storedCaches.has('adel-app-v1'), false, 'own pre-1.4 cache must be deleted');
  assert.equal(storedCaches.has('adel-app::v1'), true);

  // Private API endpoint is NOT intercepted
  let intercepted = false;
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://example.com/app/api/private', mode: 'cors' },
    respondWith() { intercepted = true; }
  });
  assert.equal(intercepted, false, 'un-allowlisted API endpoint must not be intercepted');

  // Deep navigation offline falls back to cached index.html
  let navResponsePromise;
  listeners.get('fetch')({
    request: { method: 'GET', url: 'https://example.com/app/?view=library', mode: 'navigate' },
    respondWith(p) { navResponsePromise = p; }
  });
  const navRes = await navResponsePromise;
  assert.equal(navRes.id, 'shell');
});

test('AdelMotion.toast escapes HTML safely and AdelMotion.initShortcuts handles / and Escape', () => {
  const env = createEnv({ reducedMotion: true });
  vm.runInContext(motionSrc, env.context);
  const payload = '<img src=x onerror=alert(1)> saved';
  const infoToast = env.win.AdelMotion.toast(payload, 'info');
  assert.equal(infoToast.el.children.find((c) => c.className === 'toast-msg').textContent, payload);

  const destroy = env.win.AdelMotion.initShortcuts();
  const focusEvt = env.document.dispatchEvent({ type: 'keydown', key: '/', target: env.html });
  assert.equal(focusEvt.defaultPrevented, true);
  assert.equal(env.searchInput._focused, true);

  env.searchInput.value = 'abc';
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', target: env.searchInput });
  assert.equal(env.searchInput.value, '');
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', target: env.searchInput });
  assert.equal(env.searchInput._blurred, true);
  destroy();
});
