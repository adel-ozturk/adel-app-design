import { useCallback, useEffect, useId, useRef } from 'react';

function positionPopover(menuEl, triggerEl) {
  if (!menuEl || !triggerEl) return;
  const tr = triggerEl.getBoundingClientRect();
  const vw = window.innerWidth || document.documentElement.clientWidth || 1024;
  const vh = window.innerHeight || document.documentElement.clientHeight || 768;
  const gap = 6;
  const pad = 8;

  menuEl.style.left = '0px';
  menuEl.style.top = '0px';
  // offsetWidth/Height ignore the scale() entrance animation; getBoundingClientRect() does not.
  const mw = menuEl.offsetWidth || 200;
  const mh = menuEl.offsetHeight || 120;

  let left = tr.left;
  if (left + mw > vw - pad) left = tr.right - mw;
  left = Math.max(pad, Math.min(left, vw - mw - pad));

  let top = tr.bottom + gap;
  if (top + mh > vh - pad && tr.top - mh - gap >= pad) {
    top = tr.top - mh - gap;
  } else if (top + mh > vh - pad) {
    top = Math.max(pad, vh - mh - pad);
  }

  menuEl.style.left = `${Math.round(left)}px`;
  menuEl.style.top = `${Math.round(top)}px`;
}

export function PopoverMenu({
  triggerLabel,
  triggerClassName = 'btn btn--secondary',
  triggerIcon,
  triggerAriaLabel,
  items = [],
  keepOpen = false
}) {
  const menuId = useId();
  const triggerRef = useRef(null);
  const menuRef = useRef(null);

  const getEnabledItems = useCallback(() => {
    if (!menuRef.current) return [];
    return Array.from(menuRef.current.querySelectorAll('.menu-item:not(:disabled), [role="menuitem"]:not(:disabled)'));
  }, []);

  useEffect(() => {
    const menuEl = menuRef.current;
    if (!menuEl) return;

    const onScrollClose = () => {
      try {
        if (menuEl.matches(':popover-open')) menuEl.hidePopover();
      } catch {}
    };

    const onResizeReposition = () => {
      try {
        if (menuEl.matches(':popover-open')) positionPopover(menuEl, triggerRef.current);
      } catch {}
    };

    const onToggle = (e) => {
      if (e.newState === 'open') {
        positionPopover(menuEl, triggerRef.current);
        const first = getEnabledItems()[0];
        if (first) first.focus();
        window.addEventListener('scroll', onScrollClose, { passive: true, capture: true });
        window.addEventListener('resize', onResizeReposition);
      } else {
        window.removeEventListener('scroll', onScrollClose, { capture: true });
        window.removeEventListener('resize', onResizeReposition);
      }
    };

    menuEl.addEventListener('toggle', onToggle);
    return () => {
      menuEl.removeEventListener('toggle', onToggle);
      window.removeEventListener('scroll', onScrollClose, { capture: true });
      window.removeEventListener('resize', onResizeReposition);
    };
  }, [getEnabledItems]);

  const onKeyDown = (e) => {
    const enabled = getEnabledItems();
    if (e.key === 'Escape') {
      e.preventDefault();
      try { menuRef.current?.hidePopover(); } catch {}
      triggerRef.current?.focus();
      return;
    }
    if (enabled.length === 0) return;
    const idx = enabled.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      enabled[(idx + 1) % enabled.length].focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      enabled[(idx - 1 + enabled.length) % enabled.length].focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      enabled[0].focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      enabled[enabled.length - 1].focus();
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={triggerClassName}
        popoverTarget={menuId}
        aria-label={triggerAriaLabel}
      >
        {triggerIcon}
        {triggerLabel}
      </button>

      <div ref={menuRef} id={menuId} popover="auto" className="popover-menu" role="menu" onKeyDown={onKeyDown}>
        {items.map((item, i) =>
          item.divider ? (
            <hr key={item.id || `div-${i}`} className="menu-divider" />
          ) : (
            <button
              key={item.id || item.label || i}
              type="button"
              role="menuitem"
              disabled={item.disabled}
              className={`menu-item${item.danger ? ' menu-item--danger' : ''}`}
              onClick={() => {
                item.onSelect?.();
                if (!item.keepOpen && !keepOpen) {
                  try { menuRef.current?.hidePopover(); } catch {}
                }
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          )
        )}
      </div>
    </>
  );
}
