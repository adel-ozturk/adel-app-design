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
    style: {},
    classList: createClassList(),
    children: [],
    parentNode: null,
    isContentEditable: false,
    setAttribute(k, v) {
      attrs.set(k, String(v));
      if (k === 'id') this.id = String(v);
      if (k === 'class') this.className = String(v);
    },
    getAttribute(k) {
      return attrs.has(k) ? attrs.get(k) : null;
    },
    hasAttribute(k) {
      return attrs.has(k);
    },
    removeAttribute(k) {
      attrs.delete(k);
    },
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    },
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx !== -1) this.children.splice(idx, 1);
      child.parentNode = null;
      return child;
    },
    querySelector() {
      return null;
    },
    querySelectorAll() {
      return [];
    },
    contains(node) {
      if (node === this) return true;
      return this.children.some((c) => c.contains && c.contains(node));
    },
    closest() {
      return null;
    },
    matches() {
      return false;
    },
    getBoundingClientRect() {
      return { top: 100, left: 100, width: 300, height: 200 };
    },
    getAnimations() {
      return [];
    },
    focus() {
      this._focused = true;
    },
    blur() {
      this._blurred = true;
    },
    select() {
      this._selected = true;
    },
    close(returnValue) {
      this.open = false;
      this.returnValue = returnValue;
    },
    ...emitter
  };
  return el;
}

function createEnv({ systemDark = false, reducedMotion = true, storage = {}, throwOnStorage = false } = {}) {
  const store = new Map(Object.entries(storage));
  const localStorage = {
    getItem(k) {
      if (throwOnStorage) throw new Error('blocked');
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      if (throwOnStorage) throw new Error('blocked');
      store.set(k, String(v));
    },
    removeItem(k) {
      if (throwOnStorage) throw new Error('blocked');
      store.delete(k);
    }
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
  const csMeta = createElement('meta');
  csMeta.setAttribute('name', 'color-scheme');
  csMeta.setAttribute('content', 'light dark');
  const tcMeta = createElement('meta');
  tcMeta.setAttribute('name', 'theme-color');
  tcMeta.setAttribute('content', '#F2F2F7');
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
    getElementById(id) {
      return id === 'toast-root' ? toastRoot : null;
    },
    querySelector(sel) {
      if (sel === 'meta[name="color-scheme"]') return csMeta;
      if (sel === 'meta[name="theme-color"]') return tcMeta;
      if (sel === 'dialog[open]') return openDialog;
      if (sel.includes('.search-input')) return searchInput;
      return null;
    },
    querySelectorAll(sel) {
      if (sel === '.theme-toggle') return [themeToggle];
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
    scrollY: 0,
    performance: { now: () => 0 },
    setTimeout(fn, ms) {
      const t = { fn, ms, cleared: false };
      timers.push(t);
      return t;
    },
    clearTimeout(t) {
      if (t) t.cleared = true;
    },
    matchMedia(q) {
      if (q.includes('prefers-color-scheme: dark')) return darkMql;
      if (q.includes('prefers-reduced-motion: reduce')) return { matches: reducedMotion, addEventListener() {}, removeEventListener() {} };
      return { matches: false, addEventListener() {}, removeEventListener() {} };
    },
    ...winEmitter
  };
  win.window = win;

  const context = vm.createContext({
    window: win,
    document,
    localStorage,
    performance: win.performance,
    setTimeout: win.setTimeout,
    clearTimeout: win.clearTimeout,
    Event: class Event { constructor(type, opts) { this.type = type; this.bubbles = Boolean(opts && opts.bubbles); } }
  });

  return {
    context,
    win,
    document,
    html,
    csMeta,
    tcMeta,
    toastRoot,
    themeToggle,
    themeToggleLabel,
    searchInput,
    darkMql,
    store,
    timers,
    setOpenDialog: (d) => { openDialog = d; }
  };
}

test('theme-init.js resolves system, explicit, JSON state, and blocked storage cleanly', () => {
  // System dark
  let env = createEnv({ systemDark: true });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'dark');
  assert.equal(env.html.getAttribute('data-theme-pref'), 'system');
  assert.equal(env.csMeta.getAttribute('content'), 'light dark');
  assert.equal(env.tcMeta.getAttribute('content'), '#000000');

  // Explicit light overriding dark OS
  env = createEnv({ systemDark: true, storage: { adel_app_theme: 'light' } });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'light');
  assert.equal(env.html.getAttribute('data-theme-pref'), 'light');
  assert.equal(env.csMeta.getAttribute('content'), 'light');
  assert.equal(env.tcMeta.getAttribute('content'), '#F2F2F7');

  // Legacy JSON state object { settings: { theme } }
  env = createEnv({ systemDark: false, storage: { adel_app_theme: JSON.stringify({ settings: { theme: 'dark' } }) } });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'dark');
  assert.equal(env.html.getAttribute('data-theme-pref'), 'dark');

  // Corrupt JSON falls back to system
  env = createEnv({ systemDark: false, storage: { adel_app_theme: '{not-json' } });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'light');
  assert.equal(env.html.getAttribute('data-theme-pref'), 'system');

  // Throwing localStorage does not crash
  env = createEnv({ systemDark: true, throwOnStorage: true });
  vm.runInContext(themeInitSrc, env.context);
  assert.equal(env.html.getAttribute('data-theme'), 'dark');
});

test('AdelTheme cycles system -> light -> dark -> system, reacts to OS change, syncs storage, and cleans up', () => {
  const env = createEnv({ systemDark: false });
  vm.runInContext(motionSrc, env.context);
  const events = [];
  const ctrl = env.win.AdelTheme.init({ onChange: (s) => events.push(s) });

  assert.equal(ctrl.getPreference(), 'system');
  assert.equal(ctrl.getResolved(), 'light');

  // Live OS change updates theme while in system mode
  env.darkMql.setMatches(true);
  assert.equal(ctrl.getResolved(), 'dark');
  assert.equal(env.html.getAttribute('data-theme'), 'dark');

  // Cycle -> light (stored)
  ctrl.cycle(env.themeToggle);
  assert.equal(ctrl.getPreference(), 'light');
  assert.equal(env.store.get('adel_app_theme'), 'light');
  assert.equal(env.themeToggleLabel.textContent, 'Light');

  // OS change does NOT override explicit light pin
  env.darkMql.setMatches(false);
  env.darkMql.setMatches(true);
  assert.equal(ctrl.getResolved(), 'light');

  // Cycle -> dark (stored)
  ctrl.cycle(env.themeToggle);
  assert.equal(ctrl.getPreference(), 'dark');
  assert.equal(env.store.get('adel_app_theme'), 'dark');

  // Cycle -> system (storage key removed)
  ctrl.cycle(env.themeToggle);
  assert.equal(ctrl.getPreference(), 'system');
  assert.equal(env.store.has('adel_app_theme'), false);

  // Cross-tab storage sync
  env.store.set('adel_app_theme', 'dark');
  env.win.dispatchEvent({ type: 'storage', key: 'adel_app_theme' });
  assert.equal(ctrl.getPreference(), 'dark');

  // Cleanup removes listeners
  ctrl.destroy();
  assert.equal(env.darkMql.listenerCount(), 0);
  assert.equal(env.win.listenerCount('storage'), 0);
  assert.ok(events.length >= 4);
});

test('AdelMotion.toast escapes HTML safely and treats danger toasts as persistent alerts', () => {
  const env = createEnv({ reducedMotion: true });
  vm.runInContext(motionSrc, env.context);

  const payload = '<img src=x onerror=alert(1)> saved';
  const infoToast = env.win.AdelMotion.toast(payload, 'info');
  assert.ok(infoToast);
  assert.equal(infoToast.el.getAttribute('role'), 'status');
  assert.equal(infoToast.el.getAttribute('aria-live'), 'polite');
  const msgSpan = infoToast.el.children.find((c) => c.className === 'toast-msg');
  assert.equal(msgSpan.textContent, payload);
  assert.ok(infoToast.el.children.some((c) => c.className === 'toast-close'));

  const timerCountBeforeDanger = env.timers.length;
  const dangerToast = env.win.AdelMotion.toast('Upload failed', 'danger');
  assert.equal(dangerToast.el.getAttribute('role'), 'alert');
  assert.equal(dangerToast.el.getAttribute('aria-live'), 'assertive');
  assert.equal(env.timers.length, timerCountBeforeDanger, 'danger toast must not auto-dismiss by default');

  // Manual dismiss adds is-leaving
  dangerToast.dismiss();
  assert.ok(dangerToast.el.classList.contains('is-leaving'));
});

test('AdelMotion.wireDialog handles cancel, backdrop click, and data-dialog-close', () => {
  const env = createEnv({ reducedMotion: true });
  vm.runInContext(motionSrc, env.context);

  const dialog = createElement('dialog', 'd1');
  dialog.open = true;
  env.win.AdelMotion.wireDialog(dialog);

  // Escape fires cancel -> prevented & animated/closed
  const cancelEvt = dialog.dispatchEvent({ type: 'cancel' });
  assert.equal(cancelEvt.defaultPrevented, true);
  assert.equal(dialog.open, false);

  // Click inside dialog bounding rect does NOT close
  dialog.open = true;
  dialog.dispatchEvent({ type: 'click', target: dialog, clientX: 150, clientY: 150 });
  assert.equal(dialog.open, true);

  // Click outside dialog bounding rect (backdrop) closes
  dialog.dispatchEvent({ type: 'click', target: dialog, clientX: 20, clientY: 20 });
  assert.equal(dialog.open, false);

  // Click on [data-dialog-close] closes
  dialog.open = true;
  const closeBtn = createElement('button');
  closeBtn.closest = (sel) => (sel === '[data-dialog-close]' ? closeBtn : null);
  dialog.appendChild(closeBtn);
  dialog.dispatchEvent({ type: 'click', target: closeBtn, clientX: 150, clientY: 150 });
  assert.equal(dialog.open, false);
});

test('AdelMotion.initShortcuts focuses search on "/" and clears/blurs on Escape', () => {
  const env = createEnv({ reducedMotion: true });
  vm.runInContext(motionSrc, env.context);
  const destroy = env.win.AdelMotion.initShortcuts();

  // "/" focuses and selects search input
  const focusEvt = env.document.dispatchEvent({ type: 'keydown', key: '/', target: env.html });
  assert.equal(focusEvt.defaultPrevented, true);
  assert.equal(env.searchInput._focused, true);
  assert.equal(env.searchInput._selected, true);

  // "/" inside an open dialog is ignored
  env.searchInput._focused = false;
  env.setOpenDialog(createElement('dialog'));
  env.document.dispatchEvent({ type: 'keydown', key: '/', target: env.html });
  assert.equal(env.searchInput._focused, false);
  env.setOpenDialog(null);

  // "/" inside an input is ignored
  env.document.dispatchEvent({ type: 'keydown', key: '/', target: createElement('input') });
  assert.equal(env.searchInput._focused, false);

  // Escape clears non-empty search input first
  env.searchInput.value = 'query';
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', target: env.searchInput });
  assert.equal(env.searchInput.value, '');

  // Escape on empty search input blurs it
  env.document.dispatchEvent({ type: 'keydown', key: 'Escape', target: env.searchInput });
  assert.equal(env.searchInput._blurred, true);

  destroy();
});
