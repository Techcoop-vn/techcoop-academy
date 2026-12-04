import { COLORS, TONES, INK, tint, darkColor } from './iso.js';

// Paint-only seams over the existing renderer: no geometry, layout or timing changes.
const paints = new Map([
  [INK, 'diagram-ink'], ['#1d1b18', 'diagram-ink'], ['#34302b', 'text'],
  ['#1c1a17', 'diagram-shadow'], ['#a8916f', 'diagram-grid'],
  ['#a59c90', 'muted'], ['#6f6961', 'muted'], ['#b0a698', 'muted'],
  ['#e6ddd0', 'border'], ['#f4ebe0', 'stage'], ['#b9b2a8', 'muted'],
  ['#f0552f', 'danger'], ['#e5534b', 'danger'], ['#c0392b', 'danger'],
  ['#7fc278', 'success'], ['#3fa456', 'success'], ['#efb041', 'warning'],
]);
for (const palette of Object.values(COLORS)) {
  for (const color of palette.top) paints.set(color, 'node-top');
  paints.set(palette.side[0], 'node-left');
  paints.set(palette.side[1], 'node-right');
}
for (const [tone, palette] of Object.entries(TONES)) {
  const role = { paper: 'surface', red: 'danger', green: 'success', amber: 'warning', violet: 'info', gray: 'muted' }[tone];
  paints.set(palette.bg, tone === 'paper' ? role : `${role}-soft`);
  if (palette.fg !== INK) paints.set(palette.fg, role);
}

/** Only SVG paint attributes are rewritten; text, IDs and paths remain untouched. */
export function embeddedSvg(svg, dark) {
  return svg.replace(/\b(fill|stroke|stop-color|flood-color)="(#[\da-f]{3,6})"/gi, (_, attribute, color) => {
    const hex = color.toLowerCase();
    let token = paints.get(hex);
    if (attribute === 'stroke' && hex === INK) token = 'diagram-edge';
    const fallback = dark && !/[A-F]/.test(color) ? darkColor(hex, 'svg') : color;
    return `${attribute}="${token ? `var(--lp-${token}, ${fallback})` : fallback}"`;
  });
}

export const themedSvg = (svg, dark, embedded) => embedded ? embeddedSvg(svg, dark) : tint(svg, dark);
