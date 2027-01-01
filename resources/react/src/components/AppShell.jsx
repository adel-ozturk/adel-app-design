import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTheme } from '../hooks/useTheme.js';

const COPY = {
  de: {
    skip: 'Zum Inhalt springen',
    primaryNav: 'Hauptnavigation',
    themes: { system: 'System', light: 'Hell', dark: 'Dunkel' },
    ariaSystem: (resolved) => `Design: System (${resolved === 'dark' ? 'Dunkel' : 'Hell'}). Zum Wechseln tippen.`,
    ariaExplicit: (label) => `Design: ${label}. Zum Wechseln tippen.`,
    more: 'Mehr',
    moreTitle: 'Weitere Bereiche',
    close: 'Schließen'
  },
  en: {
    skip: 'Skip to content',
    primaryNav: 'Primary navigation',
    themes: { system: 'System', light: 'Light', dark: 'Dark' },
    ariaSystem: (resolved) => `Theme: System (${resolved}). Click to switch.`,
    ariaExplicit: (label) => `Theme: ${label}. Click to switch.`,
    more: 'More',
    moreTitle: 'More sections',
    close: 'Close'
  }
};

export function AppShell({ brand, navItems, activeId, onSelect, storageKey, lang = 'de', children }) {
  const copy = lang === 'en' ? COPY.en : COPY.de;
  const { preference, resolved, cycle } = useTheme(storageKey);
  const [scrolled, setScrolled] = useState(false);
  const moreDialogRef = useRef(null);
  const pointerDownOnBackdrop = useRef(false);
  const barRef = useRef(null);
  const tabRefs = useRef(new Map());
  const [indicator, setIndicator] = useState(null);

  const hasOverflow = navItems.length > 5;
  // slice() returns a new array on every render, so these must be memoized.
  const mobileTabs = useMemo(() => (navItems.length > 5 ? navItems.slice(0, 4) : navItems), [navItems]);
  const overflowItems = useMemo(() => (navItems.length > 5 ? navItems.slice(4) : []), [navItems]);

  const measureIndicator = useCallback(() => {
    const key = mobileTabs.some((n) => n.id === activeId) ? activeId : '__more__';
    const el = tabRefs.current.get(key);
    if (el && el.offsetWidth > 0) {
      const next = { left: el.offsetLeft, width: el.offsetWidth };
      // Keep the old object when nothing moved, so React can skip the re-render.
      setIndicator((prev) => (prev && prev.left === next.left && prev.width === next.width ? prev : next));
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
      ? copy.ariaSystem(resolved)
      : copy.ariaExplicit(copy.themes[preference]);

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-canvas">{copy.skip}</a>

      <aside className="rail glass" aria-label={copy.primaryNav}>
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
              data-nav={item.id}
              className={`rail-item${item.id === activeId ? ' is-active' : ''}`}
              aria-current={item.id === activeId ? 'page' : undefined}
              onClick={() => onSelect(item.id)}
            >
              {item.icon}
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
              <span className="theme-toggle-label">{copy.themes[preference]}</span>
            </button>
          </div>
        </header>
        <main id="main-canvas" className="main-canvas" tabIndex={-1}>{children}</main>
      </div>

      <nav ref={barRef} className="tab-bar glass" aria-label={copy.primaryNav}>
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
            {item.icon && <span className="tab-icon-wrap">{item.icon}</span>}
            <span className="tab-label">{item.label}</span>
          </button>
        ))}
        {hasOverflow && (
          <button
            ref={(el) => { if (el) tabRefs.current.set('__more__', el); }}
            type="button"
            className={`tab-item${overflowItems.some((n) => n.id === activeId) ? ' is-active' : ''}`}
            aria-haspopup="dialog"
            onClick={() => moreDialogRef.current?.showModal()}
          >
            <span className="tab-icon-wrap">
              <svg className="icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <circle cx="5" cy="12" r="1.75" /><circle cx="12" cy="12" r="1.75" /><circle cx="19" cy="12" r="1.75" />
              </svg>
            </span>
            <span className="tab-label">{copy.more}</span>
          </button>
        )}
      </nav>

      {hasOverflow && (
        <dialog
          ref={moreDialogRef}
          className="modal-dialog"
          closedby="any"
          aria-label={copy.moreTitle}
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
            <h2 className="modal-title">{copy.more}</h2>
            <button type="button" className="icon-btn" onClick={() => moreDialogRef.current?.close()} aria-label={copy.close}>×</button>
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
