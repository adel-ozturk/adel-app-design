/* ==========================================================================
   Adel App Design System · Fluid Motion & Micro-Interaction Utilities
   Exposes window.AdelMotion
   ========================================================================== */
(function (global) {
  'use strict';

  var segThumbCache = new Map();
  var lastInteractedSegId = null;
  var lastInteractedAt = 0;
  var themeTransitionTimer = null;
  var dialogClosingTimers = new WeakMap();

  function prefersReducedMotion() {
    return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function pulsePopClass(el, ms) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('is-popping');
    void el.offsetWidth;
    el.classList.add('is-popping');
    setTimeout(function () {
      el.classList.remove('is-popping');
    }, ms || 260);
  }

  function initPressFeedback(extraSelector) {
    var baseSelector =
      'button:not(:disabled), a.btn, a.chip, a.resource-link, label.btn, .chk';
    var pressSelector = extraSelector ? baseSelector + ', ' + extraSelector : baseSelector;
    var activePress = null;

    function releasePress(immediate) {
      if (!activePress) return;
      var cur = activePress;
      activePress = null;
      var elapsed = performance.now() - cur.startedAt;
      var delay = immediate ? 0 : Math.max(0, 90 - elapsed);
      if (delay <= 0) {
        cur.el.classList.remove('is-pressed');
      } else {
        setTimeout(function () {
          cur.el.classList.remove('is-pressed');
        }, delay);
      }
    }

    document.addEventListener(
      'pointerdown',
      function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        var target = e.target && e.target.closest ? e.target.closest(pressSelector) : null;
        if (!target || target.disabled) return;

        var segContainer = target.closest('[data-seg-id]');
        if (segContainer) {
          lastInteractedSegId = segContainer.getAttribute('data-seg-id');
          lastInteractedAt = Date.now();
        }

        if (activePress && activePress.el !== target) {
          releasePress(true);
        }
        target.classList.add('is-pressed');
        activePress = {
          el: target,
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          startedAt: performance.now()
        };
      },
      { passive: true }
    );

    document.addEventListener(
      'pointermove',
      function (e) {
        if (!activePress || e.pointerId !== activePress.pointerId) return;
        var dx = e.clientX - activePress.startX;
        var dy = e.clientY - activePress.startY;
        if (dx * dx + dy * dy > 100) {
          releasePress(true);
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerup', function () { releasePress(false); }, { passive: true });
    document.addEventListener('pointercancel', function () { releasePress(true); }, { passive: true });
  }

  function syncSegmented(root, opts) {
    var scope = root || document;
    var instant = Boolean(opts && opts.instant);
    var forceAnimate = Boolean(opts && opts.forceAnimate);
    var containers = [];

    if (scope && scope.nodeType === 1 && scope.hasAttribute('data-seg-id')) {
      containers.push(scope);
    }
    if (scope && typeof scope.querySelectorAll === 'function') {
      scope.querySelectorAll('[data-seg-id]').forEach(function (node) {
        containers.push(node);
      });
    }

    var now = Date.now();
    var reduce = prefersReducedMotion();

    containers.forEach(function (container) {
      if (container.offsetParent === null) return;
      var segId = container.getAttribute('data-seg-id');
      if (!segId) return;

      var active =
        container.querySelector(':scope > .is-active') ||
        container.querySelector(':scope > [aria-selected="true"]') ||
        container.querySelector(':scope > [aria-pressed="true"]');
      if (!active) return;

      var thumb = container.querySelector(':scope > .seg-thumb');
      if (!thumb) {
        thumb = document.createElement('span');
        thumb.className = 'seg-thumb';
        thumb.setAttribute('aria-hidden', 'true');
        container.insertBefore(thumb, container.firstChild);
      }
      container.classList.add('has-thumb');

      var left = active.offsetLeft;
      var top = active.offsetTop;
      var width = active.offsetWidth;
      var height = active.offsetHeight;
      if (width <= 0 || height <= 0) return;

      var variant = active.getAttribute('data-seg-variant') || 'default';
      var prev = segThumbCache.get(segId);
      var moved =
        Boolean(prev) &&
        (prev.left !== left || prev.top !== top || prev.width !== width || prev.height !== height);
      var userTriggered =
        forceAnimate || (segId === lastInteractedSegId && now - lastInteractedAt < 700);
      var shouldAnimate = !instant && !reduce && moved && userTriggered;

      if (shouldAnimate) {
        thumb.classList.add('is-instant');
        thumb.setAttribute('data-variant', prev.variant || variant);
        thumb.style.width = prev.width + 'px';
        thumb.style.height = prev.height + 'px';
        thumb.style.transform = 'translate3d(' + prev.left + 'px, ' + prev.top + 'px, 0)';
        thumb.classList.add('is-ready');
        void thumb.offsetWidth;
        thumb.classList.remove('is-instant');
        thumb.setAttribute('data-variant', variant);
        thumb.style.width = width + 'px';
        thumb.style.height = height + 'px';
        thumb.style.transform = 'translate3d(' + left + 'px, ' + top + 'px, 0)';
      } else {
        thumb.classList.add('is-instant');
        thumb.setAttribute('data-variant', variant);
        thumb.style.width = width + 'px';
        thumb.style.height = height + 'px';
        thumb.style.transform = 'translate3d(' + left + 'px, ' + top + 'px, 0)';
        thumb.classList.add('is-ready');
        void thumb.offsetWidth;
        if (typeof global.requestAnimationFrame === 'function') {
          global.requestAnimationFrame(function () {
            thumb.classList.remove('is-instant');
          });
        } else {
          thumb.classList.remove('is-instant');
        }
      }

      segThumbCache.set(segId, { left: left, top: top, width: width, height: height, variant: variant });
    });
  }

  function initScrollEdgeHeader(topbarSelector) {
    var selector = topbarSelector || '.topbar';
    var scrolledState = null;

    function sync() {
      var topbar = document.querySelector(selector);
      if (!topbar) return;
      var scrolled = (global.scrollY || 0) > 8;
      if (scrolled !== scrolledState) {
        scrolledState = scrolled;
        topbar.classList.toggle('is-scrolled', scrolled);
      }
    }

    sync();
    global.addEventListener('scroll', sync, { passive: true });
    return sync;
  }

  function updateTabIndicator(barEl, indicatorEl, animate) {
    if (!barEl || !indicatorEl || barEl.offsetParent === null) return;
    var active = barEl.querySelector('.tab-item.is-active');
    if (!active) return;

    var left = active.offsetLeft;
    var width = active.offsetWidth;
    if (width <= 0) return;

    if (!animate || prefersReducedMotion()) {
      indicatorEl.classList.add('is-instant');
      indicatorEl.style.width = width + 'px';
      indicatorEl.style.transform = 'translate3d(' + left + 'px, 0, 0)';
      indicatorEl.classList.add('is-ready');
      void indicatorEl.offsetWidth;
      if (typeof global.requestAnimationFrame === 'function') {
        global.requestAnimationFrame(function () {
          indicatorEl.classList.remove('is-instant');
        });
      } else {
        indicatorEl.classList.remove('is-instant');
      }
      return;
    }

    indicatorEl.classList.remove('is-instant');
    indicatorEl.style.width = width + 'px';
    indicatorEl.style.transform = 'translate3d(' + left + 'px, 0, 0)';
    indicatorEl.classList.add('is-ready');
  }

  function closeDialogAnimated(dialogEl) {
    if (!dialogEl || !dialogEl.open) return;
    var prevTimer = dialogClosingTimers.get(dialogEl);
    if (prevTimer) {
      clearTimeout(prevTimer);
      dialogClosingTimers.delete(dialogEl);
    }
    dialogEl.style.transition = '';
    dialogEl.style.transform = '';
    if (prefersReducedMotion()) {
      if (typeof dialogEl.close === 'function') dialogEl.close();
      return;
    }
    dialogEl.classList.add('is-closing');
    var timer = setTimeout(function () {
      dialogClosingTimers.delete(dialogEl);
      dialogEl.classList.remove('is-closing');
      if (dialogEl.open && typeof dialogEl.close === 'function') {
        dialogEl.close();
      }
    }, 190);
    dialogClosingTimers.set(dialogEl, timer);
  }

  function initDialogSwipeDismiss(dialogEl, onClose) {
    if (!dialogEl) return;
    var header = dialogEl.querySelector('.modal-header');
    if (!header) return;

    var closeFn = typeof onClose === 'function' ? onClose : function () { closeDialogAnimated(dialogEl); };
    var dragging = false;
    var startY = 0;
    var lastY = 0;
    var lastT = 0;
    var velocity = 0;
    var currentDy = 0;

    header.addEventListener(
      'touchstart',
      function (e) {
        if (global.innerWidth >= 640 || prefersReducedMotion() || !dialogEl.open || e.touches.length !== 1) return;
        if (e.target && e.target.closest('button')) return;
        dragging = true;
        startY = e.touches[0].clientY;
        lastY = startY;
        lastT = performance.now();
        velocity = 0;
        currentDy = 0;
        dialogEl.style.transition = 'none';
      },
      { passive: true }
    );

    header.addEventListener(
      'touchmove',
      function (e) {
        if (!dragging || e.touches.length !== 1) return;
        var y = e.touches[0].clientY;
        var now = performance.now();
        var dt = Math.max(now - lastT, 8);
        velocity = (y - lastY) / dt;
        lastY = y;
        lastT = now;

        var rawDy = y - startY;
        currentDy = rawDy >= 0 ? rawDy : -Math.min(18, Math.abs(rawDy) * 0.22);
        if (e.cancelable) e.preventDefault();
        dialogEl.style.transform = 'translate3d(0, ' + currentDy.toFixed(1) + 'px, 0)';
      },
      { passive: false }
    );

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      if (currentDy > 90 || (currentDy > 28 && velocity > 0.35)) {
        closeFn();
      } else {
        dialogEl.style.transition = 'transform 300ms cubic-bezier(0.32, 0.72, 0, 1)';
        dialogEl.style.transform = 'translate3d(0, 0, 0)';
        setTimeout(function () {
          dialogEl.style.transition = '';
          dialogEl.style.transform = '';
        }, 320);
      }
      currentDy = 0;
    }

    header.addEventListener('touchend', endDrag, { passive: true });
    header.addEventListener('touchcancel', endDrag, { passive: true });
  }

  function hasScrollableAncestor(target, dy) {
    var node = target && target.nodeType === 1 ? target : null;
    while (node && node !== document.body && node !== document.documentElement) {
      var style = global.getComputedStyle(node);
      var oy = style.overflowY;
      if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 2) {
        if (dy > 0 && node.scrollTop > 0) return true;
        if (dy < 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 2) return true;
      }
      node = node.parentElement;
    }
    return false;
  }

  function initMobileRubberBand(canvasEl) {
    if (!canvasEl) return;
    var startX = 0;
    var startY = 0;
    var anchorY = 0;
    var pulling = false;
    var lockedOut = false;
    var currentOffset = 0;
    var settleTimer = null;

    function clearTransform() {
      if (settleTimer) {
        clearTimeout(settleTimer);
        settleTimer = null;
      }
      canvasEl.style.transition = '';
      canvasEl.style.transform = '';
      canvasEl.style.willChange = '';
      currentOffset = 0;
    }

    document.addEventListener(
      'touchstart',
      function (e) {
        if (prefersReducedMotion() || e.touches.length !== 1) return;
        if (document.querySelector('dialog[open]')) return;
        if (e.target && e.target.closest('input, textarea, select, [contenteditable]')) return;
        if (settleTimer) clearTransform();
        var t = e.touches[0];
        startX = t.clientX;
        startY = t.clientY;
        anchorY = t.clientY;
        pulling = false;
        lockedOut = false;
        currentOffset = 0;
      },
      { passive: true }
    );

    document.addEventListener(
      'touchmove',
      function (e) {
        if (lockedOut || prefersReducedMotion() || e.touches.length !== 1) return;
        if (document.querySelector('dialog[open]')) return;
        var t = e.touches[0];
        var dx = t.clientX - startX;
        var dy = t.clientY - startY;

        if (!pulling) {
          if (Math.abs(dx) > Math.abs(dy) * 1.15 && Math.abs(dx) > 6) {
            lockedOut = true;
            return;
          }
          var scrollY = global.scrollY || 0;
          var maxScroll = Math.max(0, document.documentElement.scrollHeight - global.innerHeight);
          var atTop = scrollY <= 1;
          var atBottom = scrollY >= maxScroll - 2;
          if ((atTop && dy > 6) || (atBottom && dy < -6)) {
            if (hasScrollableAncestor(e.target, dy)) {
              lockedOut = true;
              return;
            }
            pulling = true;
            anchorY = t.clientY;
          } else {
            return;
          }
        }

        var pullDy = t.clientY - anchorY;
        var sy = global.scrollY || 0;
        var maxS = Math.max(0, document.documentElement.scrollHeight - global.innerHeight);
        if ((pullDy > 0 && sy > 1) || (pullDy < 0 && sy < maxS - 2) || Math.abs(pullDy) < 0.5) {
          pulling = false;
          clearTransform();
          return;
        }

        if (e.cancelable) e.preventDefault();
        var maxPull = pullDy < 0 ? 88 : 72;
        var damped = Math.sign(pullDy) * (1 - 1 / (1 + (Math.abs(pullDy) * 0.62) / 145)) * maxPull;
        canvasEl.style.willChange = 'transform';
        canvasEl.style.transition = 'none';
        canvasEl.style.transform = 'translate3d(0, ' + damped.toFixed(1) + 'px, 0)';
        currentOffset = damped;
      },
      { passive: false }
    );

    function finishPull() {
      if (!pulling && Math.abs(currentOffset) < 0.5) return;
      pulling = false;
      if (Math.abs(currentOffset) < 0.5) {
        clearTransform();
        return;
      }
      canvasEl.style.transition = 'transform 420ms cubic-bezier(0.22, 1.08, 0.36, 1)';
      canvasEl.style.transform = 'translate3d(0, 0, 0)';
      var onEnd = function () {
        canvasEl.removeEventListener('transitionend', onEnd);
        clearTransform();
      };
      canvasEl.addEventListener('transitionend', onEnd, { once: true });
      settleTimer = setTimeout(function () {
        canvasEl.removeEventListener('transitionend', onEnd);
        clearTransform();
      }, 460);
    }

    document.addEventListener('touchend', finishPull, { passive: true });
    document.addEventListener('touchcancel', finishPull, { passive: true });
  }

  function applyThemeTransition(toggleBtn) {
    if (prefersReducedMotion()) return;
    document.documentElement.classList.add('theme-transitioning');
    if (toggleBtn) {
      toggleBtn.classList.remove('is-cycling');
      void toggleBtn.offsetWidth;
      toggleBtn.classList.add('is-cycling');
    }
    if (themeTransitionTimer) clearTimeout(themeTransitionTimer);
    themeTransitionTimer = setTimeout(function () {
      document.documentElement.classList.remove('theme-transitioning');
      if (toggleBtn) toggleBtn.classList.remove('is-cycling');
      themeTransitionTimer = null;
    }, 220);
  }

  function defaultToastIcon(variant) {
    var paths = {
      ok: '<polyline points="20 6 9 17 4 12"/>',
      danger: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
      warn: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
      info: '<circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>'
    };
    return (
      '<svg class="icon icon--sm" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      (paths[variant] || paths.info) +
      '</svg>'
    );
  }

  function toast(message, variant, iconSvg) {
    var root = document.getElementById('toast-root');
    if (!root) return;
    var v = variant || 'info';
    var el = document.createElement('div');
    el.className = 'toast toast--' + v;
    el.setAttribute('role', 'status');
    var span = document.createElement('span');
    span.textContent = String(message || '');
    el.innerHTML = iconSvg || defaultToastIcon(v);
    el.appendChild(span);
    root.appendChild(el);
    setTimeout(function () {
      el.classList.add('is-leaving');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 240);
    }, 3400);
  }

  global.AdelMotion = {
    prefersReducedMotion: prefersReducedMotion,
    pulsePopClass: pulsePopClass,
    initPressFeedback: initPressFeedback,
    syncSegmented: syncSegmented,
    initScrollEdgeHeader: initScrollEdgeHeader,
    updateTabIndicator: updateTabIndicator,
    closeDialogAnimated: closeDialogAnimated,
    initDialogSwipeDismiss: initDialogSwipeDismiss,
    initMobileRubberBand: initMobileRubberBand,
    applyThemeTransition: applyThemeTransition,
    toast: toast
  };
})(window);
