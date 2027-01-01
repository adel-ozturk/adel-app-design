#!/usr/bin/env node
/**
 * Real-browser verifier for apps built with the Adel App Design System.
 * Zero dependencies: serves the target over HTTP, launches headless Chrome/Edge
 * via CDP (scripts/_cdp.mjs), checks Light/Dark desktop (1280x800) & mobile
 * (390x844), zero errors/404s, zero horizontal overflow, active .tab-bar-indicator,
 * >= 16px mobile input font-size, focusable .table-wrap, and >= 44px hit targets.
 *
 * Usage:
 *   node scripts/check-app.mjs <dir-or-html> [--root <serveDir>] [--screenshots <outDir>]
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { withHeadlessPage } from './_cdp.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let targetArg = '';
let shotDir = '';
let rootArg = '';
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--screenshots' && args[i + 1]) shotDir = path.resolve(process.cwd(), args[++i]);
  else if (args[i] === '--root' && args[i + 1]) rootArg = path.resolve(process.cwd(), args[++i]);
  else if (!args[i].startsWith('--') && !targetArg) targetArg = args[i];
}
if (!targetArg) {
  console.error('Usage: node scripts/check-app.mjs <dir-or-html> [--root <serveDir>] [--screenshots <outDir>]');
  process.exit(1);
}

const resolvedTarget = path.resolve(process.cwd(), targetArg);
if (!fs.existsSync(resolvedTarget)) {
  console.error(`Target not found: ${resolvedTarget}`);
  process.exit(1);
}

const isFile = fs.statSync(resolvedTarget).isFile();
let serveRoot = rootArg;
if (!serveRoot) {
  if (!isFile) {
    serveRoot = resolvedTarget;
  } else {
    const fileDir = path.dirname(resolvedTarget);
    const html = fs.readFileSync(resolvedTarget, 'utf8');
    // Only walk up one directory when the HTML explicitly references sibling parent paths (e.g. demo/index.html -> ../resources/)
    const refsParent = /(?:href|src)=["']\.\.\//i.test(html);
    serveRoot = refsParent ? path.dirname(fileDir) : fileDir;
  }
}

const entryUrlPath = isFile
  ? '/' + path.relative(serveRoot, resolvedTarget).split(path.sep).join('/')
  : '/index.html';

async function main() {
  const customTokens = path.join(isFile ? path.dirname(resolvedTarget) : resolvedTarget, 'styles', 'tokens.css');
  if (fs.existsSync(customTokens)) {
    execFileSync(process.execPath, [path.join(__dirname, 'check-contrast.mjs'), customTokens], { stdio: 'inherit' });
  }

  const failures = [];
  await withHeadlessPage({
    serveRoot,
    fn: async ({ baseUrl, send, evalJs, consoleErrors, failedUrls }) => {
      const url = `${baseUrl}${entryUrlPath}`;
      if (shotDir) fs.mkdirSync(shotDir, { recursive: true });

      const matrix = [
        { label: 'desktop-light', width: 1280, height: 800, mobile: false, scheme: 'light' },
        { label: 'desktop-dark', width: 1280, height: 800, mobile: false, scheme: 'dark' },
        { label: 'mobile-light', width: 390, height: 844, mobile: true, scheme: 'light' },
        { label: 'mobile-dark', width: 390, height: 844, mobile: true, scheme: 'dark' }
      ];

      for (const m of matrix) {
        await send('Emulation.setDeviceMetricsOverride', {
          width: m.width, height: m.height, deviceScaleFactor: m.mobile ? 2 : 1, mobile: m.mobile
        });
        await send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-color-scheme', value: m.scheme }]
        });
        await evalJs(`window.__adelPrevNav = true;`);
        await send('Page.navigate', { url });
        // Poll from Node until the NEW document and all stylesheets finish loading
        const loadDeadline = Date.now() + 8000;
        while (Date.now() < loadDeadline) {
          await new Promise((r) => setTimeout(r, 60));
          try {
            const ready = await evalJs(`!window.__adelPrevNav && document.readyState === 'complete' && [...document.querySelectorAll('link[rel="stylesheet"]')].every((l) => Boolean(l.sheet))`);
            if (ready) break;
          } catch {}
        }
        await new Promise((r) => setTimeout(r, 150));

        const report = await evalJs(`(() => {
          const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
          const theme = document.documentElement.getAttribute('data-theme');
          const tabBar = document.querySelector('.tab-bar');
          const indicator = document.querySelector('.tab-bar-indicator');
          let tabIndicatorOk = true;
          if (${m.mobile} && tabBar && indicator) {
            const cs = getComputedStyle(indicator);
            tabIndicatorOk = indicator.classList.contains('is-ready') && parseFloat(cs.opacity) > 0.5 && indicator.getBoundingClientRect().width > 10;
          }
          const smallInputs = [];
          if (${m.mobile}) {
            document.querySelectorAll('input:not([type="checkbox"]):not([type="radio"]):not([type="file"]):not([type="hidden"]), select, textarea').forEach((el) => {
              if (el.getClientRects().length === 0) return;
              const fs = parseFloat(getComputedStyle(el).fontSize);
              if (fs < 16) smallInputs.push(el.tagName + ':' + fs + 'px');
            });
          }
          const unfocusedTables = [];
          document.querySelectorAll('.table-wrap').forEach((tw) => {
            if (!tw.hasAttribute('tabindex') || (!tw.hasAttribute('aria-label') && !tw.hasAttribute('aria-labelledby'))) {
              unfocusedTables.push('table-wrap missing tabindex or aria-label');
            }
          });
          const smallTargets = [];
          document.querySelectorAll('button, a.btn, .chip, .tab-item, .rail-item').forEach((el) => {
            if (el.getClientRects().length === 0 || el.disabled) return;
            const r = el.getBoundingClientRect();
            let w = r.width, h = r.height;
            for (const pseudo of ['::before', '::after']) {
              const pcs = getComputedStyle(el, pseudo);
              if (pcs.content && pcs.content !== 'none' && pcs.position === 'absolute') {
                const t = parseFloat(pcs.top) || 0, b = parseFloat(pcs.bottom) || 0;
                const l = parseFloat(pcs.left) || 0, ri = parseFloat(pcs.right) || 0;
                w = Math.max(w, r.width - l - ri);
                h = Math.max(h, r.height - t - b);
              }
            }
            if (h < 43 || w < 43) smallTargets.push((el.textContent.trim().slice(0,20) || el.className) + ' ' + Math.round(w) + 'x' + Math.round(h));
          });
          return { overflow, scrollW: document.documentElement.scrollWidth, clientW: document.documentElement.clientWidth, theme, tabIndicatorOk, smallInputs, unfocusedTables, smallTargets };
        })()`);

        if (report.overflow) failures.push(`[${m.label}] horizontal overflow (${report.scrollW} > ${report.clientW})`);
        if (report.theme !== m.scheme) failures.push(`[${m.label}] expected data-theme="${m.scheme}", got "${report.theme}"`);
        if (!report.tabIndicatorOk) failures.push(`[${m.label}] .tab-bar-indicator not visible/ready on mobile`);
        if (report.smallInputs.length) failures.push(`[${m.label}] inputs < 16px: ${report.smallInputs.join(', ')}`);
        if (report.unfocusedTables.length) failures.push(`[${m.label}] ${report.unfocusedTables.join(', ')}`);
        if (report.smallTargets.length) failures.push(`[${m.label}] targets < 44px: ${report.smallTargets.join(', ')}`);

        if (shotDir) {
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(shotDir, `${m.label}.png`), Buffer.from(shot.data, 'base64'));
        }
        console.log(`  Checked ${m.label} (${m.width}x${m.height}, theme=${report.theme})`);
      }

      if (consoleErrors.length) failures.push(`Console/page errors: ${consoleErrors.join(' | ')}`);
      if (failedUrls.length) failures.push(`Failed HTTP requests: ${failedUrls.join(' | ')}`);
    }
  });

  if (failures.length) {
    console.error('\ncheck-app FAILED:');
    for (const f of failures) console.error('  - ' + f);
    process.exitCode = 1;
  } else {
    console.log('\ncheck-app PASSED (all 4 viewports/themes clean).');
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
