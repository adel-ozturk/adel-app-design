/* ==========================================================================
   Adel App Design System · Fluid Motion, Dialogs, Toasts & Theme Runtime
   Exposes window.AdelMotion and window.AdelTheme
   Vanilla HTML/CSS/JS runtime (for React/Vue/Svelte, import tokens.css &
   shell.css only and avoid syncSegmented on framework-managed DOM).
   ========================================================================== */
(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var segThumbCache = new Map();
  var lastInteractedSegId = null;
  var lastInteractedAt = 0;
  var themeTransitionTimer = null;
  var dialogCloseCleanups = new WeakMap();
  var wiredDialogs = new WeakSet();

  function prefersReducedMotion() {
    return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function createSvgIcon(shapes, className) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', className || 'icon icon--sm');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.75');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < shapes.length; i++) {
      var spec = shapes[i];
      var node = document.createElementNS(SVG_NS, spec[0]);
      var attrs = spec[1];
      for (var key in attrs) {
        if (Object.prototype.hasOwnProperty.call(attrs, key)) {
          node.setAttribute(key, attrs[key]);
        }
      }
      svg.appendChild(node);
    }
    return svg;
  }

  function initPressFeedback(extraSelector) {
    var baseSelector = 'button:not(:disabled), a.btn, a.chip, label.btn, .ios-row';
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

      var prev = segThumbCache.get(segId);
      var moved =
        Boolean(prev) &&
        (prev.left !== left || prev.top !== top || prev.width !== width || prev.height !== height);
      var userTriggered =
        forceAnimate || (segId === lastInteractedSegId && now - lastInteractedAt < 700);
      var shouldAnimate = !instant && !reduce && moved && userTriggered;

      if (shouldAnimate) {
        thumb.classList.add('is-instant');
        thumb.style.width = prev.width + 'px';
        thumb.style.height = prev.height + 'px';
        thumb.style.transform = 'translate3d(' + prev.left + 'px, ' + prev.top + 'px, 0)';
        thumb.classList.add('is-ready');
        void thumb.offsetWidth;
        thumb.classList.remove('is-instant');
        thumb.style.width = width + 'px';
        thumb.style.height = height + 'px';
        thumb.style.transform = 'translate3d(' + left + 'px, ' + top + 'px, 0)';
      } else {
        thumb.classList.add('is-instant');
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

      segThumbCache.set(segId, { left: left, top: top, width: width, height: height });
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
    var active = barEl.querySelector('.tab-item.is-active, .tab-item[aria-current="page"]');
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

  function closeDialogAnimated(dialogEl, opts) {
    if (!dialogEl || !dialogEl.open) return;

    var prevCleanup = dialogCloseCleanups.get(dialogEl);
    if (prevCleanup) {
      prevCleanup();
      dialogCloseCleanups.delete(dialogEl);
    }

    var fromSwipe = Boolean(opts && opts.fromSwipe);
    var returnValue = opts && opts.returnValue !== undefined ? opts.returnValue : undefined;

    function finishClose() {
      dialogCloseCleanups.delete(dialogEl);
      dialogEl.classList.remove('is-closing');
      dialogEl.style.transition = '';
      dialogEl.style.transform = '';
      if (dialogEl.open && typeof dialogEl.close === 'function') {
        if (returnValue !== undefined) {
          dialogEl.close(returnValue);
        } else {
          dialogEl.close();
        }
      }
    }

    if (prefersReducedMotion()) {
      finishClose();
      return;
    }

    if (fromSwipe && dialogEl.style.transform) {
      // Preserve current drag offset as the before-change style so the sheet slides
      // smoothly to 100% without jumping back to 0px for a frame.
      void dialogEl.offsetHeight;
      dialogEl.style.transition = '';
      dialogEl.classList.add('is-closing');
      dialogEl.style.transform = 'translate3d(0, 100%, 0)';
    } else {
      dialogEl.style.transition = '';
      dialogEl.style.transform = '';
      dialogEl.classList.add('is-closing');
    }

    var settled = false;
    var fallbackTimer = null;

    function done() {
      if (settled) return;
      settled = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      dialogEl.removeEventListener('transitionend', onTransitionEnd);
      finishClose();
    }

    function onTransitionEnd(e) {
      if (e.target !== dialogEl) return;
      if (e.propertyName === 'transform' || e.propertyName === 'opacity') {
        done();
      }
    }

    dialogCloseCleanups.set(dialogEl, function cancelPending() {
      settled = true;
      if (fallbackTimer) clearTimeout(fallbackTimer);
      dialogEl.removeEventListener('transitionend', onTransitionEnd);
    });

    if (typeof dialogEl.getAnimations === 'function') {
      var anims = dialogEl.getAnimations();
      if (anims.length > 0) {
        Promise.allSettled(anims.map(function (a) { return a.finished; })).then(done);
        fallbackTimer = setTimeout(done, 420);
        return;
      }
    }

    dialogEl.addEventListener('transitionend', onTransitionEnd);
    fallbackTimer = setTimeout(done, 320);
  }

  function initDialogSwipeDismiss(dialogEl, onClose) {
    if (!dialogEl) return;
    var header = dialogEl.querySelector('.modal-header');
    if (!header) return;

    var closeFn =
      typeof onClose === 'function'
        ? onClose
        : function (opts) { closeDialogAnimated(dialogEl, opts); };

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
      var dy = currentDy;
      currentDy = 0;

      if (dy > 90 || (dy > 28 && velocity > 0.35)) {
        closeFn({ fromSwipe: true });
      } else {
        dialogEl.style.transition = 'transform 300ms cubic-bezier(0.32, 0.72, 0, 1)';
        dialogEl.style.transform = 'translate3d(0, 0, 0)';
        var cleared = false;
        var clearSnap = function () {
          if (cleared) return;
          cleared = true;
          dialogEl.removeEventListener('transitionend', clearSnap);
          dialogEl.style.transition = '';
          dialogEl.style.transform = '';
        };
        dialogEl.addEventListener('transitionend', clearSnap, { once: true });
        setTimeout(clearSnap, 340);
      }
    }

    header.addEventListener('touchend', endDrag, { passive: true });
    header.addEventListener('touchcancel', endDrag, { passive: true });
  }

  function wireDialog(dialogEl, opts) {
    if (!dialogEl || wiredDialogs.has(dialogEl)) return;
    wiredDialogs.add(dialogEl);

    var options = opts || {};
    var lightDismiss = options.lightDismiss !== false;
    var closeFn = function (closeOpts) {
      if (typeof options.onClose === 'function') {
        options.onClose(closeOpts);
      } else {
        closeDialogAnimated(dialogEl, closeOpts);
      }
    };

    // Intercept Escape and native closedby="any" close requests so exit animates cleanly
    dialogEl.addEventListener('cancel', function (e) {
      e.preventDefault();
      closeFn({ fromSwipe: false });
    });

    // Backdrop light-dismiss (works in Safari without closedby and animates in all browsers)
    if (lightDismiss) {
      dialogEl.addEventListener('click', function (e) {
        if (e.target !== dialogEl) return;
        var rect = dialogEl.getBoundingClientRect();
        var inside =
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width;
        if (!inside) {
          closeFn({ fromSwipe: false });
        }
      });
    }

    // Declarative close buttons inside dialog
    dialogEl.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-dialog-close]') : null;
      if (btn && dialogEl.contains(btn)) {
        closeFn({ fromSwipe: false });
      }
    });

    initDialogSwipeDismiss(dialogEl, closeFn);
  }

  function initShortcuts(opts) {
    var options = opts || {};
    var searchSelector = options.searchSelector || '.search-input, [data-search-input]';

    function onKeyDown(e) {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;

      var target = e.target;
      var inField =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === '/' && !inField) {
        if (document.querySelector('dialog[open]')) return;
        var input = document.querySelector(searchSelector);
        if (input && input.offsetParent !== null) {
          e.preventDefault();
          input.focus();
          if (typeof input.select === 'function') input.select();
        }
      } else if (e.key === 'Escape' && target && target.matches && target.matches(searchSelector)) {
        if (target.value) {
          target.value = '';
          target.dispatchEvent(new Event('input', { bubbles: true }));
        } else {
          target.blur();
        }
      }
    }

    document.addEventListener('keydown', onKeyDown);
    return function destroy() {
      document.removeEventListener('keydown', onKeyDown);
    };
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

  var TOAST_ICONS = {
    ok: [['polyline', { points: '20 6 9 17 4 12' }]],
    danger: [
      ['line', { x1: '18', y1: '6', x2: '6', y2: '18' }],
      ['line', { x1: '6', y1: '6', x2: '18', y2: '18' }]
    ],
    warn: [
      ['path', { d: 'M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z' }],
      ['line', { x1: '12', y1: '9', x2: '12', y2: '13' }],
      ['line', { x1: '12', y1: '17', x2: '12.01', y2: '17' }]
    ],
    info: [
      ['circle', { cx: '12', cy: '12', r: '9' }],
      ['line', { x1: '12', y1: '16', x2: '12', y2: '12' }],
      ['line', { x1: '12', y1: '8', x2: '12.01', y2: '8' }]
    ]
  };

  var CLOSE_ICON = [
    ['line', { x1: '18', y1: '6', x2: '6', y2: '18' }],
    ['line', { x1: '6', y1: '6', x2: '18', y2: '18' }]
  ];

  function toast(message, variant, opts) {
    var root = document.getElementById('toast-root');
    if (!root) return null;

    var v = variant && TOAST_ICONS[variant] ? variant : 'info';
    var options = opts && typeof opts === 'object' ? opts : {};
    var dismissible = options.dismissible !== false;
    // Danger toasts persist until dismissed by default (WCAG 2.2.1); others auto-dismiss after 4000ms
    var duration =
      typeof options.duration === 'number'
        ? options.duration
        : v === 'danger'
          ? 0
          : 4000;

    var el = document.createElement('div');
    el.className = 'toast toast--' + v;
    el.setAttribute('role', v === 'danger' ? 'alert' : 'status');
    el.setAttribute('aria-live', v === 'danger' ? 'assertive' : 'polite');

    var iconNode =
      options.iconNode && options.iconNode.nodeType === 1
        ? options.iconNode
        : createSvgIcon(TOAST_ICONS[v], 'icon icon--sm');
    el.appendChild(iconNode);

    var span = document.createElement('span');
    span.className = 'toast-msg';
    span.textContent = String(message || '');
    el.appendChild(span);

    var timer = null;
    var remaining = duration;
    var startedAt = 0;
    var dismissed = false;

    function dismiss() {
      if (dismissed) return;
      dismissed = true;
      if (timer) clearTimeout(timer);
      el.classList.add('is-leaving');
      setTimeout(function () {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, prefersReducedMotion() ? 150 : 240);
    }

    if (dismissible) {
      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'toast-close';
      closeBtn.setAttribute('aria-label', options.closeLabel || 'Close notification');
      closeBtn.appendChild(createSvgIcon(CLOSE_ICON, 'icon icon--xs'));
      closeBtn.addEventListener('click', dismiss);
      el.appendChild(closeBtn);
    }

    function startTimer() {
      if (duration <= 0 || dismissed || remaining <= 0) return;
      startedAt = Date.now();
      timer = setTimeout(dismiss, remaining);
    }

    function pauseTimer() {
      if (!timer) return;
      clearTimeout(timer);
      timer = null;
      remaining = Math.max(600, remaining - (Date.now() - startedAt));
    }

    if (duration > 0) {
      el.addEventListener('mouseenter', pauseTimer);
      el.addEventListener('mouseleave', startTimer);
      el.addEventListener('focusin', pauseTimer);
      el.addEventListener('focusout', startTimer);
      startTimer();
    }

    root.appendChild(el);
    return { dismiss: dismiss, el: el };
  }

  /* ---------- AdelTheme: 3-Way Theme Controller (system -> light -> dark) ---------- */
  var THEME_ORDER = ['system', 'light', 'dark'];

  function createThemeController(opts) {
    var options = opts || {};
    var storageKey = options.storageKey || 'adel_app_theme';
    var toggleSelector = options.toggleSelector || '.theme-toggle';
    var labels = Object.assign(
      { system: 'System', light: 'Light', dark: 'Dark' },
      options.labels || {}
    );
    var mql = global.matchMedia ? global.matchMedia('(prefers-color-scheme: dark)') : null;
    var currentPref = 'system';

    function readStored() {
      try {
        var raw = localStorage.getItem(storageKey);
        if (raw === 'light' || raw === 'dark' || raw === 'system') return raw;
        if (raw && raw.charAt(0) === '{') {
          var parsed = JSON.parse(raw);
          var t = parsed && parsed.settings && parsed.settings.theme;
          if (t === 'light' || t === 'dark' || t === 'system') return t;
        }
      } catch (_e) {}
      return 'system';
    }

    function writeStored(pref) {
      try {
        if (pref === 'system') {
          localStorage.removeItem(storageKey);
        } else {
          localStorage.setItem(storageKey, pref);
        }
      } catch (_e) {}
    }

    function resolve(pref) {
      if (pref === 'dark') return 'dark';
      if (pref === 'light') return 'light';
      return mql && mql.matches ? 'dark' : 'light';
    }

    function syncUI(pref, resolved) {
      var root = document.documentElement;
      root.setAttribute('data-theme', resolved);
      root.setAttribute('data-theme-pref', pref);

      var csMeta = document.querySelector('meta[name="color-scheme"]');
      if (csMeta) csMeta.setAttribute('content', pref === 'system' ? 'light dark' : pref);

      var tcMeta = document.querySelector('meta[name="theme-color"]');
      if (tcMeta) tcMeta.setAttribute('content', resolved === 'dark' ? '#000000' : '#F2F2F7');

      var resolvedLabel = resolved === 'dark' ? labels.dark : labels.light;
      var text = pref === 'system' ? labels.system : labels[pref];
      var aria =
        pref === 'system'
          ? 'Theme: ' + labels.system + ' (' + resolvedLabel + '). Click to switch.'
          : 'Theme: ' + labels[pref] + '. Click to switch.';

      document.querySelectorAll(toggleSelector).forEach(function (btn) {
        btn.setAttribute('aria-label', aria);
        btn.setAttribute('title', aria);
        var labelEl = btn.querySelector('.theme-toggle-label');
        if (labelEl) labelEl.textContent = text;
      });
    }

    function setTheme(pref, setOpts) {
      var next = THEME_ORDER.indexOf(pref) !== -1 ? pref : 'system';
      var o = setOpts || {};
      currentPref = next;
      if (o.persist !== false) writeStored(next);
      if (o.animate) applyThemeTransition(o.toggleBtn || null);
      var resolved = resolve(next);
      syncUI(next, resolved);
      if (typeof options.onChange === 'function') {
        options.onChange({ preference: next, resolved: resolved });
      }
      return { preference: next, resolved: resolved };
    }

    function cycle(toggleBtn) {
      var idx = THEME_ORDER.indexOf(currentPref);
      var next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
      return setTheme(next, { persist: true, animate: true, toggleBtn: toggleBtn });
    }

    function onClick(e) {
      var btn = e.target && e.target.closest ? e.target.closest(toggleSelector) : null;
      if (!btn) return;
      cycle(btn);
    }

    function onMediaChange() {
      if (currentPref !== 'system') return;
      var resolved = resolve('system');
      syncUI('system', resolved);
      if (typeof options.onChange === 'function') {
        options.onChange({ preference: 'system', resolved: resolved });
      }
    }

    function onStorage(e) {
      if (e.key !== storageKey && e.key !== null) return;
      var next = readStored();
      if (next !== currentPref) {
        setTheme(next, { persist: false, animate: false });
      }
    }

    currentPref = readStored();
    syncUI(currentPref, resolve(currentPref));

    document.addEventListener('click', onClick);
    if (mql && typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', onMediaChange);
    }
    global.addEventListener('storage', onStorage);

    return {
      getPreference: function () { return currentPref; },
      getResolved: function () { return resolve(currentPref); },
      setTheme: setTheme,
      cycle: cycle,
      destroy: function () {
        document.removeEventListener('click', onClick);
        if (mql && typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', onMediaChange);
        }
        global.removeEventListener('storage', onStorage);
      }
    };
  }

  global.AdelMotion = {
    prefersReducedMotion: prefersReducedMotion,
    initPressFeedback: initPressFeedback,
    syncSegmented: syncSegmented,
    initScrollEdgeHeader: initScrollEdgeHeader,
    updateTabIndicator: updateTabIndicator,
    closeDialogAnimated: closeDialogAnimated,
    initDialogSwipeDismiss: initDialogSwipeDismiss,
    wireDialog: wireDialog,
    initShortcuts: initShortcuts,
    applyThemeTransition: applyThemeTransition,
    toast: toast
  };

  global.AdelTheme = {
    init: createThemeController
  };
})(window);
