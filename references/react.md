# React / Vite Integration Guide

Use `resources/tokens.css` and `resources/shell.css` directly, inline `resources/theme-init.js` in `index.html`, and render shell/tab/segmented indicators with React state and refs.

> **Do NOT** call `AdelMotion.syncSegmented()` on React-managed DOM — it imperatively inserts `<span class="seg-thumb">`, which breaks React reconciliation/hydration.

---

## 1. `index.html` Setup

Paste `resources/theme-init.js` inline inside `<head>` right after `<meta name="color-scheme" content="light dark">` and `<meta name="theme-color">`, then import `tokens.css`, `shell.css`, and `app.css` at the top of `src/main.jsx`.

---

## 2. `src/hooks/useTheme.js`

JSON-preserving 3-way theme hook (`system → light → dark`) with live OS preference & cross-tab sync:

```jsx
import { useEffect, useState, useCallback } from 'react';

const ORDER = ['system', 'light', 'dark'];

function readPref(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
    if (raw && raw.charAt(0) === '{') {
      const parsed = JSON.parse(raw);
      const t = parsed?.settings?.theme;
      if (t === 'light' || t === 'dark' || t === 'system') return t;
    }
  } catch {}
  return 'system';
}

function writePref(storageKey, pref) {
  try {
    const existing = localStorage.getItem(storageKey);
    if (existing && existing.charAt(0) === '{') {
      const parsed = JSON.parse(existing);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        if (!parsed.settings || typeof parsed.settings !== 'object' || Array.isArray(parsed.settings)) {
          parsed.settings = {};
        }
        parsed.settings.theme = pref;
        localStorage.setItem(storageKey, JSON.stringify(parsed));
        return;
      }
    }
    if (pref === 'system') localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, pref);
  } catch {}
}

function resolvePref(pref) {
  if (pref === 'dark' || pref === 'light') return pref;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function useTheme(storageKey = 'adel_app_theme') {
  const [preference, setPreference] = useState(() => readPref(storageKey));
  const [resolved, setResolved] = useState(() => resolvePref(readPref(storageKey)));

  const apply = useCallback((pref) => {
    const nextResolved = resolvePref(pref);
    const root = document.documentElement;
    root.setAttribute('data-theme', nextResolved);
    root.setAttribute('data-theme-pref', pref);
    document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', pref === 'system' ? 'light dark' : pref);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', nextResolved === 'dark' ? '#000000' : '#F2F2F7');
    setResolved(nextResolved);
  }, []);

  useEffect(() => {
    apply(preference);
    writePref(storageKey, preference);
  }, [preference, storageKey, apply]);

  useEffect(() => {
    const mql = window.matchMedia?.('(prefers-color-scheme: dark)');
    const onMedia = () => { if (preference === 'system') apply('system'); };
    const onStorage = (e) => {
      if (e.key === storageKey || e.key === null) setPreference(readPref(storageKey));
    };
    mql?.addEventListener('change', onMedia);
    window.addEventListener('storage', onStorage);
    return () => {
      mql?.removeEventListener('change', onMedia);
      window.removeEventListener('storage', onStorage);
    };
  }, [preference, storageKey, apply]);

  const cycle = useCallback(() => {
    setPreference((p) => ORDER[(ORDER.indexOf(p) + 1) % ORDER.length]);
  }, []);

  return { preference, resolved, setPreference, cycle };
}
```

---

## 3. `src/components/SegmentedControl.jsx`

Ref-measured sliding `.seg-thumb` that re-measures on resize (no imperative DOM injection):

```jsx
import { useCallback, useLayoutEffect, useRef, useState } from 'react';

export function SegmentedControl({ items, value, onChange, label, role = 'group' }) {
  const containerRef = useRef(null);
  const btnRefs = useRef(new Map());
  const [thumb, setThumb] = useState(null);

  const measure = useCallback(() => {
    const active = btnRefs.current.get(value);
    if (!active || active.offsetWidth <= 0) return;
    setThumb({
      left: active.offsetLeft,
      top: active.offsetTop,
      width: active.offsetWidth,
      height: active.offsetHeight
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
    const el = containerRef.current;
    if (!el || typeof ResizeObserver !== 'function') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, items.length]);

  const onKeyDown = (e) => {
    if (role !== 'tablist') return;
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(e.key)) return;
    e.preventDefault();
    const idx = items.findIndex((i) => i.value === value);
    let next = idx;
    if (e.key === 'ArrowRight') next = (idx + 1) % items.length;
    else if (e.key === 'ArrowLeft') next = (idx - 1 + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    const nextItem = items[next];
    if (nextItem) {
      onChange(nextItem.value);
      btnRefs.current.get(nextItem.value)?.focus();
    }
  };

  return (
    <div ref={containerRef} className="segmented has-thumb" role={role} aria-label={label} onKeyDown={onKeyDown}>
      {thumb && (
        <span
          className="seg-thumb is-ready"
          aria-hidden="true"
          style={{
            width: thumb.width,
            height: thumb.height,
            transform: `translate3d(${thumb.left}px, ${thumb.top}px, 0)`
          }}
        />
      )}
      {items.map((item) => {
        const active = item.value === value;
        const a11y = role === 'tablist'
          ? { role: 'tab', 'aria-selected': active, tabIndex: active ? 0 : -1 }
          : { 'aria-pressed': active };
        return (
          <button
            key={item.value}
            ref={(el) => { if (el) btnRefs.current.set(item.value, el); }}
            type="button"
            className={`segmented-btn${active ? ' is-active' : ''}`}
            onClick={() => onChange(item.value)}
            {...a11y}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
```

---

## 4. `src/components/AppShell.jsx` (Includes Mobile Theme Icons, Resize Sync & `> 5` Sections "More" Sheet)

```jsx
import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useTheme } from '../hooks/useTheme.js';

export function AppShell({ brand, navItems, activeId, onSelect, children }) {
  const { preference, resolved, cycle } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const moreDialogRef = useRef(null);
  const pointerDownOnBackdrop = useRef(false);
  const barRef = useRef(null);
  const tabRefs = useRef(new Map());
  const [indicator, setIndicator] = useState(null);

  const hasOverflow = navItems.length > 5;
  const mobileTabs = hasOverflow ? navItems.slice(0, 4) : navItems;
  const overflowItems = hasOverflow ? navItems.slice(4) : [];

  const measureIndicator = useCallback(() => {
    const key = mobileTabs.some((n) => n.id === activeId) ? activeId : '__more__';
    const el = tabRefs.current.get(key);
    if (el && el.offsetWidth > 0) {
      setIndicator({ left: el.offsetLeft, width: el.offsetWidth });
    }
  }, [activeId, mobileTabs]);

  useLayoutEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useLayoutEffect(() => {
    measureIndicator();
    const bar = barRef.current;
    if (!bar || typeof ResizeObserver !== 'function') {
      window.addEventListener('resize', measureIndicator);
      return () => window.removeEventListener('resize', measureIndicator);
    }
    const ro = new ResizeObserver(measureIndicator);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [measureIndicator, navItems.length]);

  const isOutsideDialog = (dialog, x, y) => {
    const r = dialog.getBoundingClientRect();
    return y < r.top || y > r.top + r.height || x < r.left || x > r.left + r.width;
  };

  const themeAria =
    preference === 'system'
      ? `Theme: System (${resolved}). Click to switch.`
      : `Theme: ${preference}. Click to switch.`;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-canvas">Skip to content</a>

      <aside className="rail glass" aria-label="Primary navigation">
        <div className="rail-brand">
          <div className="rail-brand-text">
            <span className="rail-brand-title">{brand}</span>
          </div>
        </div>
        <nav className="rail-nav">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`rail-item${item.id === activeId ? ' is-active' : ''}`}
              aria-current={item.id === activeId ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
            >
              <span className="rail-item-label">{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <div className="workspace">
        <header className={`topbar${scrolled ? ' is-scrolled' : ''}`}>
          <div className="topbar-left">
            <h1 className="topbar-title">{navItems.find((n) => n.id === activeId)?.label || brand}</h1>
          </div>
          <div className="topbar-utils">
            <button type="button" className="theme-toggle" onClick={cycle} aria-label={themeAria} title={themeAria}>
              <svg className="icon icon--sm icon-system" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="2" y="3" width="20" height="14" rx="2" /><line x1="8" y1="21" x2="16" y2="21" /><line x1="12" y1="17" x2="12" y2="21" />
              </svg>
              <svg className="icon icon--sm icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
              </svg>
              <svg className="icon icon--sm icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
              <span className="theme-toggle-label">{preference}</span>
            </button>
          </div>
        </header>
        <main id="main-canvas" className="main-canvas" tabIndex={-1}>{children}</main>
      </div>

      <nav ref={barRef} className="tab-bar glass" aria-label="Primary navigation">
        {indicator && (
          <span
            className="tab-bar-indicator is-ready"
            aria-hidden="true"
            style={{ width: indicator.width, transform: `translate3d(${indicator.left}px, 0, 0)` }}
          />
        )}
        {mobileTabs.map((item) => (
          <button
            key={item.id}
            ref={(el) => { if (el) tabRefs.current.set(item.id, el); }}
            type="button"
            className={`tab-item${item.id === activeId ? ' is-active' : ''}`}
            aria-current={item.id === activeId ? 'page' : undefined}
            onClick={() => onSelect(item.id)}
          >
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
        {hasOverflow && (
          <button
            ref={(el) => { if (el) tabRefs.current.set('__more__', el); }}
            type="button"
            className={`tab-item${overflowItems.some((n) => n.id === activeId) ? ' is-active' : ''}`}
            onClick={() => moreDialogRef.current?.showModal()}
          >
            <span className="tab-label">More</span>
          </button>
        )}
      </nav>

      {hasOverflow && (
        <dialog
          ref={moreDialogRef}
          className="modal-dialog"
          closedby="any"
          aria-label="More sections"
          onPointerDown={(e) => {
            pointerDownOnBackdrop.current = e.target === moreDialogRef.current && isOutsideDialog(moreDialogRef.current, e.clientX, e.clientY);
          }}
          onClick={(e) => {
            const started = pointerDownOnBackdrop.current;
            pointerDownOnBackdrop.current = false;
            if (started && e.target === moreDialogRef.current && isOutsideDialog(moreDialogRef.current, e.clientX, e.clientY)) {
              moreDialogRef.current?.close();
            }
          }}
        >
          <div className="modal-header">
            <h2 className="modal-title">More</h2>
            <button type="button" className="icon-btn" onClick={() => moreDialogRef.current?.close()} aria-label="Close">×</button>
          </div>
          <div className="modal-body">
            <div className="ios-list">
              {overflowItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="ios-row"
                  onClick={() => {
                    moreDialogRef.current?.close();
                    onSelect(item.id);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
```
