// The sequence view: the same lesson read as time instead of space, like protocol-explorer's second view.
// One lifeline per node, one arrow per hop of every flow, rows in step order. Built from the compiled lesson,
// so it needs no extra spec. No DOM: check.mjs runs it in Node.
import { esc, textW, INK } from './iso.js';

// packet colours, the same as the stage's (style.css .pkt) so the two views read alike
const KIND = { req: '#f3b47f', res: '#9fd28f', slow: '#efb041', alt: '#b79ce6', msg: '#efb041', write: '#5d5466', heavy: '#e8834d', ping: '#2f8a43', bad: '#e5534b' };
const COL = 112, ROW = 30, HEAD = 46, STEP_GAP = 26, LEFT = 104;

/** Lifelines in order of first appearance, and one row per hop: `{ step, from, to, kind, label }`. */
export function sequence(lesson) {
  const lanes = [], rows = [];
  const lane = (id) => lanes.includes(id) || lanes.push(id);
  lesson.steps.forEach((s, i) => {
    const sc = s.scene;
    for (const f of sc.flows) {
      f.route.forEach((hop, n) => {
        const id = Array.isArray(hop) ? hop[0] : hop, k = sc.links[id];
        if (!k) return;
        lane(k.from), lane(k.to);
        rows.push({ step: i, from: k.from, to: k.to, kind: f.kind, label: (n === 0 && f.label) || k.label || '' });
      });
    }
  });
  return { lanes, rows };
}

/** SVG markup of the sequence view; `current` marks the step being read, later steps are faint. */
export function sequenceSvg(lesson, current) {
  const { lanes, rows } = sequence(lesson);
  if (!lanes.length) return { svg: '', w: 0, h: 0, curY: 0 };
  const name = (id) => String(lesson.nodes[id]?.label || id).replace(/\n/g, ' ');
  const x = (id) => LEFT + lanes.indexOf(id) * COL;
  const when = (i) => (i === current ? 'is-current' : i > current ? 'is-future' : 'is-past');
  const legend = Object.fromEntries((lesson.legend || []).map((g) => [g.kind, g.label]));
  let y = 22, html = '', last = -1, curY = 0, band = null;
  for (const r of rows) {
    if (r.step !== last) {
      if (last >= 0) y += STEP_GAP;
      if (r.step === current) band = [y - 16];
      else if (band && band.length === 1) band.push(y - STEP_GAP + 8);
      html += `<g class="seq-step ${when(r.step)}"><text x="12" y="${y + 4}" font-size="10" font-weight="800">BƯỚC ${r.step + 1}</text><text x="12" y="${y + 17}" font-size="10" class="seq-short">${esc(lesson.steps[r.step].short)}</text></g>`;
      if (r.step === current) curY = y;
      last = r.step;
    }
    const a = x(r.from), b = x(r.to), dir = b >= a ? 1 : -1, tip = b - dir * 7, c = KIND[r.kind] || INK;
    html += `<g class="seq-row seq-kind-${esc(r.kind)} ${when(r.step)}"><path d="M${a},${y} H${tip}" stroke="${c}" stroke-width="2.4" fill="none"/>`
      + `<path d="M${tip},${y - 4.5} L${b},${y} L${tip},${y + 4.5} Z" fill="${c}" stroke="${INK}" stroke-width="0.8"/>`
      + `<circle cx="${a}" cy="${y}" r="3.2" fill="${c}" stroke="${INK}" stroke-width="1"/>`
      // an arrow without a name says what kind of packet it is, in the lesson's own legend words
      + ((r.label || legend[r.kind]) ? `<text x="${(a + b) / 2}" y="${y - 7}" text-anchor="middle" paint-order="stroke" class="seq-label" font-size="9.5" font-weight="${r.label ? 700 : 500}"${r.label ? '' : ' class="seq-kind"'}>${esc(r.label || legend[r.kind])}</text>` : '')
      + '</g>';
    y += ROW;
  }
  if (band && band.length === 1) band.push(y - ROW + 14);
  const h = y + 18, w = LEFT + (lanes.length - 1) * COL + COL / 2 + 8;
  const short = (t) => ([...t].length > 15 ? [...t].slice(0, 14).join('') + '…' : t);
  const lines = lanes.map((id) => `<line x1="${x(id)}" y1="0" x2="${x(id)}" y2="${h}" class="seq-life"/>`).join('');
  const heads = lanes.map((id) => {
    const cx = x(id), t = short(name(id)), bw = Math.min(COL - 8, textW(t, 10) + 18);
    return `<line x1="${cx}" y1="34" x2="${cx}" y2="${HEAD}" class="seq-life"/><rect x="${cx - bw / 2}" y="10" width="${bw}" height="24" rx="7" class="seq-head"/><text x="${cx}" y="26" text-anchor="middle" font-size="10" font-weight="800">${esc(t)}</text>`;
  }).join('');
  // the names stay on top while the rows scroll, as the reader needs them to read any arrow
  const svg = (cls, hh, body) => `<svg class="${cls}" viewBox="0 0 ${w} ${hh}" preserveAspectRatio="xMidYMin meet" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const bandEl = band ? `<rect x="4" y="${band[0]}" width="${w - 8}" height="${band[1] - band[0]}" rx="8" class="seq-band"/>` : '';
  return { svg: svg('seq-svg seq-svg--head', HEAD, heads) + svg('seq-svg', h, bandEl + lines + html), w, h, curY };
}
