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
