#!/usr/bin/env node
/**
 * WCAG AA Contrast Checker for Adel App Design System
 * Parses light-dark(...) and static color tokens from a tokens.css file,
 * composites translucent foregrounds/backgrounds accurately, and asserts
 * >= 4.5:1 for text and >= 3.0:1 for non-text UI controls across Light & Dark.
 *
 * Usage:
 *   node scripts/check-contrast.mjs
 *   node scripts/check-contrast.mjs path/to/app/styles/tokens.css
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const tokensPath = process.argv[2]
  ? path.resolve(process.cwd(), process.argv[2])
  : path.resolve(__dirname, '../resources/tokens.css');

if (!fs.existsSync(tokensPath)) {
  console.error(`tokens.css not found: ${tokensPath}`);
  process.exit(1);
}

const css = fs.readFileSync(tokensPath, 'utf8');

// Extract only the primary :root { ... } block (before media queries)
const rootMatch = css.match(/:root\s*\{([\s\S]*?)\n\}/);
if (!rootMatch) {
  console.error(`Could not find :root block in ${tokensPath}`);
  process.exit(1);
}

const rawTokens = new Map();
const declRe = /(--[a-z0-9-]+)\s*:\s*([^;]+);/gi;
for (const m of rootMatch[1].matchAll(declRe)) {
  rawTokens.set(m[1].trim(), m[2].trim());
}

function splitTopLevelComma(str) {
  let depth = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) {
      return [str.slice(0, i).trim(), str.slice(i + 1).trim()];
    }
  }
  return null;
}

function resolveToken(name, mode) {
  const val = rawTokens.get(name);
  if (!val) throw new Error(`Unknown token: ${name}`);
  if (val.startsWith('light-dark(') && val.endsWith(')')) {
    const inner = val.slice('light-dark('.length, -1);
    const parts = splitTopLevelComma(inner);
    if (!parts) throw new Error(`Malformed light-dark() for ${name}: ${val}`);
    return mode === 'dark' ? parts[1] : parts[0];
  }
  if (val.startsWith('var(')) {
    const ref = val.slice(4, -1).trim();
    return resolveToken(ref, mode);
  }
  return val;
}

function parseColor(str) {
  const s = str.trim().toLowerCase();
  if (s.startsWith('#')) {
    let hex = s.slice(1);
    if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }
  const m = s.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/);
  if (m) {
    return {
      r: Number(m[1]),
      g: Number(m[2]),
      b: Number(m[3]),
      a: m[4] === undefined ? 1 : Number(m[4]),
    };
  }
  throw new Error(`Unsupported color format: ${str}`);
}

function composite(fg, bg) {
  const a = fg.a;
  return {
    r: fg.r * a + bg.r * (1 - a),
    g: fg.g * a + bg.g * (1 - a),
    b: fg.b * a + bg.b * (1 - a),
    a: 1,
  };
}

function relativeLuminance({ r, g, b }) {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

function contrastRatio(c1, c2) {
  const l1 = relativeLuminance(c1);
  const l2 = relativeLuminance(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function resolveLayers(layers, mode) {
  return layers.reduce((acc, token) => {
    const c = parseColor(token.startsWith('--') ? resolveToken(token, mode) : token);
    return acc ? composite(c, acc) : c;
  }, null);
}

const checks = [
  // Core text (>= 4.5:1)
  { label: 'Primary label on cell', fg: ['--label'], bg: ['--bg-cell'], min: 4.5 },
  { label: 'Primary label on well (bg-2)', fg: ['--label'], bg: ['--bg-2'], min: 4.5 },
  { label: 'Secondary label on cell', fg: ['--label-2'], bg: ['--bg-cell'], min: 4.5 },
  { label: 'Secondary label on well (bg-2)', fg: ['--label-2'], bg: ['--bg-2'], min: 4.5 },
  { label: 'Secondary label on grouped canvas', fg: ['--label-2'], bg: ['--bg-grouped'], min: 4.5 },
  { label: 'Neutral badge on cell', fg: ['--label-2'], bg: ['--bg-cell', '--fill-2'], min: 4.5 },
  { label: 'Neutral badge in well (bg-2)', fg: ['--label-2'], bg: ['--bg-2', '--fill-2'], min: 4.5 },
  { label: 'Neutral badge on grouped canvas', fg: ['--label-2'], bg: ['--bg-grouped', '--fill-2'], min: 4.5 },
  { label: 'Placeholder in input on cell', fg: ['--placeholder'], bg: ['--bg-cell'], min: 4.5 },

  // Interactive & Button Variants (including hover & nested contexts)
  { label: 'Primary button fill vs white ink', fg: ['--accent-ink'], bg: ['--accent-fill'], min: 4.5 },
  { label: 'Primary button hover vs white ink', fg: ['--accent-ink'], bg: ['--accent-hover'], min: 4.5 },
  { label: 'Destructive button fill vs white ink', fg: ['--accent-ink'], bg: ['--bad-fill'], min: 4.5 },
  { label: 'Destructive button hover vs white ink', fg: ['--accent-ink'], bg: ['--bad-hover'], min: 4.5 },
  { label: 'OK button hover', fg: ['--ok-text'], bg: ['--bg-cell', '--ok-bg-hover'], min: 4.5 },
  { label: 'Soft danger button hover', fg: ['--bad-text'], bg: ['--bg-cell', '--bad-bg-hover'], min: 4.5 },
  { label: 'Accent text on cell', fg: ['--accent-text'], bg: ['--bg-cell'], min: 4.5 },
  { label: 'Accent text on accent-soft (composited on cell)', fg: ['--accent-text'], bg: ['--bg-cell', '--accent-soft'], min: 4.5 },
  { label: 'Accent text on fill-2 (secondary btn)', fg: ['--accent-text'], bg: ['--bg-cell', '--fill-2'], min: 4.5 },
  { label: 'Accent text on secondary btn inside well', fg: ['--accent-text'], bg: ['--bg-2', '--fill-2'], min: 4.5 },
  { label: 'Accent text on secondary btn inside well (hover)', fg: ['--accent-text'], bg: ['--bg-2', '--fill'], min: 4.5 },
  { label: 'Accent text on secondary btn inside inline-confirm', fg: ['--accent-text'], bg: ['--bg-cell', '--warn-bg', '--fill-2'], min: 4.5 },

  // Semantic Callouts & Toasts (composited over --bg-cell)
  { label: 'OK text on ok-bg (toast/badge)', fg: ['--ok-text'], bg: ['--bg-cell', '--ok-bg'], min: 4.5 },
  { label: 'Warn text on warn-bg (toast/badge)', fg: ['--warn-text'], bg: ['--bg-cell', '--warn-bg'], min: 4.5 },
  { label: 'Bad text on bad-bg (toast/badge)', fg: ['--bad-text'], bg: ['--bg-cell', '--bad-bg'], min: 4.5 },

  // Code surface
  { label: 'Code text on code-bg', fg: ['--code-text'], bg: ['--code-bg'], min: 4.5 },
  { label: 'Code muted on code-bg', fg: ['--code-muted'], bg: ['--code-bg'], min: 4.5 },
  { label: 'Code active line number on active bg', fg: ['--code-active-ln'], bg: ['--code-bg', '--code-active-bg'], min: 4.5 },

  // Non-text focus & UI controls (>= 3:1 WCAG 1.4.11)
  { label: 'Focus ring accent vs cell', fg: ['--accent'], bg: ['--bg-cell'], min: 3.0 },
  { label: 'Focus ring accent vs grouped', fg: ['--accent'], bg: ['--bg-grouped'], min: 3.0 },
  { label: 'Switch On track vs cell', fg: ['--switch-on'], bg: ['--bg-cell'], min: 3.0 },
  { label: 'Switch On track vs well', fg: ['--switch-on'], bg: ['--bg-2'], min: 3.0 },
  { label: 'Switch On thumb vs track', fg: ['#ffffff'], bg: ['--switch-on'], min: 3.0 },
  { label: 'Switch Off track vs cell', fg: ['--switch-off'], bg: ['--bg-cell'], min: 3.0 },
  { label: 'Switch Off track vs well', fg: ['--switch-off'], bg: ['--bg-2'], min: 3.0 },
  { label: 'Switch Off thumb vs track', fg: ['#ffffff'], bg: ['--switch-off'], min: 3.0 },
  { label: 'Checkbox/radio border vs cell', fg: ['--control-border'], bg: ['--bg-cell'], min: 3.0 },
  { label: 'Checkbox/radio border vs well', fg: ['--control-border'], bg: ['--bg-2'], min: 3.0 },
  { label: 'Input border vs cell', fg: ['--input-border'], bg: ['--bg-cell'], min: 3.0 },
  { label: 'Input border vs well', fg: ['--input-border'], bg: ['--bg-2'], min: 3.0 },
];

console.log(`Checking contrast for: ${tokensPath}`);
let failed = 0;
for (const mode of ['light', 'dark']) {
  console.log(`\n=== ${mode.toUpperCase()} THEME ===`);
  for (const c of checks) {
    // Allow optional newer tokens in older custom token files only if explicitly absent? No, report missing as fail.
    const bgColor = resolveLayers(c.bg, mode);
    const fgRaw = parseColor(c.fg[0].startsWith('--') ? resolveToken(c.fg[0], mode) : c.fg[0]);
    const fgColor = composite(fgRaw, bgColor);
    const ratio = contrastRatio(fgColor, bgColor);
    const ok = ratio >= c.min;
    if (!ok) failed++;
    const mark = ok ? 'PASS' : 'FAIL';
    console.log(`  [${mark}] ${ratio.toFixed(2)}:1 (min ${c.min}:1)  ${c.label}`);
  }
}

console.log('');
if (failed > 0) {
  console.error(`Contrast check FAILED: ${failed} pair(s) below WCAG threshold.`);
  process.exit(1);
}
console.log(`All ${checks.length * 2} contrast checks PASSED.`);
