import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

const CLOSE_LABELS = {
  de: 'Benachrichtigung schließen',
  en: 'Close notification'
};

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function ToastIcon({ variant }) {
  if (variant === 'ok') {
    return (
      <svg className="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  if (variant === 'danger') {
    return (
      <svg className="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    );
  }
  if (variant === 'warn') {
    return (
      <svg className="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    );
  }
  return (
    <svg className="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function ToastItem({ item, defaultCloseLabel, onDismiss }) {
  const elRef = useRef(null);
  const timerRef = useRef(null);
  const remainingRef = useRef(item.duration);
  const startedAtRef = useRef(0);
  const hoveredRef = useRef(false);
  const focusedRef = useRef(false);

  const pause = useCallback(() => {
    if (!timerRef.current) return;
    clearTimeout(timerRef.current);
    timerRef.current = null;
    remainingRef.current = Math.max(600, remainingRef.current - (Date.now() - startedAtRef.current));
  }, []);

  const start = useCallback(() => {
    if (item.duration <= 0 || item.leaving || remainingRef.current <= 0) return;
    if (timerRef.current || hoveredRef.current || focusedRef.current) return;
    startedAtRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      onDismiss(item.id);
    }, remainingRef.current);
  }, [item.duration, item.id, item.leaving, onDismiss]);

  useEffect(() => {
    const el = elRef.current;
    if (!el || item.duration <= 0) return;
    const onEnter = () => { hoveredRef.current = true; pause(); };
    const onLeave = () => { hoveredRef.current = false; start(); };
    const onFocusIn = () => { focusedRef.current = true; pause(); };
    const onFocusOut = (e) => {
      if (!el.contains(e.relatedTarget)) {
        focusedRef.current = false;
        start();
      }
    };
    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    el.addEventListener('focusin', onFocusIn);
    el.addEventListener('focusout', onFocusOut);
    start();
    return () => {
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
      el.removeEventListener('focusin', onFocusIn);
      el.removeEventListener('focusout', onFocusOut);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [item.duration, pause, start]);

  const isDanger = item.variant === 'danger';
  return (
    <div
      ref={elRef}
      className={`toast toast--${item.variant}${item.leaving ? ' is-leaving' : ''}`}
      role={isDanger ? 'alert' : 'status'}
      aria-live={isDanger ? 'assertive' : 'polite'}
    >
      <ToastIcon variant={item.variant} />
      <span className="toast-msg">{item.message}</span>
      {item.dismissible && (
        <button
          type="button"
          className="toast-close"
          aria-label={item.closeLabel || defaultCloseLabel}
          onClick={() => onDismiss(item.id)}
        >
          <svg className="icon icon--xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function ToastProvider({ children, lang = 'de' }) {
  const [toasts, setToasts] = useState([]);
  const [openDialogs, setOpenDialogs] = useState([]);
  const nextIdRef = useRef(1);
  const defaultCloseLabel = lang === 'en' ? CLOSE_LABELS.en : CLOSE_LABELS.de;

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    const delay = prefersReducedMotion() ? 150 : 240;
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, delay);
  }, []);

  const toast = useCallback((message, variant = 'info', opts = {}) => {
    const v = ['info', 'ok', 'warn', 'danger'].includes(variant) ? variant : 'info';
    const id = nextIdRef.current++;
    const duration = typeof opts.duration === 'number' ? opts.duration : v === 'danger' ? 0 : 4000;
    const item = {
      id,
      message: String(message ?? ''),
      variant: v,
      duration,
      dismissible: opts.dismissible !== false,
      closeLabel: opts.closeLabel || '',
      leaving: false
    };
    setToasts((prev) => [...prev, item]);
    return { id, dismiss: () => dismiss(id) };
  }, [dismiss]);

  const registerDialog = useCallback((dialogId) => {
    setOpenDialogs((prev) => (prev.includes(dialogId) ? prev : [...prev, dialogId]));
  }, []);

  const unregisterDialog = useCallback((dialogId) => {
    setOpenDialogs((prev) => prev.filter((id) => id !== dialogId));
  }, []);

  const topDialogId = openDialogs.length > 0 ? openDialogs[openDialogs.length - 1] : null;

  const value = useMemo(
    () => ({ toast, dismiss, toasts, topDialogId, defaultCloseLabel, registerDialog, unregisterDialog }),
    [toast, dismiss, toasts, topDialogId, defaultCloseLabel, registerDialog, unregisterDialog]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div id="toast-root" className="toast-root" aria-live="polite">
        {!topDialogId &&
          toasts.map((item) => (
            <ToastItem key={item.id} item={item} defaultCloseLabel={defaultCloseLabel} onDismiss={dismiss} />
          ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast() must be used inside <ToastProvider>.');
  return { toast: ctx.toast, dismiss: ctx.dismiss };
}

export function useOptionalToastRegistry() {
  return useContext(ToastContext);
}

export function DialogToastSlot({ dialogId }) {
  const ctx = useContext(ToastContext);
  if (!ctx || ctx.topDialogId !== dialogId || ctx.toasts.length === 0) return null;
  return (
    <div className="toast-root toast-root--in-dialog" aria-live="polite">
      {ctx.toasts.map((item) => (
        <ToastItem key={item.id} item={item} defaultCloseLabel={ctx.defaultCloseLabel} onDismiss={ctx.dismiss} />
      ))}
    </div>
  );
}
