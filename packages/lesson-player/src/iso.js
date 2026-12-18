// Isometric drawing: grid -> screen projection and the SVG markup of every shape.
// Pure string builders, no DOM, so the same code runs in the browser and in `npm run check`.
// ponytail: the whole lucide set (~2,400 icons) ships in the bundle so a lesson can name any icon;
// switch to a build-time subset if load time ever matters.
import { icons } from 'lucide';

// ---- dark theme -------------------------------------------------------------
// The reference site keeps one light palette and remaps every colour for dark mode with the rule below:
// near-neutral and warm-grey colours flip their lightness, pale tints become deep tones of the same hue,
// mid tones stay. It reproduces all 66 of the site's dark CSS colours (checked in scripts/check.mjs).
const FIXED = { '#1d1b18': '#efe6d6', '#211e1b': '#ece2d0', '#34302b': '#ddd3c2', '#1c1a17': '#050403', '#6b5236': '#000000', '#5a4123': '#000000', '#3a2a14': '#000000' };
const FIXED_SVG = { '#ffffff': '#ffffff', '#e6ddd0': '#4d463c' }; // white sheen and highlights stay white on shapes
const long = (h) => { const t = h.slice(1).toLowerCase(); return `#${t.length === 3 ? [...t].map((c) => c + c).join('') : t}`; };
function toHsl(h) {
  const v = parseInt(h.slice(1), 16), r = ((v >> 16) & 255) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), c = max - min, l = (max + min) / 2;
  let hue = 0;
  if (c) hue = (max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4) * 60;
  return { h: hue < 0 ? hue + 360 : hue, s: c ? c / (1 - Math.abs(2 * l - 1)) : 0, l, c };
}
function fromHsl(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return `#${[r, g, b].map((v) => Math.round(clamp01(v + m) * 255).toString(16).padStart(2, '0')).join('')}`;
}
const memo = { css: new Map(), svg: new Map() };
/** The dark-theme version of a #rgb or #rrggbb colour. `svg` keeps white highlights on shapes white. */
export function darkColor(hex, where = 'css') {
  const k = long(hex);
  if (memo[where].has(k)) return memo[where].get(k);
  let out = (where === 'svg' && FIXED_SVG[k]) || FIXED[k];
  if (!out) {
    const { h, s, l, c } = toHsl(k);
    if (c < 0.045 || (c < 0.13 && h >= 12 && h <= 62)) {
      const flip = l >= 0.885 ? 0.118 + (l - 0.92) * 0.9 : 1 - l;
      out = fromHsl(c < 0.02 ? 34 : h, flip < 0.5 ? 0.13 : 0.12, Math.max(0.06, Math.min(0.93, flip)));
    } else out = l >= 0.66 ? fromHsl(h, Math.min(s, 0.5) * 0.6, 0.16 + (l - 0.66) * 0.55) : l >= 0.36 ? k : fromHsl(h, Math.min(s, 0.6), 0.8);
  }
  memo[where].set(k, out);
  return out;
}
// Translucent colours in style.css, as the reference site maps them (white glazes become a faint warm light,
// brown shadows become black). Others keep their alpha on the remapped colour.
const ALPHA = {
  '#503c230f': '#0000001c', '#503c2314': '#00000025', '#503c2359': '#000000a1', '#503c2373': '#000000cf',
  '#b2d491a6': '#68924085', '#b2d491cc': '#689240a3', '#fbf7f1eb': '#2e2923eb', '#fff0': '#fff0dc00', '#fff9': '#fff0dc09',
  '#fffc': '#fff0dc0c', '#ffffff47': '#fff0dc04', '#ffffff59': '#fff0dc05', '#ffffff8c': '#fff0dc08', '#ffffffa6': '#fff0dc0a',
};
/** The dark-theme version of any CSS hex colour, translucent ones included. */
export function darkCss(hex) {
  const k = hex.toLowerCase();
  if (ALPHA[k]) return ALPHA[k];
  if (k.length === 4 || k.length === 7) return darkColor(k);
  const t = k.length === 5 ? [...k.slice(1)].map((c) => c + c).join('') : k.slice(1);
  return darkColor(`#${t.slice(0, 6)}`) + t.slice(6);
}

/** Remap every 3- or 6-digit colour in an SVG string when the dark theme is on. Upper-case colours are kept as they are. */
export const tint = (svg, dark = false) => (!svg || !dark ? svg : svg.replace(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g, (m) => (/[A-F]/.test(m) ? m : darkColor(m, 'svg'))));

export const INK = '#211e1b';
const DROP = '#1c1a17';
export const r2 = (n) => Math.round(n * 100) / 100;
/** A unique id prefix. crypto.randomUUID exists only in secure contexts (https, localhost), not on plain-http hosts. */
let uidCount = 0;
export const uid = () => (globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${(++uidCount).toString(36)}-${Math.random().toString(36).slice(2, 10)}`);
export const clamp01 = (n) => Math.max(0, Math.min(1, n));

/** Grid (x, y, height in px) -> screen. One grid cell is a 28x14 diamond. */
export const P = (x, y, z = 0) => [r2(14 * (x + y)), r2(7 * (x - y) - z)];

export const COLORS = {
  orange: { top: ['#fee6cc', '#fcd4ad'], side: ['#f9c697', '#f3b47f'] },
  green: { top: ['#e2f2d7', '#d1e9c2'], side: ['#c3e1b2', '#b3d79f'] },
  blue: { top: ['#dfebf9', '#cde0f5'], side: ['#bcd3ef', '#a9c5e8'] },
  yellow: { top: ['#fff3d6', '#fee7b8'], side: ['#fcdb9c', '#f6cd82'] },
  purple: { top: ['#f2eaf9', '#e6dbf4'], side: ['#d9cbef', '#cbbae6'] },
  rose: { top: ['#fbe6e8', '#f6d2d6'], side: ['#f0bec5', '#e8aab3'] },
  teal: { top: ['#dff2ef', '#c9e8e3'], side: ['#b6ddd7', '#a1d1ca'] },
  gray: { top: ['#f2eee8', '#e7e1d9'], side: ['#dbd4cb', '#cec6bc'] },
  slab: { top: ['#f7f0e7', '#f0e7dc'], side: ['#ece2d5', '#e3d7c8'] },
};
export const NODE_COLORS = Object.keys(COLORS).filter((c) => c !== 'slab');

export const TONES = {
  paper: { bg: '#fbf6ef', fg: INK },
  red: { bg: '#f8d5cf', fg: '#8f2a22' },
  green: { bg: '#dcefd2', fg: '#24521c' },
  amber: { bg: '#fbe5bd', fg: '#6d4a0c' },
  violet: { bg: '#e7ddf5', fg: '#47306f' },
  gray: { bg: '#ebe5dc', fg: '#5f5850' },
};

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const chars = (s) => [...String(s).normalize('NFC')].length;
/** JetBrains Mono is monospace: every glyph is 0.6em wide, so text never has to be measured in the DOM. */
export const textW = (s, size) => chars(s) * size * 0.6;

const pascal = (n) => String(n).replace(/(^|-)([a-z0-9])/g, (_, __, c) => c.toUpperCase());
export const hasIcon = (n) => !!icons[pascal(n)];
export function icon(name, cx, cy, size, { stroke = 2, color = INK } = {}) {
  const node = icons[pascal(name)];
  if (!node) return '';
  const k = size / 24;
  const kids = node
    .map(([tag, a]) => `<${tag} ${Object.entries(a).map(([n, v]) => `${n}="${v}"`).join(' ')}/>`)
    .join('');
  return `<g${color === INK ? ' class="iso-icon"' : ''} transform="translate(${r2(cx - size / 2)} ${r2(cy - size / 2)}) scale(${k})" fill="none" stroke="${color}" stroke-width="${r2(stroke / k)}" stroke-linecap="round" stroke-linejoin="round">${kids}</g>`;
}

/** Closed polygon with rounded corners. `r` is one radius or one per corner. */
export function roundPoly(pts, r) {
  const n = pts.length;
  const rad = (i) => (Array.isArray(r) ? r[i] : r);
  const toward = (a, b, d) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, k = Math.min(d, len / 2) / len;
    return [a[0] + dx * k, a[1] + dy * k];
  };
  let d = '';
  for (let i = 0; i < n; i++) {
    const v = pts[i], a = toward(v, pts[(i - 1 + n) % n], rad(i)), b = toward(v, pts[(i + 1) % n], rad(i));
    d += `${i ? 'L' : 'M'}${r2(a[0])},${r2(a[1])} Q${r2(v[0])},${r2(v[1])} ${r2(b[0])},${r2(b[1])} `;
  }
  return d + 'Z';
}

/** Open polyline with rounded inner corners (links). */
export function roundLine(pts, r = 10) {
  let d = `M${r2(pts[0][0])},${r2(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
    const la = Math.hypot(bx - ax, by - ay), lc = Math.hypot(cx - bx, cy - by);
    if (la < 0.01 || lc < 0.01) continue;
    const k = Math.min(r, la / 2, lc / 2);
    d += ` L${r2(bx + ((ax - bx) / la) * k)},${r2(by + ((ay - by) / la) * k)} Q${r2(bx)},${r2(by)} ${r2(bx + ((cx - bx) / lc) * k)},${r2(by + ((cy - by) / lc) * k)}`;
  }
  const z = pts[pts.length - 1];
  return `${d} L${r2(z[0])},${r2(z[1])}`;
}

export function defs() {
  let g = '';
  for (const [name, c] of Object.entries(COLORS))
    g += `<linearGradient id="g-${name}-top" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${c.top[0]}"/><stop offset="1" stop-color="${c.top[1]}"/></linearGradient>
<linearGradient id="g-${name}-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.side[0]}"/><stop offset="1" stop-color="${c.side[1]}"/></linearGradient>`;
  return `${g}
<linearGradient id="cyl-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".35"/><stop offset=".55" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#4b2f6b" stop-opacity=".08"/></linearGradient>
<filter id="blur-sm" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
<filter id="blur-md" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="blur-lg" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6.5"/></filter>
<filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9"/></filter>
<marker id="arrow" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M1,1.2 L9,5 L1,8.8 Z" fill="${INK}" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/></marker>
<marker id="arrow-muted" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M1,1.2 L9,5 L1,8.8 Z" fill="#a59c90" stroke="#a59c90" stroke-width="1" stroke-linejoin="round"/></marker>
<pattern id="iso-grid" patternUnits="userSpaceOnUse" x="0" y="-7" width="28" height="14"><path d="M0 7 L14 0 L28 7 L14 14 Z" fill="none" stroke="#a8916f" stroke-opacity=".3" stroke-width=".8"/></pattern>`;
}

// ---- small parts ----------------------------------------------------------

export const pillW = (text, size = 10.5, hasIcon_ = false) => textW(text, size) + 18 + (hasIcon_ ? 15 : 0);

/** Rounded label with a hard drop shadow, centred on (cx, cy). */
export function pill(cx, cy, text, { tone = 'paper', size = 10.5, icon: ic = null } = {}) {
  const t = TONES[tone] || TONES.paper;
  const w = pillW(text, size, !!ic), x = cx - w / 2, y = cy - 10.5, pad = ic ? 15 : 0;
  return `<g class="pill"><rect x="${r2(x)}" y="${r2(y + 2)}" width="${r2(w)}" height="21" rx="10.5" fill="${DROP}"/>
<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="21" rx="10.5" fill="${t.bg}" stroke="${INK}" stroke-width="1.3"/>
${ic ? icon(ic, x + 15, cy, 12, { stroke: 2.2, color: t.fg }) : ''}
<text x="${r2(x + 9 + pad + (w - 18 - pad) / 2)}" y="${r2(cy + size * 0.36)}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${t.fg}">${esc(text)}</text></g>`;
}

/** 0..1 gauge: green below 60%, amber below 85%, red above. */
function meterPill(cx, cy, v) {
  const x = cx - 43, bar = x + 23, fill = v < 0.6 ? '#7fc278' : v < 0.85 ? '#efb041' : '#e5534b';
  return `<g class="pill"><rect x="${r2(x)}" y="${r2(cy - 8.5)}" width="86" height="21" rx="10.5" fill="${DROP}"/>
<rect x="${r2(x)}" y="${r2(cy - 10.5)}" width="86" height="21" rx="10.5" fill="#fbf6ef" stroke="${INK}" stroke-width="1.3"/>
${icon('gauge', x + 13, cy, 11, { stroke: 2.2, color: '#6f6961' })}
<rect x="${r2(bar)}" y="${r2(cy - 3.5)}" width="28" height="7" rx="3.5" fill="#e6ddd0"/>
<rect x="${r2(bar)}" y="${r2(cy - 3.5)}" width="${r2(Math.max(3, 28 * clamp01(v)))}" height="7" rx="3.5" fill="${fill}"/>
<text x="${r2(x + 77)}" y="${r2(cy + 3.6)}" text-anchor="end" font-size="10.5" font-weight="800" fill="${INK}">${Math.round(clamp01(v) * 100)}%</text></g>`;
}

/** Capacity as a row of cells: filled ones are used, dashed ones are free. */
const slotsW = (t) => 48 + t * 14;
function slotsPill(cx, cy, [u, t]) {
  const w = slotsW(t), x = cx - w / 2;
  let cells = '';
  for (let i = 0; i < t; i++) cells += `<rect x="${r2(x + 11 + i * 14)}" y="${r2(cy - 5.5)}" width="11" height="11" rx="2.5" ${i < u ? `fill="#9fd28f" stroke="${INK}" stroke-width="1.2"` : `fill="#fbf6ef" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2.4 1.8"`}/>`;
  return `<g class="pill"><rect x="${r2(x)}" y="${r2(cy - 8.5)}" width="${w}" height="21" rx="10.5" fill="${DROP}"/>
<rect x="${r2(x)}" y="${r2(cy - 10.5)}" width="${w}" height="21" rx="10.5" fill="#fbf6ef" stroke="${INK}" stroke-width="1.3"/>${cells}
<text x="${r2(x + w - 10)}" y="${r2(cy + 3.6)}" text-anchor="end" font-size="10.5" font-weight="800" fill="${INK}">${u}/${t}</text></g>`;
}

/** The rectangle a pill centred on (cx, cy) covers, drop shadow included. */
const pillRect = (cx, cy, w) => [cx - w / 2, cy - 10.5, cx + w / 2, cy + 12.5];

export const NAME_AT = ['below', 'up', 'right', 'left'];
/**
 * The name pill of a store or a people node, at `e.nameAt`: below the shape (default), above it (tags then stack on
 * top), or beside it. The compiler picks the place where no link runs under the pill.
 */
export function namePill(e) {
  const w = pillW(e.label, 10.5, e.kind === 'people'), at = e.nameAt || 'below';
  let cx, cy, x0, x1, mid;
  if (e.kind === 'store') {
    const rx = Math.SQRT2 * 14 * e.r, ry = rx / 2, [x, gy] = P(e.x, e.y), by = gy - e.lift;
    [cx, cy, x0, x1, mid] = [x, at === 'up' ? by - e.h - ry - 20 : by + ry + 18, x - rx, x + rx, by - e.h / 2];
  } else {
    const g = slab(e), [l, , r] = bbox(g.outline);
    [cx, cy, x0, x1, mid] = at === 'up' ? [g.T[0], g.T[1] - e.lift - 32] : [g.Bd[0], g.Bd[1] + 22 - e.lift, l, r, (g.T[1] + g.Bd[1]) / 2 - e.lift];
  }
  if (at === 'right' || at === 'left') [cx, cy] = [at === 'right' ? x1 + 8 + w / 2 : x0 - 8 - w / 2, mid];
  return { cx, cy, rect: pillRect(cx, cy, w) };
}

/** Meter + tags stacked upward from `y`. Returns markup, count, the widest half-width and each pill's rectangle. */
function pills(e, cx, y) {
  const rows = [];
  if (e.meter >= 0) rows.push({ html: meterPill(cx, 0, e.meter), w: 86 });
  if (e.slots) rows.push({ html: slotsPill(cx, 0, e.slots), w: slotsW(e.slots[1]) });
  for (const t of e.tags || []) rows.push({ html: `<g opacity="${r2(e.tagFade ?? 1)}">${pill(cx, 0, t.text, t)}</g>`, w: pillW(t.text, 10.5, !!t.icon) });
  return {
    html: rows.map((r, i) => `<g transform="translate(0 ${r2(y - i * 26)})">${r.html}</g>`).join(''),
    n: rows.length,
    half: Math.max(0, ...rows.map((r) => r.w / 2)),
    rects: rows.map((r, i) => pillRect(cx, y - i * 26, r.w)),
  };
}

/** `b` grown to hold rectangle `r` plus a 5 px margin; `b` unchanged when `r` is empty. */
const grow = (b, r) => (r ? [Math.min(b[0], r[0] - 5), Math.min(b[1], r[1] - 5), Math.max(b[2], r[2] + 5), Math.max(b[3], r[3] + 5)] : b);
const bbox = (pts, [l, t, r, b] = [0, 0, 0, 0]) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs) - l, Math.min(...ys) - t, Math.max(...xs) + r, Math.max(...ys) + b];
};

/** Width in px that a line of text may take on the front of a box of grid size `s`. */
export const boxTextWidth = (s) => s * 28 - 22;

/** A rounded isometric box: six silhouette corners, a top face and the right-hand face. */
function prism({ x0, x1, y0, y1, h, radius = 9 }) {
  const T = P(x0, y1, h), R = P(x1, y1, h), B = P(x1, y0, h), L = P(x0, y0, h);
  const Rd = P(x1, y1), Bd = P(x1, y0), Ld = P(x0, y0);
  const k = Math.max(1, Math.min(radius, h / 2 - 0.5));
  const cy = P((x0 + x1) / 2, (y0 + y1) / 2, h)[1];
  const outline = [T, R, Rd, Bd, Ld, L];
  return {
    T, B, Bd, cy, outline,
    sil: roundPoly(outline, [radius + 1, k, k, radius + 3, k, k]),
    top: roundPoly([T, R, B, L], [radius + 1, k, 6, k]),
    sheen: roundPoly([T, R, B, L].map(([x, y]) => [x, y - 3 - (y - cy) * 0.25]), [radius + 1, k, 6, k]),
    right: roundPoly([B, R, Rd, Bd], [6, k, k, radius + 3]),
    bevel: roundLine([L, B, R], 8),
  };
}

// The silhouette is filled once with the side gradient; the right face is only a 5% tint on top of it.
function paint(g, color, stroke = INK, sw = 1.9) {
  return `<path d="${g.sil}" fill="url(#g-${color}-side)"/><path d="${g.right}" fill="#3a2a14" opacity=".05"/>
<path d="${g.top}" fill="url(#g-${color}-top)"/><path d="${g.sheen}" fill="#fff" opacity=".22" filter="url(#blur-sm)"/>
<path d="${g.bevel}" transform="translate(0 1.4)" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.6" stroke-linecap="round"/>
<path d="${g.bevel}" transform="translate(0 3.4)" fill="none" stroke="#5a4123" stroke-opacity=".07" stroke-width="2.4" stroke-linecap="round"/>
<path d="${g.sil}" fill="none" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

// The shadow stays on the floor while the shape lifts, and fades as the shape rises.
const shadow = (g, h, lift, a) =>
  `<path d="${g.sil}" transform="translate(0 ${r2(Math.min(9, 3 + h * 0.15) + lift)})" fill="#6b5236" opacity="${r2(a * (1 - Math.min(1, lift / 140) * 0.85))}" filter="url(#blur-lg)"/>`;

const txt = (x, y, s, size, weight) =>
  `<text x="${r2(x)}" y="${r2(y)}" text-anchor="middle" font-size="${r2(size)}" font-weight="${weight}" fill="${INK}">${esc(s)}</text>`;

// ---- shapes: each returns { body, over, poly, bounds } ---------------------

function box(e) {
  const t = e.s / 2;
  const g = prism({ x0: e.x - t, x1: e.x + t, y0: e.y - t, y1: e.y + t, h: e.h });
  const cx = g.T[0], lift = e.lift, lines = e.label || [];
  const size = Math.max(9.5, Math.min(lines.length > 1 || e.sub ? 13 : 13.5, ...lines.map((l) => boxTextWidth(e.s) / (chars(l) * 0.6))));
  const ly = g.cy + (e.s * 7 + e.h) * 0.4;
  let label = '';
  if (lines.length === 1 && !e.sub) label = txt(cx, ly + 4.5, lines[0], size, 800);
  else if (lines.length === 1) label = txt(cx, ly, lines[0], size, 800) + txt(cx, ly + 14, e.sub, 10, 600);
  else if (lines.length && e.sub) label = txt(cx, ly - 9, lines[0], size, 800) + txt(cx, ly + 6.5, lines[1], size, 800) + txt(cx, ly + 20.5, e.sub, 10, 600);
  else if (lines.length) label = txt(cx, ly - 3.5, lines[0], size, 800) + txt(cx, ly + 12, lines[1], size, 800);
  const glyph = e.icon ? icon(e.icon, cx, g.cy - 1, e.s >= 6 ? 27 : e.s < 3.5 ? 19 : 24, { stroke: 1.9 }) : '';
  const wash = (fill, a) => (a > 0.01 ? `<path d="${g.sil}" fill="${fill}" opacity="${r2(a)}"/>` : '');
  const cross = e.dead > 0.01
    ? `<g opacity="${r2(e.dead)}" stroke="#c0392b" stroke-width="3.2" stroke-linecap="round"><path d="M${r2(cx - 9)},${r2(g.cy - 10)} L${r2(cx + 9)},${r2(g.cy + 8)} M${r2(cx + 9)},${r2(g.cy - 10)} L${r2(cx - 9)},${r2(g.cy + 8)}"/></g>`
    : '';
  const body = `<g opacity="${r2(e.opacity)}">${shadow(g, e.h, lift, 0.26)}<g transform="translate(0 ${r2(-lift)})">
${e.heat > 0.01 ? `<g class="pulse"><path d="${g.sil}" fill="#f0552f" opacity="${r2(e.heat * 0.7)}" filter="url(#glow)"/></g>` : ''}
${paint(g, e.color)}${wash('#f0552f', e.heat * 0.3)}${wash('#b9b2a8', e.dead * 0.62)}${wash('#f4ebe0', e.dim * 0.45)}
<g opacity="${r2(1 - e.dead * 0.5 - e.dim * 0.35)}">${e.dead > 0.5 ? '' : glyph}<g opacity="${r2(e.labelFade ?? 1)}">${label}</g></g>${cross}</g></g>`;
  const p = pills(e, cx, g.T[1] - lift - 17);
  let b = bbox(g.outline, [8, 8 + Math.max(p.n, 1) * 26, 8, 14]);
  if (p.half) b = [Math.min(b[0], cx - p.half - 5), b[1], Math.max(b[2], cx + p.half + 5), b[3]];
  const poly = g.outline.map(([x, y]) => [x, y - lift]);
  return { body, over: p.html ? `<g opacity="${r2(e.opacity)}">${p.html}</g>` : '', poly, bounds: b, tight: [bbox(poly), ...p.rects] };
}

function store(e) {
  const rx = Math.SQRT2 * 14 * e.r, ry = rx / 2;
  const [cx, gy] = P(e.x, e.y);
  const by = gy - e.lift, ty = by - e.h;
  const side = `M${r2(cx - rx)},${r2(ty)} V${r2(by)} A${r2(rx)},${r2(ry)} 0 0 0 ${r2(cx + rx)},${r2(by)} V${r2(ty)}`;
  const cap = `cx="${r2(cx)}" cy="${r2(ty)}" rx="${r2(rx)}" ry="${r2(ry)}"`;
  const body = `<g opacity="${r2(e.opacity)}">
<ellipse cx="${r2(cx)}" cy="${r2(gy + 5)}" rx="${r2(rx + 3)}" ry="${r2(ry + 1)}" fill="#6b5236" opacity="${r2(0.22 * (1 - Math.min(1, e.lift / 140) * 0.85))}" filter="url(#blur-md)"/>
${e.heat > 0.01 ? `<g class="pulse"><path d="${side} Z" fill="#f0552f" opacity="${r2(e.heat * 0.7)}" filter="url(#glow)"/></g>` : ''}
<path d="${side} Z" fill="url(#g-${e.color}-side)"/><path d="${side} Z" fill="url(#cyl-sheen)"/>
<ellipse ${cap} fill="url(#g-${e.color}-top)"/>
<path d="M${r2(cx - rx + 3)},${r2(ty + 2.5)} A${r2(rx - 3)},${r2(ry - 2)} 0 0 0 ${r2(cx + rx - 3)},${r2(ty + 2.5)}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/>
<path d="${side}" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linejoin="round"/><ellipse ${cap} fill="none" stroke="${INK}" stroke-width="1.9"/>
${icon(e.icon, cx, ty + ry + e.h / 2, 19, { stroke: 1.8 })}</g>`;
  const up = !!(e.label && e.nameAt === 'up'), np = e.label && namePill(e);
  const p = pills(e, cx, ty - ry - 15 - (up ? 31 : 0));
  const name = e.label ? `<g class="name" opacity="${r2(e.labelFade ?? 1)}">${pill(np.cx, np.cy, e.label)}</g>` : '';
  const half = Math.max(rx + 8, p.half + 5);
  const poly = [];
  for (let i = 0; i <= 8; i++) poly.push([cx - rx * Math.cos((Math.PI * i) / 8), ty - ry * Math.sin((Math.PI * i) / 8)]);
  for (let i = 0; i <= 8; i++) poly.push([cx + rx * Math.cos((Math.PI * i) / 8), by + ry * Math.sin((Math.PI * i) / 8)]);
  return {
    body,
    over: `<g opacity="${r2(e.opacity)}">${name}${p.html}</g>`,
    poly,
    bounds: grow([cx - half, ty - ry - 12 - (p.n + up) * 26, cx + half, by + ry + 10], e.label && np.rect),
    tight: [[cx - rx, ty - ry, cx + rx, by + ry], ...(e.label ? [np.rect] : []), ...p.rects],
  };
}

const BODY = ['#F3B47F', '#A9C5E8', '#B3D79F', '#CBBAE6', '#F6CD82'];
const STEP = 1.75; // grid cells between two people
const jitter = (i, j) => {
  const n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
  return n - Math.floor(n);
};
const cells = (e) => {
  const nx = Math.floor((e.w / 2 - 0.85) / STEP), ny = Math.floor((e.d / 2 - 0.85) / STEP);
  return { nx, ny, max: (2 * nx + 1) * (2 * ny + 1) };
};
/** How many people fit on a `people` slab of this size. */
export const peopleMax = (e) => cells(e).max;

const slab = (e) => prism({ x0: e.x - e.w / 2, x1: e.x + e.w / 2, y0: e.y - e.d / 2, y1: e.y + e.d / 2, h: 10, radius: 8 });
function people(e) {
  const g = slab(e);
  const { nx, ny } = cells(e);
  const spots = [];
  for (let i = -nx; i <= nx; i++) for (let j = -ny; j <= ny; j++) spots.push({ i, j, key: Math.abs(i) + jitter(i, j) * 1.6 });
  spots.sort((a, b) => a.key - b.key); // fill from the middle outward
  const crowd = spots
    .map((s, n) => ({ ...s, a: clamp01(e.count - n) })) // a fractional count fades the last person in
    .filter((s) => s.a > 0.01)
    .sort((a, b) => a.i - a.j - (b.i - b.j)) // back to front
    .map((s) => {
      const [x, y] = P(e.x + s.i * STEP, e.y + s.j * STEP, 10);
      return `<g opacity="${r2(s.a)}" transform="translate(${x} ${r2(y - (1 - s.a) * 10)}) scale(${r2((0.35 + 0.65 * s.a) * 1.3)})">
<ellipse rx="5.6" ry="2.8" fill="#6b5236" opacity=".18"/><path d="M-5.2,0 V-9 A5.2,5.2 0 0 1 5.2,-9 V0 A5.2,2.4 0 0 1 -5.2,0 Z" fill="${BODY[Math.abs(s.i * 3 + s.j * 7) % BODY.length]}" stroke="${INK}" stroke-width="1.25"/>
<circle cy="-17.6" r="4.3" fill="#fdf6ec" stroke="${INK}" stroke-width="1.25"/></g>`;
    })
    .join('');
  const lift = e.lift;
  const body = `<g opacity="${r2(e.opacity)}">${shadow(g, 10, lift, 0.2)}<g transform="translate(0 ${r2(-lift)})">${paint(g, 'slab', '#3b3631', 1.5)}${crowd}</g></g>`;
  const up = !!(e.label && e.nameAt === 'up'), np = e.label && namePill(e);
  const p = pills(e, g.T[0], g.T[1] - lift - (up ? 58 : 40));
  const name = e.label ? `<g class="name" opacity="${r2(e.labelFade ?? 1)}">${pill(np.cx, np.cy, e.label, { icon: e.icon })}</g>` : '';
  let b = bbox(g.outline, [8, 34 + (p.n + up) * 26, 8, 12]);
  b = grow([Math.min(b[0], g.T[0] - p.half - 5), b[1], Math.max(b[2], g.T[0] + p.half + 5), b[3]], e.label && np.rect);
  const poly = g.outline.map(([x, y]) => [x, y - lift]);
  const tight = [bbox(poly), ...(e.label ? [np.rect] : []), ...p.rects];
  return { body, over: `<g opacity="${r2(e.opacity)}">${name}${p.html}</g>`, poly, bounds: b, tight };
}

function group(e) {
  const poly = [P(e.x0, e.y0), P(e.x0, e.y1), P(e.x1, e.y1), P(e.x1, e.y0)];
  const [tx, ty] = P(e.x0 + 0.9, e.y0 + 0.55);
  // matrix(1 .5 -1 .5) lays the text flat on the floor, along the group's front-left edge
  const name = e.label
    ? `<text transform="matrix(1 0.5 -1 0.5 ${tx} ${ty})" font-size="10.5" font-weight="800" letter-spacing="1.6" fill="#6f6961">${esc(e.label)}</text>`
    : '';
  return {
    body: `<g opacity="${r2(e.opacity)}"><path d="${roundPoly(poly, 8)}" fill="#fffaf2" fill-opacity=".55" stroke="${INK}" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="6 5"/>${name}</g>`,
    over: '',
    poly,
    bounds: bbox(poly, [6, 6, 6, 6]),
    tight: [],
  };
}

const plain = (s) => s.replace(/\*\*/g, '').replace(/^[=#!] /, '');
/** Size of a card, so the compiler can store it and the frame can tween when the text changes. */
const barLabelW = (bars) => Math.max(...bars.map((b) => textW(b.label, 10.5))) + 12;
const nfv = new Intl.NumberFormat('vi-VN');
export function cardSize({ title, lines = [], bars = null }) {
  return {
    bw: Math.ceil(Math.max(textW(title, 10) + chars(title) + 48, ...lines.map((l) => textW(plain(l), 11.5) + 32), bars ? barLabelW(bars) + 150 : 0)),
    bh: 34 + lines.length * 18 + (bars ? bars.length * 18 + 4 : 0) + 6,
  };
}
const rich = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<tspan font-weight="800" fill="#1d1b18">$1</tspan>');

// A note pinned to a corner of the stage. Drawn at the origin in screen pixels; the stage places and scales it.
// Line prefixes: "= " result (green), "! " warning (red), "# " muted.
function card(e) {
  const w = e.bw, h = e.bh, y0 = -e.lift;
  let rows = '';
  e.lines.forEach((l, i) => {
    const y = y0 + 46 + i * 18;
    const mark = l.startsWith('= ') ? ['#dcefd2', '#24521c'] : l.startsWith('! ') ? ['#f8d5cf', '#8f2a22'] : null;
    if (mark) rows += `<rect x="10" y="${r2(y - 13)}" width="${r2(w - 20)}" height="18" rx="5" fill="${mark[0]}"/><text x="16" y="${r2(y)}" font-size="11.5" font-weight="800" fill="${mark[1]}">${rich(l.slice(2))}</text>`;
    else if (l.startsWith('# ')) rows += `<text x="16" y="${r2(y)}" font-size="10.5" font-weight="500" fill="#8b847a">${rich(l.slice(2))}</text>`;
    else rows += `<text x="16" y="${r2(y)}" font-size="11.5" font-weight="500" fill="#34302b">${rich(l)}</text>`;
  });
  if (e.bars) {
    // a bar per value, all on one scale, the value written at the end: the reader compares lengths, not digits
    const lw = barLabelW(e.bars), top = Math.max(...e.bars.map((b) => b.value)) || 1, x0 = 16 + lw, span = w - x0 - 50;
    e.bars.forEach((b, i) => {
      const y = y0 + 46 + (e.lines.length + i) * 18 + 4;
      rows += `<text x="16" y="${r2(y)}" font-size="10.5" font-weight="600" fill="#6f6961">${esc(b.label)}</text>
<rect x="${r2(x0)}" y="${r2(y - 9)}" width="${r2(span)}" height="10" rx="3" fill="#ece4d8"/><rect x="${r2(x0)}" y="${r2(y - 9)}" width="${r2(Math.max(5, (span * b.value) / top))}" height="10" rx="3" fill="#f3b47f" stroke="${INK}" stroke-width="1"/>
<text x="${r2(w - 14)}" y="${r2(y)}" text-anchor="end" font-size="10.5" font-weight="800" fill="${INK}">${nfv.format(b.value)}</text>`;
    });
  }
  return {
    body: '',
    over: `<g opacity="${r2(e.opacity)}"><rect y="${r2(y0 + 2.5)}" width="${r2(w)}" height="${r2(h)}" rx="10" fill="${DROP}"/>
<rect y="${r2(y0)}" width="${r2(w)}" height="${r2(h)}" rx="10" fill="#fbf7f1" stroke="${INK}" stroke-width="1.4"/>
<path d="M12,${r2(y0 + 30)} H${r2(w - 12)}" stroke="#e6ddd0"/>
<g opacity="${r2(e.labelFade ?? 1)}">${icon(e.icon, 20, y0 + 18, 13, { stroke: 2.1, color: '#6f6961' })}
<text x="33" y="${r2(y0 + 21.5)}" font-size="10" font-weight="800" letter-spacing="1" fill="#6f6961">${esc(e.title.toUpperCase())}</text>${rows}</g></g>`,
    poly: null,
    bounds: [0, 0, w, h],
    tight: [],
  };
}

export const RENDER = { box, store, people, group, card };
export const DEFAULTS = {
  box: { s: 4, h: 46, color: 'blue', icon: '', label: [], sub: '', tags: [], slots: null, meter: -1, heat: 0, dead: 0, dim: 0, opacity: 1, lift: 0 },
  store: { r: 1.7, h: 38, color: 'purple', icon: 'database', label: '', tags: [], slots: null, meter: -1, heat: 0, opacity: 1, lift: 0 },
  people: { w: 9, d: 6, count: 3, icon: 'users', label: '', tags: [], meter: -1, opacity: 1, lift: 0 },
  group: { label: '', opacity: 1 },
  card: { icon: 'sparkles', title: '', lines: [], bars: null, opacity: 1, lift: 0, sx: 0, sy: 0 },
};
export const full = (e) => ({ ...DEFAULTS[e.kind], ...e });

/** Footprint on the grid: [x0, x1, y0, y1]. */
export function footprint(e) {
  if (e.kind === 'group') return [e.x0, e.x1, e.y0, e.y1];
  const hx = e.kind === 'people' ? e.w / 2 : e.kind === 'store' ? e.r : e.s / 2;
  const hy = e.kind === 'people' ? e.d / 2 : hx;
  return [e.x - hx, e.x + hx, e.y - hy, e.y + hy];
}
export const center = (e) => (e.kind === 'group' ? [(e.x0 + e.x1) / 2, (e.y0 + e.y1) / 2] : [e.x, e.y]);
/** Paint order: a larger x - y is lower on screen, so it is drawn later (in front). */
export const depth = (e) => (e.kind === 'group' ? -1e4 : e.kind === 'card' ? 1e4 : e.x - e.y);
