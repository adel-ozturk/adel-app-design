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
import { appInitial, renderBrandMarkSvg, writeAppIcons } from './_icons.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const resDir = path.join(repoRoot, 'resources');

function parseArgs(argv) {
  const out = { target: '', name: 'Adel App', mode: 'multi', slug: '', force: false, skipExisting: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--name' && argv[i + 1]) out.name = argv[++i];
    else if (a === '--mode' && argv[i + 1]) out.mode = argv[++i];
    else if (a === '--slug' && argv[i + 1]) out.slug = argv[++i];
    else if (a === '--force') out.force = true;
    else if (a === '--skip-existing') out.skipExisting = true;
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

const LETTERS = { ä: 'ae', ö: 'oe', ü: 'ue', ß: 'ss', ı: 'i', ø: 'o', æ: 'ae', ł: 'l', đ: 'd' };
function slugify(text) {
  return String(text)
    .toLowerCase()
    .replace(/[äöüßıøæłđ]/g, (c) => LETTERS[c])
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
const slug = slugify(opts.slug || opts.name);
if (!slug) {
  // A shared fallback slug would give two apps the same theme key and cache.
  console.error(`Cannot build a slug from "${opts.slug || opts.name}". Pass one with --slug my-app.`);
  process.exit(1);
}
const themeKey = `${slug.replace(/-/g, '_')}_theme`;
const cachePrefix = `${slug}::`;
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
const initial = appInitial(opts.name, slug);

const themeInitRaw = fs.readFileSync(path.join(resDir, 'theme-init.js'), 'utf8')
  .replace(/var STORAGE_KEY = '[^']+';/, () => `var STORAGE_KEY = '${themeKey}';`);

function listFiles(dir, base = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = path.join(base, entry.name);
    return entry.isDirectory() ? listFiles(path.join(dir, entry.name), rel) : [rel];
  });
}

// Everything is built in a temp folder first, so a conflict never leaves a half-written project.
function commitFiles(stageDir, destDir) {
  const files = listFiles(stageDir);
  const conflicts = files.filter((rel) => fs.existsSync(path.join(destDir, rel)));
  if (conflicts.length && !opts.force && !opts.skipExisting) {
    console.error(`Nothing was written. ${conflicts.length} file(s) already exist in ${destDir}:`);
    for (const rel of conflicts) console.error(`  ${rel}`);
    console.error('Use --skip-existing to add only the missing files, or --force to overwrite.');
    return false;
  }
  for (const rel of files) {
    if (opts.skipExisting && !opts.force && conflicts.includes(rel)) continue;
    fs.mkdirSync(path.dirname(path.join(destDir, rel)), { recursive: true });
    fs.copyFileSync(path.join(stageDir, rel), path.join(destDir, rel));
  }
  if (conflicts.length && !opts.force) console.log(`Kept ${conflicts.length} existing file(s): ${conflicts.join(', ')}`);
  return true;
}

function shortName(name) {
  if (name.length <= 12) return name;
  const words = name.split(/\s+/);
  let out = words[0];
  for (const w of words.slice(1)) {
    if ((out + ' ' + w).length > 12) break;
    out += ' ' + w;
  }
  return out.slice(0, 12);
}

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
  html = html.replace(/<svg class="brand-svg"[\s\S]*?<\/svg>/, () => renderBrandMarkSvg(initial));
  // Inject single-source theme-init.js
  html = html.replace(
    /<!-- Inlined from resources\/theme-init\.js[\s\S]*?<\/script>/,
    () => `<!-- Theme init (from resources/theme-init.js) -->\n  <script>\n${themeInitRaw.trim().split('\n').map((l) => '    ' + l).join('\n')}\n  </script>`
  );
  html = html.replace(/storageKey:\s*'adel_app_theme'/, () => `storageKey: '${themeKey}'`);
  html = html.replace(/stateKey:\s*'adel_app_state'/, () => `stateKey: '${themeKey.replace(/_theme$/, '_state')}'`);
  // Rewrite flat template paths to multi-file layout
  html = html
    .replace(/href="tokens\.css"/, 'href="styles/tokens.css"')
    .replace(/href="shell\.css"/, 'href="styles/shell.css"')
    .replace(/href="app\.css"/, 'href="styles/app.css"')
    .replace(/src="motion\.js"/, 'src="js/motion.js"')
    .replace(/src="backup\.js"/, 'src="js/backup.js"');

  if (mode === 'multi') {
    html = html.replace(/\/\* sw:start[^\n]*\n([\s\S]*?)\n\s*sw:end \*\//, '/* sw:start */\n$1\n      /* sw:end */');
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
  fs.copyFileSync(path.join(resDir, 'backup.js'), path.join(destDir, 'js', 'backup.js'));
  fs.copyFileSync(path.join(resDir, 'offline.html'), path.join(destDir, 'offline.html'));
  writeAppIcons(path.join(destDir, 'icons'), initial, slug);

  const manifest = JSON.parse(fs.readFileSync(path.join(resDir, 'manifest.webmanifest'), 'utf8'));
  manifest.name = opts.name;
  manifest.id = `./?app=${slug}`;
  manifest.short_name = shortName(opts.name);
  fs.writeFileSync(path.join(destDir, 'manifest.webmanifest'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');

  const sw = fs.readFileSync(path.join(resDir, 'sw-template.js'), 'utf8')
    .replace(/const CACHE_PREFIX = '[^']+';/, () => `const CACHE_PREFIX = '${cachePrefix}';`)
    .replace(/const LEGACY_CACHE = '[^']+';/, () => `const LEGACY_CACHE = '${slug}-v1';`);
  fs.writeFileSync(path.join(destDir, 'sw.js'), sw, 'utf8');

  fs.writeFileSync(path.join(destDir, 'index.html'), buildHtml('multi'), 'utf8');
}

function writeReact(destDir) {
  copyDir(path.join(resDir, 'react'), destDir);
  fs.mkdirSync(path.join(destDir, 'src', 'styles'), { recursive: true });
  for (const file of ['tokens.css', 'shell.css', 'app.css']) {
    fs.copyFileSync(path.join(resDir, file), path.join(destDir, 'src', 'styles', file));
  }
  writeAppIcons(path.join(destDir, 'public', 'icons'), initial, slug);
  const edit = (rel, fn) => {
    const file = path.join(destDir, rel);
    fs.writeFileSync(file, fn(fs.readFileSync(file, 'utf8')), 'utf8');
  };
  const themeInit = themeInitRaw.trim().split('\n').map((l) => '    ' + l).join('\n');
  edit('index.html', (t) => t.replace('__APP_NAME__', () => safeHtmlName).replace('    /* __THEME_INIT__ */', () => themeInit));
  edit('package.json', (t) => t.replace('__APP_SLUG__', () => slug));
  edit('src/App.jsx', (t) => t.replace("'__APP_NAME__'", () => JSON.stringify(opts.name)).replace('__THEME_KEY__', () => themeKey));
}

const stageDir = fs.mkdtempSync(path.join(os.tmpdir(), 'adel-app-'));
const run = (script, ...args) => execFileSync(process.execPath, [path.join(__dirname, script), ...args], { stdio: 'pipe' });
let ok = false;
try {
  if (opts.mode === 'multi') {
    writeMulti(stageDir);
    run('sync-precache.mjs', stageDir);
  } else if (opts.mode === 'single') {
    // Editable sources live in src/. index.html is the built, shareable file.
    const src = path.join(stageDir, 'src');
    writeMulti(src);
    for (const rel of ['sw.js', 'offline.html', 'manifest.webmanifest']) fs.rmSync(path.join(src, rel));
    run('bundle-single-file.mjs', path.join(src, 'index.html'), path.join(stageDir, 'index.html'), '--no-sw');
  } else {
    writeReact(stageDir);
  }
  ok = commitFiles(stageDir, targetDir);
} finally {
  fs.rmSync(stageDir, { recursive: true, force: true });
}
if (!ok) process.exit(1);
console.log(`Scaffolded ${opts.mode} app at ${targetDir} (theme key: ${themeKey}, cache prefix: ${cachePrefix})`);
