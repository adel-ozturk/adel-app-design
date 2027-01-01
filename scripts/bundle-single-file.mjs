#!/usr/bin/env node
/**
 * Bundle a multi-file Adel App Design System HTML page into one self-contained
 * shareable HTML file (inlines local <link rel="stylesheet"> and <script src>).
 *
 * Usage:
 *   node scripts/bundle-single-file.mjs <input.html> <output.html> [--no-sw]
 */

import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const noSw = args.includes('--no-sw');
const positional = args.filter((a) => !a.startsWith('--'));

if (positional.length < 2) {
  console.error('Usage: node scripts/bundle-single-file.mjs <input.html> <output.html> [--no-sw]');
  process.exit(1);
}

const inputPath = path.resolve(process.cwd(), positional[0]);
const outputPath = path.resolve(process.cwd(), positional[1]);
const inputDir = path.dirname(inputPath);

let html = fs.readFileSync(inputPath, 'utf8');

function isLocalRef(ref) {
  return Boolean(ref) && !/^(https?:|data:|blob:|\/\/)/i.test(ref);
}

// Inline local stylesheets in order
html = html.replace(
  /<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*\/?>/gi,
  (match, href) => {
    if (!isLocalRef(href)) return match;
    const cssPath = path.resolve(inputDir, href);
    if (!fs.existsSync(cssPath)) return match;
    const css = fs.readFileSync(cssPath, 'utf8').replace(/<\/style/gi, '<\\/style');
    return `<style data-inlined="${href}">\n${css}\n</style>`;
  }
);

// Inline local scripts in order
html = html.replace(
  /<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi,
  (match, src) => {
    if (!isLocalRef(src)) return match;
    const jsPath = path.resolve(inputDir, src);
    if (!fs.existsSync(jsPath)) return match;
    const js = fs.readFileSync(jsPath, 'utf8').replace(/<\/script/gi, '<\\/script');
    return `<script data-inlined="${src}">\n${js}\n</script>`;
  }
);

if (noSw) {
  html = html.replace(/<link\b[^>]*rel=["']manifest["'][^>]*\/?>\s*/gi, '');
  html = html.replace(/navigator\.serviceWorker\.register\([^)]*\);?/g, '/* SW disabled for single-file build */');
}

// Remove relative icon links if the single file will be moved away from its folder
html = html.replace(
  /<link\b[^>]*rel=["']icon["'][^>]*href=["']([^"']+)["'][^>]*\/?>/gi,
  (match, href) => {
    if (!isLocalRef(href)) return match;
    const iconPath = path.resolve(inputDir, href);
    if (!fs.existsSync(iconPath)) return '';
    if (href.toLowerCase().endsWith('.svg')) {
      const svg = fs.readFileSync(iconPath, 'utf8');
      return `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,${encodeURIComponent(svg)}" />`;
    }
    return match;
  }
);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, html, 'utf8');
console.log(`Bundled single file: ${outputPath}`);
