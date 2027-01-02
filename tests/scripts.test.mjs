import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

test('check-contrast.mjs accepts a custom tokens.css file path', () => {
  const out = execFileSync(
    process.execPath,
    [path.join(rootDir, 'scripts/check-contrast.mjs'), path.join(rootDir, 'resources/tokens.css')],
    { encoding: 'utf8' }
  );
  assert.match(out, /All 78 contrast checks PASSED/);
});

test('create-app.mjs scaffolds multi, single, and react modes cleanly', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'adel-scaffold-test-'));
  try {
    // 1. multi-file PWA
    const multiDir = path.join(tmp, 'multi-app');
    execFileSync(process.execPath, [
      path.join(rootDir, 'scripts/create-app.mjs'), multiDir, '--name', 'Anatomy Cards', '--mode', 'multi'
    ]);
    for (const rel of ['index.html', 'styles/tokens.css', 'styles/shell.css', 'styles/app.css', 'js/motion.js', 'sw.js', 'manifest.webmanifest', 'offline.html', 'icons/icon-192.png']) {
      assert.ok(fs.existsSync(path.join(multiDir, rel)), `multi missing ${rel}`);
    }
    const multiHtml = fs.readFileSync(path.join(multiDir, 'index.html'), 'utf8');
    assert.ok(multiHtml.includes("STORAGE_KEY = 'anatomy_cards_theme'"));
    assert.ok(multiHtml.includes('<html lang="de">'), 'default scaffold language must be German');
    assert.ok(multiHtml.includes('Übersicht') && multiHtml.includes('Bibliothek') && multiHtml.includes('Einstellungen'));
    assert.ok(fs.readFileSync(path.join(multiDir, 'offline.html'), 'utf8').includes('Du bist offline'));
    const multiSw = fs.readFileSync(path.join(multiDir, 'sw.js'), 'utf8');
    assert.ok(multiSw.includes("CACHE_PREFIX = 'anatomy-cards::'"));

    // 1b. English secondary flag (--lang en)
    const enDir = path.join(tmp, 'en-app');
    execFileSync(process.execPath, [
      path.join(rootDir, 'scripts/create-app.mjs'), enDir, '--name', 'Study Cards', '--mode', 'multi', '--lang', 'en'
    ]);
    const enHtml = fs.readFileSync(path.join(enDir, 'index.html'), 'utf8');
    assert.ok(enHtml.includes('<html lang="en">'));
    assert.ok(enHtml.includes('Overview') && enHtml.includes('Library') && enHtml.includes('Settings'));
    assert.ok(fs.readFileSync(path.join(enDir, 'offline.html'), 'utf8').includes("You're offline"));

    // 2. single-file standalone HTML
    const singleDir = path.join(tmp, 'single-app');
    execFileSync(process.execPath, [
      path.join(rootDir, 'scripts/create-app.mjs'), singleDir, '--name', 'Habit Tracker', '--mode', 'single'
    ]);
    const singleHtml = fs.readFileSync(path.join(singleDir, 'index.html'), 'utf8');
    assert.ok(singleHtml.includes('data-inlined="styles/tokens.css"'));
    assert.ok(singleHtml.includes('data-inlined="js/motion.js"'));
    assert.doesNotMatch(singleHtml, /<link\b[^>]*rel=["']manifest["']/);
    assert.doesNotMatch(singleHtml, /navigator\.serviceWorker\.register\(/);
    assert.match(fs.readFileSync(path.join(singleDir, 'src', 'icons', 'icon.svg'), 'utf8'), />H<\/text>/);
    const pngSig = Buffer.from([137, 80, 78, 71]);
    for (const iconFile of ['icon-192.png', 'icon-512.png', 'icon-maskable-512.png']) {
      const buf = fs.readFileSync(path.join(singleDir, 'src', 'icons', iconFile));
      assert.deepEqual(buf.subarray(0, 4), pngSig, `${iconFile} must have valid PNG signature`);
    }
    const habitIcon = fs.readFileSync(path.join(singleDir, 'src', 'icons', 'icon-192.png'));
    const anatomyIcon = fs.readFileSync(path.join(multiDir, 'icons', 'icon-192.png'));
    assert.equal(habitIcon.equals(anatomyIcon), false, 'first-letter PNG icons must differ per app');

    // 3. react shell starter
    const reactDir = path.join(tmp, 'react-app');
    execFileSync(process.execPath, [
      path.join(rootDir, 'scripts/create-app.mjs'), reactDir, '--name', 'My React App', '--mode', 'react'
    ]);
    for (const rel of ['index.html', 'src/styles/tokens.css', 'src/styles/shell.css', 'src/hooks/useTheme.js', 'src/components/SegmentedControl.jsx', 'src/components/AppShell.jsx', 'src/components/Toast.jsx', 'src/components/Dialog.jsx', 'src/components/PopoverMenu.jsx']) {
      assert.ok(fs.existsSync(path.join(reactDir, rel)), `react missing ${rel}`);
    }
    const reactIndex = fs.readFileSync(path.join(reactDir, 'index.html'), 'utf8');
    assert.ok(reactIndex.includes('<html lang="de">'));
    assert.ok(reactIndex.includes('href="./icons/icon.svg"'), 'React index.html must use relative icon path');
    assert.ok(fs.readFileSync(path.join(reactDir, 'src/main.jsx'), 'utf8').includes('lang="de"'));
    assert.ok(fs.readFileSync(path.join(reactDir, 'src/App.jsx'), 'utf8').includes('lang="de"'));
    assert.ok(fs.readFileSync(path.join(reactDir, 'src/App.jsx'), 'utf8').includes('Übersicht'));
    // 4. HTML & $ escaping for --name
    const escapedDir = path.join(tmp, 'escaped-app');
    execFileSync(process.execPath, [
      path.join(rootDir, 'scripts/create-app.mjs'), escapedDir, '--name', 'Q&A $100 <App>', '--mode', 'multi', '--slug', 'qa-app'
    ]);
    const escapedHtml = fs.readFileSync(path.join(escapedDir, 'index.html'), 'utf8');
    assert.ok(escapedHtml.includes('<title>Q&amp;A $100 &lt;App&gt;</title>'), 'title must be HTML- and $-escaped');
    assert.ok(escapedHtml.includes('<span class="rail-brand-title">Q&amp;A $100 &lt;App&gt;</span>'));

    // 5. check-app.mjs passes on BOTH scaffolded multi-file PWA and standalone single-file HTML
    const multiCheckOut = execFileSync(
      process.execPath,
      [path.join(rootDir, 'scripts/check-app.mjs'), multiDir],
      { encoding: 'utf8' }
    );
    assert.match(multiCheckOut, /check-app PASSED/);

    const singleCheckOut = execFileSync(
      process.execPath,
      [path.join(rootDir, 'scripts/check-app.mjs'), path.join(singleDir, 'index.html')],
      { encoding: 'utf8' }
    );
    assert.match(singleCheckOut, /check-app PASSED/);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('check-app.mjs passes against demo/index.html', () => {
  const out = execFileSync(
    process.execPath,
    [path.join(rootDir, 'scripts/check-app.mjs'), path.join(rootDir, 'demo/index.html')],
    { encoding: 'utf8' }
  );
  assert.match(out, /check-app PASSED/);
});
