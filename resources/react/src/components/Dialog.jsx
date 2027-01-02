import { useCallback, useEffect, useId, useRef } from 'react';
import { DialogToastSlot, useOptionalToastRegistry } from './Toast.jsx';

const CLOSE_LABELS = {
  de: 'Dialog schließen',
  en: 'Close dialog'
};

function prefersReducedMotion() {
  return Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

function isOutsideDialog(dialog, x, y) {
  const r = dialog.getBoundingClientRect();
  return y < r.top || y > r.top + r.height || x < r.left || x > r.left + r.width;
}

export function Dialog({ open, onClose, title, children, lightDismiss = true, lang = 'de', ariaLabel }) {
  const dialogId = useId();
  const titleId = useId();
  const dialogRef = useRef(null);
  const headerRef = useRef(null);
  const pointerDownOnBackdrop = useRef(false);
  const closingRef = useRef(false);
  const toastRegistry = useOptionalToastRegistry();
  const closeLabel = lang === 'en' ? CLOSE_LABELS.en : CLOSE_LABELS.de;

  const requestClose = useCallback(() => {
    if (closingRef.current) return;
    onClose?.();
  }, [onClose]);

  // Register with ToastProvider while open so toasts mount inside the topmost dialog
  useEffect(() => {
    if (!toastRegistry) return;
    if (open) {
      toastRegistry.registerDialog(dialogId);
      return () => toastRegistry.unregisterDialog(dialogId);
    }
    toastRegistry.unregisterDialog(dialogId);
  }, [open, dialogId, toastRegistry]);

  // Sync open prop with native <dialog> showModal() / animated close
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      closingRef.current = false;
      dialog.classList.remove('is-closing');
      dialog.style.transform = '';
      dialog.style.transition = '';
      if (!dialog.open) dialog.showModal();
      return;
    }

    if (!dialog.open) return;
    closingRef.current = true;

    const finish = () => {
      dialog.classList.remove('is-closing');
      dialog.style.transform = '';
      dialog.style.transition = '';
      closingRef.current = false;
      if (dialog.open) dialog.close();
    };

    if (prefersReducedMotion()) {
      finish();
      return;
    }

    dialog.classList.add('is-closing');
    const timer = setTimeout(finish, 240);
    const onEnd = (e) => {
      if (e.target === dialog) {
        clearTimeout(timer);
        dialog.removeEventListener('transitionend', onEnd);
        finish();
      }
    };
    dialog.addEventListener('transitionend', onEnd);
    return () => {
      clearTimeout(timer);
      dialog.removeEventListener('transitionend', onEnd);
    };
  }, [open]);

  // Mobile (< 640px) touch swipe-to-dismiss on .modal-header
  useEffect(() => {
    const dialog = dialogRef.current;
    const header = headerRef.current;
    if (!dialog || !header) return;

    let startY = 0;
    let currentDy = 0;
    let dragging = false;

    const onTouchStart = (e) => {
      if (window.innerWidth >= 640 || e.touches.length !== 1) return;
      startY = e.touches[0].clientY;
      currentDy = 0;
      dragging = true;
      dialog.style.transition = 'none';
    };

    const onTouchMove = (e) => {
      if (!dragging) return;
      const dy = e.touches[0].clientY - startY;
      currentDy = dy > 0 ? dy : 0;
      dialog.style.transform = currentDy > 0 ? `translate3d(0, ${currentDy}px, 0)` : '';
    };

    const onTouchEnd = () => {
      if (!dragging) return;
      dragging = false;
      if (currentDy > 80) {
        dialog.style.transition = 'transform 200ms var(--ease-out), opacity 180ms var(--ease-out)';
        dialog.style.transform = 'translate3d(0, 100%, 0)';
        requestClose();
      } else {
        dialog.style.transition = '';
        dialog.style.transform = '';
      }
    };

    header.addEventListener('touchstart', onTouchStart, { passive: true });
    header.addEventListener('touchmove', onTouchMove, { passive: true });
    header.addEventListener('touchend', onTouchEnd, { passive: true });
    header.addEventListener('touchcancel', onTouchEnd, { passive: true });
    return () => {
      header.removeEventListener('touchstart', onTouchStart);
      header.removeEventListener('touchmove', onTouchMove);
      header.removeEventListener('touchend', onTouchEnd);
      header.removeEventListener('touchcancel', onTouchEnd);
    };
  }, [requestClose]);

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      closedby={lightDismiss ? 'any' : 'closerequest'}
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? ariaLabel : undefined}
      onCancel={(e) => {
        // Ignore cancel events bubbling from child elements (e.g. <input type="file">)
        if (e.target !== dialogRef.current) return;
        e.preventDefault();
        if (lightDismiss) requestClose();
      }}
      onPointerDown={(e) => {
        pointerDownOnBackdrop.current =
          lightDismiss && e.target === dialogRef.current && isOutsideDialog(dialogRef.current, e.clientX, e.clientY);
      }}
      onClick={(e) => {
        const started = pointerDownOnBackdrop.current;
        pointerDownOnBackdrop.current = false;
        if (started && e.target === dialogRef.current && isOutsideDialog(dialogRef.current, e.clientX, e.clientY)) {
          requestClose();
        }
      }}
    >
      <div ref={headerRef} className="modal-header">
        {title && <h2 className="modal-title" id={titleId}>{title}</h2>}
        <button type="button" className="icon-btn" onClick={requestClose} aria-label={closeLabel}>
          <svg className="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <DialogToastSlot dialogId={dialogId} />
      <div className="modal-body">{children}</div>
    </dialog>
  );
}
