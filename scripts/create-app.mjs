#!/usr/bin/env node
/**
 * Scaffold a new app using the Adel App Design System.
 * Injects resources/theme-init.js from its single source file and assigns a
 * unique STORAGE_KEY and CACHE_PREFIX per app.
 *
 * Usage:
 *   node scripts/create-app.mjs <target-dir> --name "My App" [--mode multi|single|react] [--slug my-app]
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const resDir = path.join(repoRoot, 'resources');

function parseArgs(argv) {
  const out = { target: '', name: 'Adel App', mode: 'multi', slug: '' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--name' && argv[i + 1]) out.name = argv[++i];
    else if (a === '--mode' && argv[i + 1]) out.mode = argv[++i];
    else if (a === '--slug' && argv[i + 1]) out.slug = argv[++i];
    else if (!a.startsWith('--') && !out.target) out.target = a;
  }
  return out;
}

const opts = parseArgs(process.argv.slice(2));
if (!opts.target) {
  console.error('Usage: node scripts/create-app.mjs <target-dir> --name "My App" [--mode multi|single|react] [--slug my-app]');
  process.exit(1);
}
if (!['multi', 'single', 'react'].includes(opts.mode)) {
  console.error(`Invalid --mode "${opts.mode}". Choose multi, single, or react.`);
  process.exit(1);
}

const slug = (opts.slug || opts.name)
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '') || 'adel-app';
const themeKey = `${slug.replace(/-/g, '_')}_theme`;
const cachePrefix = `${slug}-`;
const targetDir = path.resolve(process.cwd(), opts.target);

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const safeHtmlName = escapeHtml(opts.name);

const themeInitRaw = fs.readFileSync(path.join(resDir, 'theme-init.js'), 'utf8')
  .replace(/var STORAGE_KEY = '[^']+';/, () => `var STORAGE_KEY = '${themeKey}';`);

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function buildHtml(mode) {
  let html = fs.readFileSync(path.join(resDir, 'shell-template.html'), 'utf8');
  html = html.replace(/<title>[^<]*<\/title>/, () => `<title>${safeHtmlName}</title>`);
  html = html.replace(/<span class="rail-brand-title">[^<]*<\/span>/, () => `<span class="rail-brand-title">${safeHtmlName}</span>`);
  // Inject single-source theme-init.js
  html = html.replace(
    /<!-- Inlined from resources\/theme-init\.js[\s\S]*?<\/script>/,
    () => `<!-- Theme init (from resources/theme-init.js) -->\n  <script>\n${themeInitRaw.trim().split('\n').map((l) => '    ' + l).join('\n')}\n  </script>`
  );
  html = html.replace(/storageKey:\s*'adel_app_theme'/, () => `storageKey: '${themeKey}'`);
  // Rewrite flat template paths to multi-file layout
  html = html
    .replace(/href="tokens\.css"/, 'href="styles/tokens.css"')
    .replace(/href="shell\.css"/, 'href="styles/shell.css"')
    .replace(/href="app\.css"/, 'href="styles/app.css"')
    .replace(/src="motion\.js"/, 'src="js/motion.js"');

  if (mode === 'multi') {
    // Enable Service Worker registration for multi-file PWA
    html = html.replace(
      /\/\* Register Service Worker when served over http\(s\)\s*([\s\S]*?)\s*\*\//,
      '$1'
    );
  }
  return html;
}

function writeMulti(destDir) {
  fs.mkdirSync(path.join(destDir, 'styles'), { recursive: true });
  fs.mkdirSync(path.join(destDir, 'js'), { recursive: true });

  fs.copyFileSync(path.join(resDir, 'tokens.css'), path.join(destDir, 'styles', 'tokens.css'));
  fs.copyFileSync(path.join(resDir, 'shell.css'), path.join(destDir, 'styles', 'shell.css'));
  fs.copyFileSync(path.join(resDir, 'app.css'), path.join(destDir, 'styles', 'app.css'));
  fs.copyFileSync(path.join(resDir, 'motion.js'), path.join(destDir, 'js', 'motion.js'));
  fs.copyFileSync(path.join(resDir, 'offline.html'), path.join(destDir, 'offline.html'));
  copyDir(path.join(resDir, 'icons'), path.join(destDir, 'icons'));

  const manifest = JSON.parse(fs.readFileSync(path.join(resDir, 'manifest.webmanifest'), 'utf8'));
  manifest.name = opts.name;
  manifest.short_name = opts.name.slice(0, 12);
  fs.writeFileSync(path.join(destDir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  const sw = fs.readFileSync(path.join(resDir, 'sw-template.js'), 'utf8')
    .replace(/const CACHE_PREFIX = '[^']+';/, `const CACHE_PREFIX = '${cachePrefix}';`);
  fs.writeFileSync(path.join(destDir, 'sw.js'), sw, 'utf8');

  fs.writeFileSync(path.join(destDir, 'index.html'), buildHtml('multi'), 'utf8');
}

if (opts.mode === 'multi') {
  writeMulti(targetDir);
  console.log(`Scaffolded multi-file PWA at ${targetDir} (theme key: ${themeKey}, cache prefix: ${cachePrefix})`);
} else if (opts.mode === 'single') {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'adel-single-'));
  try {
    writeMulti(tmpDir);
    fs.mkdirSync(targetDir, { recursive: true });
    const outFile = path.join(targetDir, 'index.html');
    execFileSync(
      process.execPath,
      [path.join(__dirname, 'bundle-single-file.mjs'), path.join(tmpDir, 'index.html'), outFile, '--no-sw'],
      { stdio: 'inherit' }
    );
    console.log(`Scaffolded single-file app at ${outFile} (theme key: ${themeKey})`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
} else if (opts.mode === 'react') {
  fs.mkdirSync(path.join(targetDir, 'src', 'styles'), { recursive: true });
  fs.mkdirSync(path.join(targetDir, 'src', 'components'), { recursive: true });
  fs.mkdirSync(path.join(targetDir, 'src', 'hooks'), { recursive: true });
  fs.copyFileSync(path.join(resDir, 'tokens.css'), path.join(targetDir, 'src', 'styles', 'tokens.css'));
  fs.copyFileSync(path.join(resDir, 'shell.css'), path.join(targetDir, 'src', 'styles', 'shell.css'));
  fs.copyFileSync(path.join(resDir, 'app.css'), path.join(targetDir, 'src', 'styles', 'app.css'));

  const reactDoc = fs.readFileSync(path.join(repoRoot, 'references', 'react.md'), 'utf8');
  const codeBlocks = [...reactDoc.matchAll(/```jsx\r?\n([\s\S]*?)```/g)].map((m) => m[1]);
  if (codeBlocks[0]) {
    fs.writeFileSync(
      path.join(targetDir, 'src', 'hooks', 'useTheme.js'),
      codeBlocks[0].replace(/'adel_app_theme'/g, `'${themeKey}'`),
      'utf8'
    );
  }
  if (codeBlocks[1]) {
    fs.writeFileSync(path.join(targetDir, 'src', 'components', 'SegmentedControl.jsx'), codeBlocks[1], 'utf8');
  }
  if (codeBlocks[2]) {
    fs.writeFileSync(path.join(targetDir, 'src', 'components', 'AppShell.jsx'), codeBlocks[2], 'utf8');
  }

  const reactIndex = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="color-scheme" content="light dark" />
  <meta name="theme-color" content="#F2F2F7" />
  <title>${safeHtmlName}</title>
  <script>
${themeInitRaw.trim().split('\n').map((l) => '    ' + l).join('\n')}
  </script>
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(targetDir, 'index.html'), reactIndex, 'utf8');
  console.log(`Scaffolded React shell files at ${targetDir} (theme key: ${themeKey})`);
}
