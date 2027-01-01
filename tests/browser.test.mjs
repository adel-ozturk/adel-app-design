import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { withHeadlessPage } from '../scripts/_cdp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

async function waitForApp(evalJs, timeoutMs = 8000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const ready = await evalJs(`document.readyState === 'complete' && typeof window.AdelTheme === 'object' && typeof window.AdelMotion === 'object'`);
      if (ready) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 60));
  }
  throw new Error('Timed out waiting for app scripts to initialize.');
}

test('real browser: demo/index.html verifies Bugs #1-#10, real CDP :hover contrast, and responsive widths', async () => {
  await withHeadlessPage({
    serveRoot: rootDir,
    defaultIndex: 'demo/index.html',
    fn: async ({ baseUrl, send, evalJs, failedUrls, consoleErrors }) => {
      await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await send('Page.navigate', { url: `${baseUrl}/demo/index.html` });
      await waitForApp(evalJs);
      await new Promise((r) => setTimeout(r, 100));

      // Bug #8: zero 404s and zero runtime exceptions
      assert.deepEqual(failedUrls, [], `Unexpected 4xx/5xx: ${failedUrls.join(', ')}`);
      assert.deepEqual(consoleErrors, [], `Unexpected console/runtime errors: ${consoleErrors.join(', ')}`);

      // Bug #1: JSON state preserved in localStorage via AdelTheme
      const jsonPreserved = await evalJs(`(() => {
        const key = 'test_json_app_state';
        localStorage.setItem(key, JSON.stringify({ data: [1, 2, 3], settings: { theme: 'light' } }));
        const ctrl = AdelTheme.init({ storageKey: key });
        ctrl.setTheme('dark');
        const a = JSON.parse(localStorage.getItem(key));
        ctrl.setTheme('system');
        const b = JSON.parse(localStorage.getItem(key));
        ctrl.destroy();
        localStorage.removeItem(key);
        return { a, b };
      })()`);
      assert.deepEqual(jsonPreserved.a.data, [1, 2, 3]);
      assert.equal(jsonPreserved.a.settings.theme, 'dark');
      assert.deepEqual(jsonPreserved.b.data, [1, 2, 3]);
      assert.equal(jsonPreserved.b.settings.theme, 'system');

      // Bug #2: Delete/Confirm/Soft Danger real CDP :hover AND .is-pressed contrast >= 4.5 in BOTH Light & Dark
      await evalJs(`document.querySelector('[data-nav="controls"]').click()`);
      await new Promise((r) => setTimeout(r, 150));

      for (const scheme of ['light', 'dark']) {
        await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
        await new Promise((r) => setTimeout(r, 80));

        for (const cls of ['.btn--destructive', '.btn--ok', '.btn--danger']) {
          // Scroll button into view and get its center coordinates
          const center = await evalJs(`(() => {
            const el = document.querySelector(${JSON.stringify(cls)});
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
            const r = el.getBoundingClientRect();
            return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
          })()`);

          // Real CDP mouse hover
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: center.x, y: center.y });
          await new Promise((r) => setTimeout(r, 200));

          const hoverRes = await evalJs(`(() => {
            function parse(str) {
              const m = str.match(/rgba?\\(([^)]+)\\)/);
              if (!m) return [255, 255, 255, 1];
              const parts = m[1].split(',').map(Number);
              return [parts[0], parts[1], parts[2], parts[3] ?? 1];
            }
            function comp(fg, bg) {
              const a = fg[3];
              return [fg[0]*a + bg[0]*(1-a), fg[1]*a + bg[1]*(1-a), fg[2]*a + bg[2]*(1-a), 1];
            }
            function lum(c) {
              const v = c.slice(0,3).map(x => { x/=255; return x <= 0.03928 ? x/12.92 : Math.pow((x+0.055)/1.055, 2.4); });
              return 0.2126*v[0] + 0.7152*v[1] + 0.0722*v[2];
            }
            function cr(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); }
            const el = document.querySelector(${JSON.stringify(cls)});
            const sheetBg = parse(getComputedStyle(el.closest('.sheet')).backgroundColor);
            const cs = getComputedStyle(el);
            const bg = comp(parse(cs.backgroundColor), sheetBg);
            const fg = parse(cs.color);
            return { ratio: cr(fg, bg), bg: cs.backgroundColor, fg: cs.color, hovered: el.matches(':hover') };
          })()`);
          assert.ok(hoverRes.ratio >= 4.5, `[${scheme}] ${cls} :hover contrast too low: ${hoverRes.ratio.toFixed(2)}:1 (${hoverRes.fg} on ${hoverRes.bg})`);

          // Move mouse away and test .is-pressed
          await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 0, y: 0 });
          const pressRes = await evalJs(`(async () => {
            function parse(str) {
              const m = str.match(/rgba?\\(([^)]+)\\)/);
              if (!m) return [255, 255, 255, 1];
              const parts = m[1].split(',').map(Number);
              return [parts[0], parts[1], parts[2], parts[3] ?? 1];
            }
            function comp(fg, bg) {
              const a = fg[3];
              return [fg[0]*a + bg[0]*(1-a), fg[1]*a + bg[1]*(1-a), fg[2]*a + bg[2]*(1-a), 1];
            }
            function lum(c) {
              const v = c.slice(0,3).map(x => { x/=255; return x <= 0.03928 ? x/12.92 : Math.pow((x+0.055)/1.055, 2.4); });
              return 0.2126*v[0] + 0.7152*v[1] + 0.0722*v[2];
            }
            function cr(a, b) { const l1 = lum(a), l2 = lum(b); return (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05); }
            const el = document.querySelector(${JSON.stringify(cls)});
            const sheetBg = parse(getComputedStyle(el.closest('.sheet')).backgroundColor);
            el.classList.add('is-pressed');
            await new Promise(r => setTimeout(r, 200));
            const cs = getComputedStyle(el);
            const bg = comp(parse(cs.backgroundColor), sheetBg);
            const fg = parse(cs.color);
            el.classList.remove('is-pressed');
            return { ratio: cr(fg, bg), bg: cs.backgroundColor, fg: cs.color };
          })()`);
          assert.ok(pressRes.ratio >= 4.5, `[${scheme}] ${cls} pressed contrast too low: ${pressRes.ratio.toFixed(2)}:1 (${pressRes.fg} on ${pressRes.bg})`);
        }
      }

      // Bug #6: Popover anchors next to its trigger button (NOT top-left 0,0) and supports ArrowDown/Escape
      const popCheck = await evalJs(`(async () => {
        const btn = document.querySelector('[popovertarget="demo-popover"]');
        const pop = document.getElementById('demo-popover');
        btn.click();
        await new Promise(r => setTimeout(r, 80));
        const pr = pop.getBoundingClientRect();
        const firstFocused = document.activeElement?.textContent?.trim();
        pop.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
        const secondFocused = document.activeElement?.textContent?.trim();
        pop.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        const stillOpen = pop.matches(':popover-open');
        return { prTop: pr.top, prLeft: pr.left, firstFocused, secondFocused, stillOpen };
      })()`);
      assert.ok(popCheck.prTop > 50 || popCheck.prLeft > 50, `Popover pinned near origin: top=${popCheck.prTop}, left=${popCheck.prLeft}`);
      assert.equal(popCheck.firstFocused, 'Duplicate');
      assert.equal(popCheck.secondFocused, 'Copy Link');
      assert.equal(popCheck.stillOpen, false);

      // Bug #4 & #5: Toast inside open dialog is clickable, child cancel & drag-select ignored
      const dialogCheck = await evalJs(`(() => {
        const d = document.getElementById('demo-dialog');
        d.showModal();
        const fileInput = document.getElementById('demo-file-input');
        fileInput.dispatchEvent(new Event('cancel', { bubbles: false, cancelable: true }));
        const stayedOpenAfterFileCancel = d.open;
        d.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: 640, clientY: 400 }));
        d.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 5, clientY: 5 }));
        const stayedOpenAfterDrag = d.open;
        document.getElementById('dialog-toast-btn').click();
        const inDialogRoot = d.querySelector('.toast-root--in-dialog');
        const toastEl = inDialogRoot?.querySelector('.toast');
        const closeBtn = toastEl?.querySelector('.toast-close');
        const toastInsideDialog = Boolean(toastEl && d.contains(toastEl));
        closeBtn?.click();
        d.close();
        return { stayedOpenAfterFileCancel, stayedOpenAfterDrag, toastInsideDialog };
      })()`);
      assert.equal(dialogCheck.stayedOpenAfterFileCancel, true);
      assert.equal(dialogCheck.stayedOpenAfterDrag, true);
      assert.equal(dialogCheck.toastInsideDialog, true);

      // Bug #9 & #10 & responsive overflow at 320, 390, 768, 1280
      for (const width of [320, 390, 768, 1280]) {
        const mobile = width < 900;
        await send('Emulation.setDeviceMetricsOverride', { width, height: 844, deviceScaleFactor: mobile ? 2 : 1, mobile });
        await new Promise((r) => setTimeout(r, 120));
        const layout = await evalJs(`(() => {
          const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
          const ind = document.getElementById('tab-bar-indicator');
          const cs = getComputedStyle(ind);
          const tabOk = ind.classList.contains('is-ready') && parseFloat(cs.opacity) > 0.5 && ind.getBoundingClientRect().width > 10;
          const inp = document.querySelector('input.text-input');
          const inputFontSize = inp ? parseFloat(getComputedStyle(inp).fontSize) : 16;
          return { overflow, tabOk, inputFontSize };
        })()`);
        assert.equal(layout.overflow, false, `Horizontal overflow at ${width}px`);
        if (mobile) {
          assert.equal(layout.tabOk, true, `Mobile tab bar indicator hidden at ${width}px`);
          assert.ok(layout.inputFontSize >= 16, `Input font size < 16px at ${width}px: ${layout.inputFontSize}`);
        }
      }
    }
  });
});

test('real browser: shell-template.html nav, Back/Forward, and filter segmented control work with zero 404s', async () => {
  await withHeadlessPage({
    serveRoot: rootDir,
    defaultIndex: 'resources/shell-template.html',
    fn: async ({ baseUrl, send, evalJs, failedUrls, consoleErrors }) => {
      await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await send('Page.navigate', { url: `${baseUrl}/resources/shell-template.html` });
      await waitForApp(evalJs);
      await new Promise((r) => setTimeout(r, 100));

      assert.deepEqual(failedUrls, [], `shell-template.html had 4xx/5xx: ${failedUrls.join(', ')}`);
      assert.deepEqual(consoleErrors, [], `shell-template.html had console/runtime errors: ${consoleErrors.join(', ')}`);

      const navResult = await evalJs(`(async () => {
        document.querySelector('.rail-item[data-nav="items"]').click();
        await new Promise(r => setTimeout(r, 60));
        const itemsVisible = !document.querySelector('.view[data-view="items"]').hidden;
        const itemsTitle = document.getElementById('topbar-title').textContent;
        const urlHasItems = location.search.includes('view=items');

        history.back();
        await new Promise(r => setTimeout(r, 120));
        const backToOverview = !document.querySelector('.view[data-view="overview"]').hidden;

        document.querySelector('[data-seg-id="main-filter"] [data-value="active"]').click();
        await new Promise(r => setTimeout(r, 60));
        const visibleRows = [...document.querySelectorAll('#overview-table tbody tr')].filter(r => !r.hidden).length;
        return { itemsVisible, itemsTitle, urlHasItems, backToOverview, visibleRows };
      })()`);
      assert.equal(navResult.itemsVisible, true);
      assert.equal(navResult.itemsTitle, 'Library');
      assert.equal(navResult.urlHasItems, true);
      assert.equal(navResult.backToOverview, true);
      assert.equal(navResult.visibleRows, 2);
    }
  });
});
