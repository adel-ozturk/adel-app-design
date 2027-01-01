import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(rootDir, rel), 'utf8');
}

const tokensCss = read('resources/tokens.css');
const shellCss = read('resources/shell.css');
const widgetsCss = read('resources/optional-widgets.css');
const templateHtml = read('resources/shell-template.html');
const demoHtml = read('demo/index.html');
const motionJs = read('resources/motion.js');
const themeInitJs = read('resources/theme-init.js');
const swTemplateJs = read('resources/sw-template.js');

test('every CSS var(--*) reference resolves to a token defined in tokens.css', () => {
  const defs = new Set([...tokensCss.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map((m) => m[1]));
  defs.add('--chk-icon');

  for (const [name, content] of [
    ['resources/shell.css', shellCss],
    ['resources/optional-widgets.css', widgetsCss],
    ['resources/shell-template.html', templateHtml],
    ['demo/index.html', demoHtml]
  ]) {
    const used = [...content.matchAll(/var\((--[a-z0-9-]+)\)/gi)].map((m) => m[1]);
    const missing = [...new Set(used.filter((u) => !defs.has(u)))];
    assert.deepEqual(missing, [], `Undefined CSS token(s) in ${name}: ${missing.join(', ')}`);
  }
});

test('tokens.css uses single-source light-dark() and cascade-safe transparency overrides', () => {
  assert.match(tokensCss, /color-scheme:\s*light dark/);
  assert.match(tokensCss, /light-dark\(/);
  assert.match(
    tokensCss,
    /@media\s*\(prefers-reduced-transparency:\s*reduce\)\s*\{[\s\S]*--glass-bg:\s*var\(--bg-elevated\);[\s\S]*--glass-blur:\s*none;/
  );
  assert.match(
    tokensCss,
    /@supports not\s*\(\(backdrop-filter:\s*blur\(1px\)\)\s*or\s*\(-webkit-backdrop-filter:\s*blur\(1px\)\)\)\s*\{[\s\S]*--glass-bg:\s*var\(--bg-elevated\);[\s\S]*--glass-blur:\s*none;/
  );
});

test('button variants define explicit hover and active contrast rules', () => {
  for (const cls of ['.btn--ok', '.btn--danger', '.btn--destructive']) {
    assert.match(shellCss, new RegExp(`\\${cls}:active:not\\(:disabled\\)`), `${cls} missing active rule`);
    assert.match(shellCss, new RegExp(`\\${cls}:hover:not\\(:disabled\\)`), `${cls} missing hover rule`);
  }
});

test('inputs use 16px on touch devices and support validation errors', () => {
  assert.match(shellCss, /@media\s*\(pointer:\s*coarse\),\s*\(max-width:\s*899px\)\s*\{[\s\S]*font-size:\s*1rem;/);
  assert.match(shellCss, /\.field-error\s*\{/);
  assert.match(shellCss, /\.is-invalid/);
});

test('code block uses --code-* tokens and skeleton uses opacity pulse (no marquee)', () => {
  assert.match(shellCss, /\.code-block\s*\{[\s\S]*var\(--code-bg\)/);
  assert.match(shellCss, /@keyframes skeleton-pulse/);
  assert.doesNotMatch(shellCss, /skeleton-shimmer/);
});

test('semantic toasts use opaque --bg-cell backing and support in-dialog root', () => {
  for (const [cls, tint] of [
    ['.toast--ok', '--ok-bg'],
    ['.toast--warn', '--warn-bg'],
    ['.toast--danger', '--bad-bg'],
    ['.toast--info', '--accent-soft']
  ]) {
    const re = new RegExp(
      `\\${cls}\\s*\\{[^}]*background:\\s*linear-gradient\\(var\\(${tint}\\),\\s*var\\(${tint}\\)\\),\\s*var\\(--bg-cell\\)`
    );
    assert.match(shellCss, re, `${cls} must layer ${tint} over opaque var(--bg-cell)`);
  }
  assert.match(shellCss, /\.toast-root--in-dialog\s*\{/);
});

test('popover menu supports fixed anchoring and table-wrap has focus-visible ring', () => {
  assert.match(shellCss, /\.popover-menu\s*\{[^}]*position:\s*fixed;[^}]*inset:\s*auto;/);
  assert.match(shellCss, /\.table-wrap:focus-visible\s*\{/);
});

test('compact controls expand interactive hit targets to >= 44px', () => {
  assert.match(shellCss, /\.btn--sm::after\s*\{[^}]*inset:\s*-4px 0;/);
  assert.match(shellCss, /\.btn--xs::after\s*\{[^}]*inset:\s*-6px -4px;/);
  assert.match(shellCss, /\.chip::after\s*\{[^}]*inset:\s*-4px 0;/);
  assert.match(shellCss, /\.toast-close::after\s*\{[^}]*inset:\s*-7px;/);
  assert.match(shellCss, /\.topbar-icon-btn::after,\s*\.theme-toggle::after\s*\{[^}]*inset:\s*-2px;/);
  assert.match(shellCss, /@media\s*\(pointer:\s*coarse\)\s*\{[\s\S]*\.menu-item\s*\{\s*min-height:\s*44px;/);
  assert.match(widgetsCss, /\.rail-timer-btn::after\s*\{[^}]*inset:\s*-4px 0;/);
  assert.match(widgetsCss, /\.rail-mode-btn::after\s*\{[^}]*inset:\s*-10px -2px;/);
});

test('zero innerHTML and zero leaked single-app domain classes across resources', () => {
  for (const [name, content] of [
    ['resources/motion.js', motionJs],
    ['resources/theme-init.js', themeInitJs],
    ['resources/sw-template.js', swTemplateJs]
  ]) {
    assert.doesNotMatch(content, /\.innerHTML\b/, `${name} must not assign innerHTML`);
  }

  const banned = [
    'initMobileRubberBand',
    'pulsePopClass',
    'is-popping',
    'data-seg-variant',
    'readiness-metric',
    'readiness-hero',
    'rail-sync-btn',
    'sync-dot',
    'resource-link'
  ];
  for (const [name, content] of [
    ['resources/tokens.css', tokensCss],
    ['resources/shell.css', shellCss],
    ['resources/optional-widgets.css', widgetsCss],
    ['resources/motion.js', motionJs],
    ['resources/theme-init.js', themeInitJs],
    ['resources/shell-template.html', templateHtml],
    ['demo/index.html', demoHtml]
  ]) {
    for (const term of banned) {
      assert.ok(!content.includes(term), `Banned symbol "${term}" found in ${name}`);
    }
  }
});

test('theme STORAGE_KEY default is unified across templates and runtime', () => {
  const key = "'adel_app_theme'";
  assert.ok(themeInitJs.includes(`STORAGE_KEY = ${key}`));
  assert.ok(motionJs.includes(`options.storageKey || ${key}`));
  assert.ok(templateHtml.includes(`STORAGE_KEY = ${key}`));
  assert.ok(templateHtml.includes(`storageKey: ${key}`));
  assert.ok(demoHtml.includes(`STORAGE_KEY = ${key}`));
  assert.ok(demoHtml.includes(`storageKey: ${key}`));
});

test('PWA starter files and icons exist and sw-template scopes cache safely', () => {
  for (const rel of [
    'resources/app.css',
    'resources/manifest.webmanifest',
    'resources/offline.html',
    'resources/icons/icon.svg',
    'resources/icons/icon-192.png',
    'resources/icons/icon-512.png',
    'resources/icons/icon-maskable-512.png'
  ]) {
    assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing file: ${rel}`);
  }
  assert.match(swTemplateJs, /CACHE_PREFIX/);
  assert.match(swTemplateJs, /key\.startsWith\(CACHE_PREFIX\)/);
  assert.match(swTemplateJs, /ALLOWLIST_PATHS\.has\(url\.pathname\)/);
  assert.match(swTemplateJs, /req\.mode === 'navigate'/);
  assert.match(swTemplateJs, /caches\.open\(CACHE_NAME\)/);
  assert.match(swTemplateJs, /'\.\/icons\/icon\.svg'/);
  assert.match(swTemplateJs, /'\.\/icons\/icon-192\.png'/);
  assert.match(swTemplateJs, /offline\.html/);
});

test('inline theme-init script in shell-template.html and demo/index.html matches resources/theme-init.js', () => {
  const normalize = (js) => js
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const canonical = normalize(themeInitJs);

  for (const [name, html] of [
    ['resources/shell-template.html', templateHtml],
    ['demo/index.html', demoHtml]
  ]) {
    const m = html.match(/<script>\s*(\(function \(\) \{[\s\S]*?\}\)\(\);)\s*<\/script>/);
    assert.ok(m, `Missing inline theme-init script in ${name}`);
    assert.equal(normalize(m[1]), canonical, `Inline theme-init script drifted from resources/theme-init.js in ${name}`);
  }
});
