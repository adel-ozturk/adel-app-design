#!/usr/bin/env node
/**
 * Bundle a multi-file page into one self-contained HTML file.
 * Inlines local stylesheets, scripts, images and CSS url() files.
 * Exits with code 1 and writes nothing if the result would be incomplete.
 *
 * Usage:
 *   node scripts/bundle-single-file.mjs <input.html> <output.html> [--no-sw]
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const noSw = args.includes('--no-sw');
const [input, output] = args.filter((a) => !a.startsWith('--'));
if (!input || !output) {
  console.error('Usage: node scripts/bundle-single-file.mjs <input.html> <output.html> [--no-sw]');
  process.exit(1);
}
const inputPath = path.resolve(process.cwd(), input);
const outputPath = path.resolve(process.cwd(), output);
const inputDir = path.dirname(inputPath);
const problems = [];

const MIME = {
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2'
};
const isLocal = (ref) => Boolean(ref) && !/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(ref);

function attrsOf(tag) {
  const out = {};
  const body = tag.replace(/^<[a-z]+/i, '').replace(/\/?>$/, '');
  for (const m of body.matchAll(/([^\s=/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)) {
    out[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return out;
}
function locate(ref, fromDir, where) {
  const file = path.resolve(fromDir, decodeURIComponent(ref.split(/[?#]/)[0]));
  if (fs.existsSync(file) && fs.statSync(file).isFile()) return file;
  problems.push(`${where}: file not found: ${ref}`);
  return null;
}
function dataUri(file) {
  const mime = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
  return `data:${mime};base64,${fs.readFileSync(file).toString('base64')}`;
}
function inlineCss(file) {
  const css = fs.readFileSync(file, 'utf8');
  const name = path.basename(file);
  if (/@import\s/i.test(css)) problems.push(`${name}: @import is not supported, merge the file first`);
  return css
    .replace(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/g, (match, a, b, c) => {
      const ref = a ?? b ?? c;
      if (!isLocal(ref)) return match;
      const found = locate(ref, path.dirname(file), name);
      return found ? `url("${dataUri(found)}")` : match;
    })
    .replace(/<\/style/gi, '<\\/style');
}

let html = fs.readFileSync(inputPath, 'utf8');

if (noSw) {
  html = html.replace(/\/\* sw:start[\s\S]*?sw:end \*\//g, '');
  html = html.replace(/<link\b[^>]*>\s*/gi, (tag) => (attrsOf(tag.trim()).rel === 'manifest' ? '' : tag));
  if (/serviceWorker\s*\.\s*register/.test(html)) {
    problems.push('A service worker is still registered. Wrap that code in /* sw:start */ ... /* sw:end */.');
  }
}

html = html.replace(/<link\b[^>]*>/gi, (tag) => {
  const a = attrsOf(tag);
  const rel = (a.rel || '').toLowerCase().split(/\s+/);
  if (!isLocal(a.href)) return tag;
  if (rel.includes('stylesheet')) {
    const file = locate(a.href, inputDir, 'stylesheet');
    if (!file) return tag;
    const media = a.media ? ` media="${a.media}"` : '';
    return `<style data-inlined="${a.href}"${media}>\n${inlineCss(file)}\n</style>`;
  }
  if (rel.includes('icon') || rel.includes('apple-touch-icon')) {
    const file = locate(a.href, inputDir, 'icon');
    return file ? tag.replace(a.href, () => dataUri(file)) : tag;
  }
  return tag;
});

html = html.replace(/<img\b[^>]*>/gi, (tag) => {
  const { src } = attrsOf(tag);
  if (!isLocal(src)) return tag;
  const file = locate(src, inputDir, 'image');
  return file ? tag.replace(src, () => dataUri(file)) : tag;
});

// A deferred script runs after parsing. Inline scripts ignore defer, so these move to the end of <body>.
const deferred = [];
html = html.replace(/<script\b[^>]*>\s*<\/script>/gi, (match) => {
  const a = attrsOf(match.slice(0, match.indexOf('>') + 1));
  if (!isLocal(a.src)) return match;
  const file = locate(a.src, inputDir, 'script');
  if (!file) return match;
  const js = fs.readFileSync(file, 'utf8').replace(/<\/script/gi, '<\\/script');
  const isModule = a.type === 'module';
  if (isModule && /(?:\bfrom\s*|\bimport\s*\(?\s*)["']\.{1,2}\//.test(js)) {
    problems.push(`${a.src}: imports other local files. Bundle the modules first, for example with esbuild.`);
  }
  const tag = `<script data-inlined="${a.src}"${isModule ? ' type="module"' : ''}>\n${js}\n</script>`;
  if ('defer' in a && !isModule) {
    deferred.push(tag);
    return '';
  }
  return tag;
});
if (deferred.length) {
  const end = html.toLowerCase().lastIndexOf('</body>');
  const at = end === -1 ? html.length : end;
  html = `${html.slice(0, at)}${deferred.join('\n')}\n${html.slice(at)}`;
}

if (problems.length) {
  console.error('Bundle FAILED, nothing was written:');
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}
fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, html, 'utf8');
console.log(`Bundled single file: ${outputPath} (${Math.round(Buffer.byteLength(html) / 1024)} KB)`);
