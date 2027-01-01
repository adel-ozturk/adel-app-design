/**
 * Zero-dependency first-letter SVG & anti-aliased RGBA PNG icon generator.
 * Uses only Node built-ins (node:fs, node:path, node:zlib).
 */

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const BG_HEX = '#0071ec';
const BG_RGB = [0x00, 0x71, 0xec];
const FONT_STACK = "-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, Arial, sans-serif";

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function appInitial(name, slug) {
  const m = String(name || '').match(/[\p{L}\p{N}]/u);
  if (m) return m[0].toLocaleUpperCase('de-DE');
  const s = String(slug || '').match(/[a-z0-9]/i);
  return s ? s[0].toUpperCase() : 'A';
}

export function renderIconSvg(initial) {
  const ch = escapeXml(String(initial || 'A'));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" fill="none">
  <rect width="512" height="512" rx="112" fill="${BG_HEX}" />
  <text x="256" y="256" fill="#ffffff" font-family="${FONT_STACK}" font-size="292" font-weight="700" text-anchor="middle" dominant-baseline="central">${ch}</text>
</svg>
`;
}

export function renderBrandMarkSvg(initial) {
  const ch = escapeXml(String(initial || 'A'));
  return `<svg class="brand-svg" viewBox="0 0 36 36" fill="none">
            <rect width="36" height="36" rx="10" fill="var(--accent-fill)" />
            <text x="18" y="18.5" fill="#fff" font-family="${FONT_STACK}" font-size="20" font-weight="700" text-anchor="middle" dominant-baseline="central">${ch}</text>
          </svg>`;
}

// ---------- Vector Glyph Strokes (normalized box: x in [-0.75, 0.75], y in [-1, 1]) ----------
const seg = (x1, y1, x2, y2) => ({ t: 's', x1, y1, x2, y2 });
const dot = (cx, cy, r = 0.145) => ({ t: 'd', cx, cy, r });
function arc(cx, cy, rx, ry, deg0, deg1, steps = 28) {
  const out = [];
  for (let i = 0; i < steps; i++) {
    const a0 = ((deg0 + ((deg1 - deg0) * i) / steps) * Math.PI) / 180;
    const a1 = ((deg0 + ((deg1 - deg0) * (i + 1)) / steps) * Math.PI) / 180;
    out.push(seg(cx + Math.cos(a0) * rx, cy + Math.sin(a0) * ry, cx + Math.cos(a1) * rx, cy + Math.sin(a1) * ry));
  }
  return out;
}

const GLYPHS = {
  A: [seg(-0.68, 0.92, 0, -0.92), seg(0, -0.92, 0.68, 0.92), seg(-0.42, 0.30, 0.42, 0.30)],
  B: [
    seg(-0.52, -0.92, -0.52, 0.92),
    seg(-0.52, -0.92, 0.12, -0.92), ...arc(0.12, -0.49, 0.43, 0.43, -90, 90), seg(0.12, -0.06, -0.52, -0.06),
    seg(-0.52, -0.06, 0.18, -0.06), ...arc(0.18, 0.43, 0.49, 0.49, -90, 90), seg(0.18, 0.92, -0.52, 0.92)
  ],
  C: [...arc(0.06, 0, 0.66, 0.92, 42, 318, 40)],
  D: [seg(-0.54, -0.92, -0.54, 0.92), seg(-0.54, -0.92, -0.06, -0.92), ...arc(-0.06, 0, 0.68, 0.92, -90, 90, 36), seg(-0.06, 0.92, -0.54, 0.92)],
  E: [seg(-0.50, -0.92, -0.50, 0.92), seg(-0.50, -0.92, 0.56, -0.92), seg(-0.50, -0.02, 0.40, -0.02), seg(-0.50, 0.92, 0.58, 0.92)],
  F: [seg(-0.48, -0.92, -0.48, 0.92), seg(-0.48, -0.92, 0.54, -0.92), seg(-0.48, 0.00, 0.36, 0.00)],
  G: [...arc(0.04, 0, 0.66, 0.92, 32, 324, 40), seg(0.70, 0.08, 0.14, 0.08), seg(0.70, 0.08, 0.70, 0.54)],
  H: [seg(-0.56, -0.92, -0.56, 0.92), seg(0.56, -0.92, 0.56, 0.92), seg(-0.56, -0.02, 0.56, -0.02)],
  I: [seg(0, -0.92, 0, 0.92), seg(-0.28, -0.92, 0.28, -0.92), seg(-0.28, 0.92, 0.28, 0.92)],
  J: [seg(0.32, -0.92, 0.32, 0.44), ...arc(-0.06, 0.44, 0.38, 0.48, 0, 165, 24)],
  K: [seg(-0.52, -0.92, -0.52, 0.92), seg(0.54, -0.92, -0.48, 0.06), seg(-0.14, -0.26, 0.58, 0.92)],
  L: [seg(-0.46, -0.92, -0.46, 0.92), seg(-0.46, 0.92, 0.54, 0.92)],
  M: [seg(-0.70, 0.92, -0.70, -0.92), seg(-0.70, -0.92, 0, 0.30), seg(0, 0.30, 0.70, -0.92), seg(0.70, -0.92, 0.70, 0.92)],
  N: [seg(-0.56, 0.92, -0.56, -0.92), seg(-0.56, -0.92, 0.56, 0.92), seg(0.56, 0.92, 0.56, -0.92)],
  O: [...arc(0, 0, 0.66, 0.92, 0, 360, 48)],
  P: [seg(-0.50, -0.92, -0.50, 0.92), seg(-0.50, -0.92, 0.14, -0.92), ...arc(0.14, -0.39, 0.48, 0.53, -90, 90), seg(0.14, 0.14, -0.50, 0.14)],
  Q: [...arc(0, -0.04, 0.66, 0.88, 0, 360, 48), seg(0.18, 0.42, 0.70, 0.96)],
  R: [
    seg(-0.52, -0.92, -0.52, 0.92),
    seg(-0.52, -0.92, 0.14, -0.92), ...arc(0.14, -0.41, 0.46, 0.51, -90, 90), seg(0.14, 0.10, -0.52, 0.10),
    seg(0.06, 0.10, 0.60, 0.92)
  ],
  S: [...arc(0, -0.48, 0.54, 0.44, 150, 360 - 25, 24), seg(-0.46, -0.22, 0.46, 0.22), ...arc(0, 0.48, 0.56, 0.44, -25, 160, 24)],
  T: [seg(-0.66, -0.92, 0.66, -0.92), seg(0, -0.92, 0, 0.92)],
  U: [seg(-0.56, -0.92, -0.56, 0.34), ...arc(0, 0.34, 0.56, 0.58, 180, 0, 30), seg(0.56, 0.34, 0.56, -0.92)],
  V: [seg(-0.66, -0.92, 0, 0.92), seg(0, 0.92, 0.66, -0.92)],
  W: [seg(-0.76, -0.92, -0.42, 0.92), seg(-0.42, 0.92, 0, -0.34), seg(0, -0.34, 0.42, 0.92), seg(0.42, 0.92, 0.76, -0.92)],
  X: [seg(-0.60, -0.92, 0.60, 0.92), seg(0.60, -0.92, -0.60, 0.92)],
  Y: [seg(-0.62, -0.92, 0, 0.04), seg(0.62, -0.92, 0, 0.04), seg(0, 0.04, 0, 0.92)],
  Z: [seg(-0.58, -0.92, 0.58, -0.92), seg(0.58, -0.92, -0.58, 0.92), seg(-0.58, 0.92, 0.58, 0.92)],
  '0': [...arc(0, 0, 0.58, 0.92, 0, 360, 44), seg(-0.34, 0.54, 0.34, -0.54)],
  '1': [seg(-0.30, -0.54, 0.08, -0.92), seg(0.08, -0.92, 0.08, 0.92), seg(-0.34, 0.92, 0.42, 0.92)],
  '2': [...arc(0, -0.44, 0.50, 0.48, 200, 390, 24), seg(0.44, -0.20, -0.52, 0.92), seg(-0.52, 0.92, 0.54, 0.92)],
  '3': [...arc(-0.02, -0.48, 0.48, 0.44, 210, 450, 24), seg(-0.14, -0.04, 0.04, -0.04), ...arc(0, 0.44, 0.52, 0.48, -90, 155, 24)],
  '4': [seg(0.28, 0.92, 0.28, -0.92), seg(0.28, -0.92, -0.58, 0.36), seg(-0.58, 0.36, 0.58, 0.36)],
  '5': [seg(0.46, -0.92, -0.42, -0.92), seg(-0.42, -0.92, -0.48, -0.08), seg(-0.48, -0.08, 0.04, -0.08), ...arc(0.04, 0.42, 0.50, 0.50, -100, 150, 26)],
  '6': [...arc(0.04, 0.0, 0.56, 0.92, 180, 315, 20), seg(-0.52, 0.0, -0.52, 0.38), ...arc(0.02, 0.36, 0.54, 0.56, 0, 360, 32)],
  '7': [seg(-0.56, -0.92, 0.56, -0.92), seg(0.56, -0.92, -0.18, 0.92)],
  '8': [...arc(0, -0.47, 0.46, 0.45, 0, 360, 32), ...arc(0, 0.44, 0.54, 0.48, 0, 360, 34)],
  '9': [...arc(-0.02, -0.36, 0.54, 0.56, 0, 360, 32), seg(0.52, -0.36, 0.52, 0.02), ...arc(-0.04, 0.02, 0.56, 0.90, 0, 130, 20)],
  'Ä': [seg(-0.62, 0.94, 0, -0.58), seg(0, -0.58, 0.62, 0.94), seg(-0.38, 0.40, 0.38, 0.40), dot(-0.28, -0.92), dot(0.28, -0.92)],
  'Ö': [...arc(0, 0.16, 0.60, 0.78, 0, 360, 44), dot(-0.28, -0.92), dot(0.28, -0.92)],
  'Ü': [seg(-0.52, -0.54, -0.52, 0.42), ...arc(0, 0.42, 0.52, 0.52, 180, 0, 28), seg(0.52, 0.42, 0.52, -0.54), dot(-0.28, -0.92), dot(0.28, -0.92)]
};

function pickPngGlyph(initial, slugFallback) {
  const up = String(initial || '').toLocaleUpperCase('de-DE');
  if (GLYPHS[up]) return GLYPHS[up];
  const m = String(slugFallback || '').match(/[a-z0-9]/i);
  if (m && GLYPHS[m[0].toUpperCase()]) return GLYPHS[m[0].toUpperCase()];
  return GLYPHS.A;
}

// ---------- Pure-JS PNG encoder (CRC32 + zlib.deflateSync) ----------
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePngRgba(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter None
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

function distToSeg(px, py, s) {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return Math.hypot(px - s.x1, py - s.y1);
  const t = Math.max(0, Math.min(1, ((px - s.x1) * dx + (py - s.y1) * dy) / len2));
  return Math.hypot(px - (s.x1 + t * dx), py - (s.y1 + t * dy));
}

function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function renderIconPng(size, glyph, { maskable = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const half = size * 0.5;
  const cornerR = size * (112 / 512);
  const inner = half - cornerR;

  // Glyph half-height in pixels & half-stroke width in normalized units
  const glyphScale = maskable ? size * 0.195 : size * 0.255;
  const halfStroke = maskable ? 0.165 : 0.155;
  const aa = 1.1 / glyphScale;

  for (let y = 0; y < size; y++) {
    const py = y + 0.5;
    const ny = (py - half) / glyphScale;
    const qy = Math.abs(py - half) - inner;

    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      let bgAlpha = 1;
      if (!maskable) {
        const qx = Math.abs(px - half) - inner;
        const ox = Math.max(qx, 0);
        const oy = Math.max(qy, 0);
        const sdRect = Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - cornerR;
        bgAlpha = clamp01(0.5 - sdRect);
      }

      const idx = (y * size + x) * 4;
      if (bgAlpha <= 0) continue;

      let fgAlpha = 0;
      const nx = (px - half) / glyphScale;
      // Fast bounding box cull around normalized glyph space
      if (Math.abs(nx) <= 1.08 && Math.abs(ny) <= 1.24) {
        let minD = 99;
        for (let i = 0; i < glyph.length; i++) {
          const g = glyph[i];
          const d = g.t === 'd' ? Math.hypot(nx - g.cx, ny - g.cy) - g.r : distToSeg(nx, ny, g) - halfStroke;
          if (d < minD) minD = d;
        }
        fgAlpha = clamp01(0.5 - minD / aa);
      }

      const invFg = 1 - fgAlpha;
      rgba[idx] = Math.round(BG_RGB[0] * invFg + 255 * fgAlpha);
      rgba[idx + 1] = Math.round(BG_RGB[1] * invFg + 255 * fgAlpha);
      rgba[idx + 2] = Math.round(BG_RGB[2] * invFg + 255 * fgAlpha);
      rgba[idx + 3] = Math.round(255 * bgAlpha);
    }
  }

  return encodePngRgba(size, size, rgba);
}

export function writeAppIcons(iconsDir, initial, slugFallback) {
  fs.mkdirSync(iconsDir, { recursive: true });
  const glyph = pickPngGlyph(initial, slugFallback);
  fs.writeFileSync(path.join(iconsDir, 'icon.svg'), renderIconSvg(initial), 'utf8');
  fs.writeFileSync(path.join(iconsDir, 'icon-192.png'), renderIconPng(192, glyph));
  fs.writeFileSync(path.join(iconsDir, 'icon-512.png'), renderIconPng(512, glyph));
  fs.writeFileSync(path.join(iconsDir, 'icon-maskable-512.png'), renderIconPng(512, glyph, { maskable: true }));
}
