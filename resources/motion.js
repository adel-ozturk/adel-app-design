/* ==========================================================================
   Adel App Design System · Fluid Motion, Nav, Dialogs, Popovers & Theme Runtime
   Exposes window.AdelMotion and window.AdelTheme
   Vanilla HTML/CSS/JS runtime (for React/Vue/Svelte, import tokens.css &
   shell.css only and use references/react.md instead of syncSegmented).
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
  var wiredPopovers = new WeakSet();
  var dialogClosingGuard = new WeakMap();
  var popoverTriggers = new WeakMap();
  var popoverTriggerDelegated = false;

  function prefersReducedMotion() {
    return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function isVisible(el) {
    if (!el) return false;
    // Use getClientRects() because position:fixed elements (like .tab-bar) always report offsetParent === null.
    if (typeof el.getClientRects === 'function') {
      return el.getClientRects().length > 0;
    }
    return el.offsetParent !== null;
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
      if (!isVisible(container)) return;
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

  function initSegmented(root, onChange) {
    var scope = root || document;

    function activate(container, btn, forceAnimate) {
      if (!container || !btn) return;
      var role = container.getAttribute('role');
      var buttons = container.querySelectorAll(':scope > button, :scope > .segmented-btn, :scope > .rail-mode-btn');
      buttons.forEach(function (other) {
        var active = other === btn;
        other.classList.toggle('is-active', active);
        if (role === 'tablist') {
          other.setAttribute('aria-selected', String(active));
          other.setAttribute('tabindex', active ? '0' : '-1');
        } else {
          other.setAttribute('aria-pressed', String(active));
        }
      });
      syncSegmented(container, { forceAnimate: Boolean(forceAnimate) });
      if (typeof onChange === 'function') {
        var value = btn.getAttribute('data-value') || btn.getAttribute('data-filter') || btn.getAttribute('data-minutes') || btn.textContent.trim();
        onChange({
          segId: container.getAttribute('data-seg-id'),
          value: value,
          button: btn,
          container: container
        });
      }
    }

    function onClick(e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-seg-id] > button, [data-seg-id] > .segmented-btn, [data-seg-id] > .rail-mode-btn') : null;
      if (!btn || btn.disabled) return;
      var container = btn.parentElement || btn.closest('[data-seg-id]');
      if (!container) return;
      if (scope !== document && scope.contains && !scope.contains(container)) return;
      lastInteractedSegId = container.getAttribute('data-seg-id');
      lastInteractedAt = Date.now();
      activate(container, btn, true);
    }

    function onKeyDown(e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && e.key !== 'Home' && e.key !== 'End') return;
      var btn = e.target && e.target.closest ? e.target.closest('[data-seg-id][role="tablist"] > [role="tab"]') : null;
      if (!btn) return;
      var container = btn.parentElement || btn.closest('[data-seg-id]');
      if (!container) return;
      if (scope !== document && scope.contains && !scope.contains(container)) return;
      var tabs = Array.prototype.slice.call(container.querySelectorAll(':scope > [role="tab"]:not(:disabled)'));
      if (tabs.length < 2) return;
      var idx = tabs.indexOf(btn);
      if (idx === -1) return;
      var nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      e.preventDefault();
      var nextBtn = tabs[nextIdx];
      lastInteractedSegId = container.getAttribute('data-seg-id');
      lastInteractedAt = Date.now();
      if (typeof nextBtn.focus === 'function') nextBtn.focus();
      activate(container, nextBtn, true);
    }

    scope.addEventListener('click', onClick);
    scope.addEventListener('keydown', onKeyDown);
    syncSegmented(scope, { instant: true });

    return function destroy() {
      scope.removeEventListener('click', onClick);
      scope.removeEventListener('keydown', onKeyDown);
    };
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
    if (!barEl || !indicatorEl || !isVisible(barEl)) return;
    var active = barEl.querySelector('.tab-item.is-active, .tab-item[aria-current="page"]');
    if (!active) {
      indicatorEl.classList.remove('is-ready');
      return;
    }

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

  function initNav(opts) {
    var options = opts || {};
    var topbarTitle = document.querySelector(options.topbarTitleSelector || '#topbar-title');
    var tabBar = document.querySelector(options.tabBarSelector || '#mobile-tab-bar');
    var tabIndicator = document.querySelector(options.indicatorSelector || '#tab-bar-indicator');
    var syncUrl = options.syncUrl !== false;
    var titles = options.titles || {};
    var activeView = options.defaultView || '';

    var scrollPositions = {};

    function getViews() {
      return Array.prototype.slice
        .call(document.querySelectorAll('.view[data-view]'))
        .map(function (p) { return p.getAttribute('data-view'); });
    }
    function isView(id) {
      return Boolean(id) && getViews().indexOf(id) !== -1;
    }
    function readHash() {
      try {
        return decodeURIComponent((global.location.hash || '').replace(/^#/, ''));
      } catch (_e) {
        return '';
      }
    }
    if (!activeView) activeView = getViews()[0] || '';

    function readViewFromUrl() {
      try {
        var loc = global.location;
        if (!loc) return null;
        if (loc.protocol === 'file:') {
          var h = readHash();
          return isView(h) ? h : null;
        }
        if (typeof global.URLSearchParams === 'function') {
          var params = new global.URLSearchParams(loc.search || '');
          var v = params.get('view');
          if (isView(v)) return v;
        }
      } catch (_e) {}
      return null;
    }

    function writeViewToUrl(viewId, replace) {
      if (!syncUrl || !global.location) return;
      try {
        if (global.location.protocol === 'file:') {
          var nextHash = '#' + encodeURIComponent(viewId);
          if (global.location.hash !== nextHash) {
            if (replace && global.history && typeof global.history.replaceState === 'function') {
              global.history.replaceState(null, '', nextHash);
            } else {
              global.location.hash = nextHash;
            }
          }
          return;
        }
        if (global.history && typeof global.history.pushState === 'function' && typeof global.URL === 'function') {
          var url = new global.URL(global.location.href);
          url.searchParams.set('view', viewId);
          var method = replace ? 'replaceState' : 'pushState';
          global.history[method]({ adelView: viewId }, '', url.toString());
        }
      } catch (_e) {}
    }

    function navigate(viewId, navOpts) {
      var o = navOpts || {};
      if (!viewId) return;
      var didChange = viewId !== activeView;
      if (didChange) scrollPositions[activeView] = global.scrollY || 0;
      activeView = viewId;

      if (topbarTitle) {
        var title = titles[viewId];
        if (!title) {
          var matchingNav = document.querySelector('[data-nav="' + viewId + '"]');
          // Read the label only, so a badge count never ends up in the page title.
          var labelEl = matchingNav && matchingNav.querySelector
            ? matchingNav.querySelector('.rail-item-label, .tab-label, [data-nav-label]')
            : null;
          title = matchingNav
            ? (matchingNav.getAttribute('data-nav-title') || (labelEl || matchingNav).textContent.trim())
            : viewId;
        }
        topbarTitle.textContent = title;
      }

      document.querySelectorAll('[data-nav]').forEach(function (btn) {
        var match = btn.getAttribute('data-nav') === viewId;
        btn.classList.toggle('is-active', match);
        if (match) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });

      document.querySelectorAll('.view[data-view]').forEach(function (panel) {
        var match = panel.getAttribute('data-view') === viewId;
        panel.hidden = !match;
        panel.classList.toggle('is-active', match);
      });

      // Views that are not in the tab bar belong to the "More" tab.
      var moreTab = tabBar && tabBar.querySelector ? tabBar.querySelector('[data-nav-more]') : null;
      if (moreTab) {
        var inBar = Boolean(tabBar.querySelector('[data-nav="' + viewId + '"]'));
        moreTab.classList.toggle('is-active', !inBar);
      }

      updateTabIndicator(tabBar, tabIndicator, Boolean(o.animate !== false && didChange));
      syncSegmented(document, { instant: true });

      if (o.updateUrl !== false && didChange) {
        writeViewToUrl(viewId, Boolean(o.replace));
      }

      if (typeof global.scrollTo === 'function') {
        if (didChange) {
          // New view starts at the top; Back/Forward returns to where the user was.
          global.scrollTo({ top: o.restoreScroll ? scrollPositions[viewId] || 0 : 0, behavior: 'instant' });
        } else if (o.scrollOnRetap !== false) {
          global.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      }

      if (typeof options.onNavigate === 'function') {
        options.onNavigate(viewId, { didChange: didChange });
      }
    }

    function onClick(e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-nav]') : null;
      if (!btn || btn.disabled) return;
      var target = btn.getAttribute('data-nav');
      if (!target) return;
      navigate(target, { animate: true, updateUrl: true });
      var sheet = btn.closest('dialog[open]');
      if (sheet) closeDialogAnimated(sheet);
    }

    function onPopState() {
      // An in-page anchor such as the skip link (#main-canvas) is not a view change.
      if (global.location && global.location.protocol === 'file:') {
        var hash = readHash();
        if (hash && !isView(hash)) return;
      }
      var fromUrl = readViewFromUrl() || options.defaultView || getViews()[0];
      if (!fromUrl || fromUrl === activeView) return;
      navigate(fromUrl, { animate: true, updateUrl: false, restoreScroll: true });
    }

    function onResize() {
      syncSegmented(document, { instant: true });
      updateTabIndicator(tabBar, tabIndicator, false);
    }

    var initialView = readViewFromUrl() || activeView;
    if (initialView) {
      navigate(initialView, { animate: false, updateUrl: false, scrollOnRetap: false });
    }

    document.addEventListener('click', onClick);
    global.addEventListener('popstate', onPopState);
    global.addEventListener('hashchange', onPopState);
    global.addEventListener('resize', onResize);

    return {
      navigate: navigate,
      getView: function () { return activeView; },
      destroy: function () {
        document.removeEventListener('click', onClick);
        global.removeEventListener('popstate', onPopState);
        global.removeEventListener('hashchange', onPopState);
        global.removeEventListener('resize', onResize);
      }
    };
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
      dialogClosingGuard.delete(dialogEl);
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

  function isOutsideDialogRect(dialogEl, clientX, clientY) {
    var rect = dialogEl.getBoundingClientRect();
    return (
      clientY < rect.top ||
      clientY > rect.top + rect.height ||
      clientX < rect.left ||
      clientX > rect.left + rect.width
    );
  }

  function wireDialog(dialogEl, opts) {
    if (!dialogEl || wiredDialogs.has(dialogEl)) return;
    wiredDialogs.add(dialogEl);

    var options = opts || {};
    var lightDismiss = options.lightDismiss !== false;
    var pointerDownOnBackdrop = false;

    function requestClose(closeOpts) {
      if (!dialogEl.open || dialogClosingGuard.get(dialogEl)) return;
      dialogClosingGuard.set(dialogEl, true);
      if (typeof options.onClose === 'function') {
        options.onClose(closeOpts);
        // Reset guard if caller handles closing asynchronously and dialog stays open.
        if (dialogEl.open && !dialogEl.classList.contains('is-closing')) {
          setTimeout(function () {
            if (!dialogEl.classList.contains('is-closing')) {
              dialogClosingGuard.delete(dialogEl);
            }
          }, 0);
        }
      } else {
        closeDialogAnimated(dialogEl, closeOpts);
      }
    }

    // Migrate any remaining toasts back to #toast-root when dialog closes
    dialogEl.addEventListener('close', function () {
      dialogClosingGuard.delete(dialogEl);
      pointerDownOnBackdrop = false;
      var inDialogRoot = dialogEl.querySelector('.toast-root--in-dialog');
      var mainRoot = document.getElementById('toast-root');
      if (inDialogRoot) {
        if (mainRoot) {
          Array.prototype.slice.call(inDialogRoot.children).forEach(function (child) {
            if (!child.classList.contains('is-leaving')) {
              mainRoot.appendChild(child);
            }
          });
        }
        if (inDialogRoot.parentNode) inDialogRoot.parentNode.removeChild(inDialogRoot);
      }
    });

    // Ignore cancel events bubbling from child controls (e.g. <input type="file"> cancel)
    dialogEl.addEventListener('cancel', function (e) {
      if (e.target && e.target !== dialogEl) return;
      e.preventDefault();
      requestClose({ fromSwipe: false });
    });

    if (lightDismiss) {
      dialogEl.addEventListener('pointerdown', function (e) {
        pointerDownOnBackdrop =
          e.target === dialogEl && isOutsideDialogRect(dialogEl, e.clientX, e.clientY);
      });
      dialogEl.addEventListener('pointercancel', function () {
        pointerDownOnBackdrop = false;
      });
      dialogEl.addEventListener('click', function (e) {
        var startedOnBackdrop = pointerDownOnBackdrop;
        pointerDownOnBackdrop = false;
        if (e.target !== dialogEl) return;
        // Close only if BOTH press-down and release happened on the backdrop (prevents drag-select closes).
        // When native closedby="any" didn't fire pointerdown in older mocks, fall back if pointerDown wasn't tracked.
        if (!startedOnBackdrop) return;
        if (isOutsideDialogRect(dialogEl, e.clientX, e.clientY)) {
          requestClose({ fromSwipe: false });
        }
      });
    }

    // Declarative close buttons inside dialog
    dialogEl.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-dialog-close]') : null;
      if (btn && dialogEl.contains(btn)) {
        requestClose({ fromSwipe: false });
      }
    });

    initDialogSwipeDismiss(dialogEl, requestClose);
  }

  function positionPopover(menuEl, triggerEl) {
    if (!menuEl || !triggerEl || typeof triggerEl.getBoundingClientRect !== 'function') return;
    var tr = triggerEl.getBoundingClientRect();
    var vw = global.innerWidth || document.documentElement.clientWidth || 1024;
    var vh = global.innerHeight || document.documentElement.clientHeight || 768;
    var gap = 6;
    var pad = 8;

    menuEl.style.left = '0px';
    menuEl.style.top = '0px';
    // offsetWidth/Height ignore the scale() entrance animation; getBoundingClientRect() does not.
    var mw = menuEl.offsetWidth || 200;
    var mh = menuEl.offsetHeight || 120;

    var left = tr.left;
    if (left + mw > vw - pad) left = tr.right - mw;
    left = Math.max(pad, Math.min(left, vw - mw - pad));

    var top = tr.bottom + gap;
    if (top + mh > vh - pad && tr.top - mh - gap >= pad) {
      top = tr.top - mh - gap;
    } else if (top + mh > vh - pad) {
      top = Math.max(pad, vh - mh - pad);
    }

    menuEl.style.left = Math.round(left) + 'px';
    menuEl.style.top = Math.round(top) + 'px';
  }

  function wirePopover(menuEl) {
    if (!menuEl || wiredPopovers.has(menuEl)) return;
    wiredPopovers.add(menuEl);

    if (!popoverTriggerDelegated) {
      popoverTriggerDelegated = true;
      document.addEventListener('click', function (e) {
        var trigger = e.target && e.target.closest ? e.target.closest('[popovertarget]') : null;
        if (!trigger) return;
        var targetId = trigger.getAttribute('popovertarget');
        var pop = targetId ? document.getElementById(targetId) : null;
        if (pop) popoverTriggers.set(pop, trigger);
      }, true);
    }

    function getItems() {
      return Array.prototype.slice.call(menuEl.querySelectorAll('.menu-item:not(:disabled), [role="menuitem"]:not(:disabled)'));
    }

    function onScrollClose() {
      if (typeof menuEl.hidePopover === 'function') {
        try {
          if (menuEl.matches && menuEl.matches(':popover-open')) menuEl.hidePopover();
        } catch (_e) {}
      }
    }

    function onResizeReposition() {
      var trigger = popoverTriggers.get(menuEl);
      if (!trigger) return;
      try {
        if (menuEl.matches && menuEl.matches(':popover-open')) positionPopover(menuEl, trigger);
      } catch (_e) {}
    }

    menuEl.addEventListener('toggle', function (e) {
      var open = e && e.newState === 'open';
      if (open) {
        var trigger = popoverTriggers.get(menuEl) || (menuEl.id ? document.querySelector('[popovertarget="' + menuEl.id + '"]') : null);
        if (trigger) {
          popoverTriggers.set(menuEl, trigger);
          positionPopover(menuEl, trigger);
        }
        var items = getItems();
        if (items.length > 0 && typeof items[0].focus === 'function') {
          items[0].focus();
        }
        global.addEventListener('scroll', onScrollClose, { passive: true, capture: true });
        global.addEventListener('resize', onResizeReposition);
      } else {
        global.removeEventListener('scroll', onScrollClose, { capture: true });
        global.removeEventListener('resize', onResizeReposition);
      }
    });

    // Choosing an item closes the menu. Opt out with data-menu-keep-open.
    menuEl.addEventListener('click', function (e) {
      var item = e.target && e.target.closest ? e.target.closest('.menu-item, [role="menuitem"]') : null;
      if (!item || item.disabled || item.hasAttribute('data-menu-keep-open')) return;
      if (typeof menuEl.hidePopover === 'function') {
        try { menuEl.hidePopover(); } catch (_e) {}
      }
    });

    menuEl.addEventListener('keydown', function (e) {
      var items = getItems();
      if (e.key === 'Escape') {
        e.preventDefault();
        if (typeof menuEl.hidePopover === 'function') menuEl.hidePopover();
        var trigger = popoverTriggers.get(menuEl);
        if (trigger && typeof trigger.focus === 'function') trigger.focus();
        return;
      }
      if (items.length === 0) return;
      var activeEl = document.activeElement;
      var idx = items.indexOf(activeEl);
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        items[(idx + 1) % items.length].focus();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (e.key === 'Home') {
        e.preventDefault();
        items[0].focus();
      } else if (e.key === 'End') {
        e.preventDefault();
        items[items.length - 1].focus();
      }
    });
  }

  function initPopovers(root) {
    var scope = root || document;
    if (scope && typeof scope.querySelectorAll === 'function') {
      scope.querySelectorAll('[popover].popover-menu').forEach(wirePopover);
    }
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
        if (input && isVisible(input)) {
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

  // Focus is trapped in the topmost modal, so the focused dialog wins over DOM order.
  function getTopDialog() {
    var focused = document.activeElement && document.activeElement.closest
      ? document.activeElement.closest('dialog[open]')
      : null;
    if (focused) return focused;
    var open = document.querySelectorAll('dialog[open]');
    return open.length ? open[open.length - 1] : null;
  }

  function getActiveToastRoot() {
    var openDialog = getTopDialog();
    if (openDialog) {
      var inDialog = openDialog.querySelector ? openDialog.querySelector('.toast-root--in-dialog') : null;
      if (!inDialog) {
        inDialog = document.createElement('div');
        inDialog.className = 'toast-root toast-root--in-dialog';
        inDialog.setAttribute('aria-live', 'polite');
        // Sits in the normal flow under the header, so it never covers the dialog's buttons.
        var header = openDialog.querySelector ? openDialog.querySelector('.modal-header') : null;
        if (header && header.parentNode === openDialog) {
          openDialog.insertBefore(inDialog, header.nextSibling);
        } else {
          openDialog.insertBefore(inDialog, openDialog.firstChild);
        }
      }
      return inDialog;
    }
    return document.getElementById('toast-root');
  }

  function toast(message, variant, opts) {
    var root = getActiveToastRoot();
    if (!root) return null;

    var v = variant && TOAST_ICONS[variant] ? variant : 'info';
    var options = opts && typeof opts === 'object' ? opts : {};
    var dismissible = options.dismissible !== false;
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

    var hovered = false;
    var focused = false;

    function startTimer() {
      if (duration <= 0 || dismissed || remaining <= 0 || timer || hovered || focused) return;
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
      el.addEventListener('mouseenter', function () { hovered = true; pauseTimer(); });
      el.addEventListener('mouseleave', function () { hovered = false; startTimer(); });
      el.addEventListener('focusin', function () { focused = true; pauseTimer(); });
      el.addEventListener('focusout', function () { focused = false; startTimer(); });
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
      {
        system: 'System',
        light: 'Light',
        dark: 'Dark',
        ariaSystem: 'Theme: {pref} ({resolved}). Click to switch.',
        ariaExplicit: 'Theme: {pref}. Click to switch.'
      },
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
        var existing = localStorage.getItem(storageKey);
        // If storageKey holds an app state JSON object, update ONLY settings.theme so saved data is never wiped.
        if (existing && existing.charAt(0) === '{') {
          var parsed = JSON.parse(existing);
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
            if (!parsed.settings || typeof parsed.settings !== 'object' || Array.isArray(parsed.settings)) {
              parsed.settings = {};
            }
            parsed.settings.theme = pref;
            localStorage.setItem(storageKey, JSON.stringify(parsed));
            return;
          }
        }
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

    function formatAria(pref, resolved) {
      var resolvedLabel = resolved === 'dark' ? labels.dark : labels.light;
      var prefLabel = labels[pref] || labels.system;
      if (typeof options.formatAria === 'function') {
        return options.formatAria({
          preference: pref,
          resolved: resolved,
          prefLabel: prefLabel,
          resolvedLabel: resolvedLabel,
          labels: labels
        });
      }
      var tpl = pref === 'system' ? labels.ariaSystem : labels.ariaExplicit;
      return String(tpl)
        .replace('{pref}', prefLabel)
        .replace('{resolved}', resolvedLabel);
    }

    function syncUI(pref, resolved) {
      var root = document.documentElement;
      root.setAttribute('data-theme', resolved);
      root.setAttribute('data-theme-pref', pref);

      var csMeta = document.querySelector('meta[name="color-scheme"]');
      if (csMeta) csMeta.setAttribute('content', pref === 'system' ? 'light dark' : pref);

      var tcMeta = document.querySelector('meta[name="theme-color"]');
      if (tcMeta) tcMeta.setAttribute('content', resolved === 'dark' ? '#000000' : '#F2F2F7');

      var text = pref === 'system' ? labels.system : labels[pref];
      var aria = formatAria(pref, resolved);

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
    initSegmented: initSegmented,
    initScrollEdgeHeader: initScrollEdgeHeader,
    updateTabIndicator: updateTabIndicator,
    initNav: initNav,
    closeDialogAnimated: closeDialogAnimated,
    initDialogSwipeDismiss: initDialogSwipeDismiss,
    wireDialog: wireDialog,
    wirePopover: wirePopover,
    initPopovers: initPopovers,
    initShortcuts: initShortcuts,
    applyThemeTransition: applyThemeTransition,
    toast: toast
  };

  global.AdelTheme = {
    init: createThemeController
  };
})(window);
