// The stage: one SVG, a camera and a frame loop.
// goTo(scene) compares the scene with what is on screen and tweens the difference:
// things that left fall away, things that stayed move, new things drop in, then the links draw.
import { RENDER, full, defs, P, r2, pill, pillW, roundLine, roundPoly, footprint, depth, clamp01 } from './iso.js';
import { themedSvg } from './embedded-theme.js';

const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
};
const ease = {
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  out: (t) => 1 - (1 - t) ** 3,
  back: (t) => 1 + 2.35 * (t - 1) ** 3 + 1.35 * (t - 1) ** 2, // overshoots, so a shape lands with a small bounce
};
const lerp = (a, b, t) => a + (b - a) * t;
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

const DUR = { exit: 420, move: 820, enter: 680, stagger: 130, draw: 560 }; // ms
const ZOOM_MAX = 1.6, ZOOM_MIN = 0.3, MARGIN = 16;
const VIEW_MIN = 0.5, VIEW_MAX = 8; // the reader's own zoom, on top of the camera's

/** The camera after the reader's zoom and pan: `v.z` scales around the camera's centre, `v.x`/`v.y` shift it in world units. */
export const applyView = (c, v) => {
  const w = c.w / v.z, h = c.h / v.z;
  return { x: c.x + (c.w - w) / 2 + v.x, y: c.y + (c.h - h) / 2 + v.y, w, h };
};
/** Zoom by `k` and keep the world point under (fx, fy), given as fractions of the stage, where it is on screen. */
export function zoomAt(c, v, k, fx = 0.5, fy = 0.5) {
  const z = Math.min(VIEW_MAX, Math.max(VIEW_MIN, v.z * k)), a = applyView(c, v), b = applyView(c, { z, x: 0, y: 0 });
  return { z, x: a.x + a.w * fx - fx * b.w - b.x, y: a.y + a.h * fy - fy * b.h - b.y };
}
const HEAD = 16; // px of a link kept clear for its arrowhead
const SPEED = 155; // px per second
const PACE = { heavy: 0.7, ping: 0.85, slow: 0.32 };
const CORNERS = ['tr', 'br', 'tl', 'bl'];
const ENTER = { people: { count: 0, lift: 26 }, group: {}, card: { lift: -14 } }; // others drop from lift 120
const LEAVE = { people: { count: 0 }, group: {}, card: { lift: -10 } }; // others sink to lift -22
const SQUARE = new Set(['heavy', 'write', 'msg', 'bad']);

/**
 * What stays lit while the pointer is on node `id`: the node, the links that touch it, the nodes at their
 * other ends, and every flow that runs through one of those links, end to end.
 */
export function related(scene, id) {
  const lit = new Set([id]), touch = new Set();
  for (const [lid, k] of Object.entries(scene.links)) if (k.from === id || k.to === id) (touch.add(lid), lit.add(lid).add(k.from).add(k.to));
  for (const f of scene.flows) {
    const ids = f.route.flat();
    if (ids.some((l) => touch.has(l))) for (const l of ids) if (scene.links[l]) lit.add(l).add(scene.links[l].from).add(scene.links[l].to);
  }
  return lit;
}

const area = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
const hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** True when the point is inside a convex polygon. */
function inside([x, y], poly) {
  let sign = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[(i + 1) % poly.length];
    const c = (bx - ax) * (y - ay) - (by - ay) * (x - ax);
    if (Math.abs(c) < 1e-9) continue;
    if (!sign) sign = Math.sign(c);
    else if (Math.sign(c) !== sign) return false;
  }
  return true;
}
/** Cut the start of a line where it leaves the shape it starts in, plus `pad` px. */
function trimStart(pts, poly, pad) {
  if (!poly || !inside(pts[0], poly)) return pts;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    if (inside(b, poly)) continue;
    let lo = 0, hi = 1;
    for (let n = 0; n < 30; n++) {
      const m = (lo + hi) / 2;
      inside([lerp(a[0], b[0], m), lerp(a[1], b[1], m)], poly) ? (lo = m) : (hi = m);
    }
    const t = Math.min(1, hi + pad / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1));
    return [[lerp(a[0], b[0], t), lerp(a[1], b[1], t)], ...pts.slice(i + 1)];
  }
  return pts;
}
const trimEnd = (pts, poly, pad) => trimStart([...pts].reverse(), poly, pad).reverse();

/** Point and unit direction at fraction `t` of a polyline. */
function along(pts, t) {
  const seg = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  let d = seg.reduce((a, b) => a + b, 0) * t;
  for (let i = 0; i < seg.length; i++) {
    if (d <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? Math.min(1, d / seg[i]) : 0, [ax, ay] = pts[i], [bx, by] = pts[i + 1];
      return { x: lerp(ax, bx, k), y: lerp(ay, by, k), dx: (bx - ax) / (seg[i] || 1), dy: (by - ay) / (seg[i] || 1) };
    }
    d -= seg[i];
  }
  return { x: pts[0][0], y: pts[0][1], dx: 1, dy: 0 };
}
/**
 * Where a label sits beside a link: off the line by enough that its box clears it, plus `extra` px.
 * side 1 = above, -1 = below, 0 = on the line.
 */
function labelSpot(pts, w, side, t = 0.5, extra = 0) {
  const m = along(pts, t);
  let nx = -m.dy, ny = m.dx;
  if (ny > 0) (nx = -nx), (ny = -ny);
  const d = ((w / 2) * Math.abs(nx) + 10.5 * Math.abs(ny) + 7 + extra) * side;
  const cx = m.x + nx * d, cy = m.y + ny * d;
  return { cx, cy, rect: [cx - w / 2 - 2, cy - 12.5, cx + w / 2 + 2, cy + 14.5] };
}
// Optional compiler-supplied quadratics are already in world/SVG coordinates.
const curvePoint = ([a, c, b], t) => a.map((v, i) => (1 - t) ** 2 * v + 2 * (1 - t) * t * c[i] + t * t * b[i]);
/** Keep the authored trajectory; only hidden terminals are shortened by De Casteljau. */
function trimCurve(curve, from, to, pad = 3) {
  const leave = (poly, reverse) => {
    const at = t => curvePoint(curve, reverse ? 1 - t : t);
    if (!poly || !inside(at(0), poly)) return 0;
    let lo = 0, hi = 0;
    for (let i = 1; i <= 64; i++) {
      hi = i / 64;
      if (!inside(at(hi), poly)) break;
      lo = hi;
    }
    if (lo === 1) return 0;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      inside(at(mid), poly) ? lo = mid : hi = mid;
    }
    const t = reverse ? 1 - hi : hi, [a, c, b] = curve;
    const speed = 2 * Math.hypot((1 - t) * (c[0] - a[0]) + t * (b[0] - c[0]),
      (1 - t) * (c[1] - a[1]) + t * (b[1] - c[1]));
    return Math.min(1, hi + pad / (speed || 1));
  };
  const start = leave(from, false), end = 1 - leave(to, true);
  // Overlapping silhouettes can consume the entire interval; never reverse the authored direction.
  if (start >= end) return { points: curve, start: 0, end: 1 };
  if (!start && end === 1) return { points: curve, start, end };
  const a = curvePoint(curve, start), b = curvePoint(curve, end);
  const c = a.map((v, i) => v + (end - start) * ((1 - start) * (curve[1][i] - curve[0][i]) + start * (curve[2][i] - curve[1][i])));
  return { points: [a, c, b], start, end };
}
const curveLabel = (k, geometry) => {
  const { t, offset, scale = 1 } = k.labelAt;
  const p = curvePoint(geometry.points, clamp01((t - geometry.start) / (geometry.end - geometry.start)));
  const cx = p[0] + offset[0], cy = p[1] + offset[1], w = pillW(k.label, 9.5) * scale;
  return { cx, cy, rect: [cx - w / 2 - 2, cy - 12.5 * scale, cx + w / 2 + 2, cy + 14.5 * scale] };
};
const dense = (pts, step = 12) => {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / step));
    for (let k = 0; k <= n; k++) out.push([lerp(ax, bx, k / n), lerp(ay, by, k / n)]);
  }
  return out;
};

export class Stage {
  constructor(host, { embedded = false } = {}) {
    this.host = host;
    this.embedded = embedded;
    this.prefix = `lp-${crypto.randomUUID()}-`;
    this.dark = false;
    this.events = new AbortController();
    this.timers = new Set();
    this.destroyed = false;
    this.reducedMotion = false;
    this.svg = el('svg', { class: 'stage-svg', xmlns: NS, preserveAspectRatio: 'xMidYMid meet', role: 'img' });
    this.svg.innerHTML = this.markup(`<defs class="defs-theme">${defs()}</defs><defs>
<marker id="arrow-flow" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="5.2" markerHeight="5.2" orient="auto-start-reverse" markerUnits="strokeWidth"><path d="M1,1.2 L9,5 L1,8.8 Z" fill="context-stroke" stroke="context-stroke" stroke-width="1" stroke-linejoin="round"/></marker>
<radialGradient id="grid-fade" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".42" stop-color="#fff" stop-opacity=".92"/><stop offset=".78" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="grid-mask" maskUnits="userSpaceOnUse" x="-5000" y="-5000" width="10000" height="10000"><rect x="-5000" y="-5000" width="10000" height="10000" fill="url(#grid-fade)"/></mask></defs>
<rect class="stage-grid" x="-5000" y="-5000" width="10000" height="10000" fill="url(#iso-grid)" mask="url(#grid-mask)"/>
<g class="layer-floor"></g><g class="layer-links"></g><g class="layer-packets"></g><g class="layer-ents"></g><g class="layer-over"></g><g class="layer-hud"></g>`);
    host.appendChild(this.svg);
    this.L = Object.fromEntries(['floor', 'links', 'packets', 'ents', 'over', 'hud'].map((n) => [n, this.svg.querySelector(`.layer-${n}`)]));
    this.fade = this.svg.querySelector(`#${this.prefix}grid-fade`);
    this.ents = new Map();
    this.links = new Map();
    this.plans = new Map();
    this.flows = [];
    this.packets = [];
    this.anim = null;
    this.scene = null;
    this.paused = false;
    this.onSettle = null;
    this.last = performance.now();
    this.size = '';
    this.hover = null; // id of the node under the pointer
    this.pick = null; // id of the clicked node: its popup is open and it stays lit while the pointer is elsewhere
    this.onPick = null;
    this.onCam = null;
    this.lit = null; // what stays lit while hovering, or null
    this.listen(this.svg, 'pointerover', (ev) => {
      const id = ev.target.closest('.layer-ents [data-id], .layer-over [data-id]')?.dataset.id ?? null;
      if (id !== this.hover) (this.hover = id), this.applyFocus();
    });
    this.listen(this.svg, 'pointerleave', () => this.hover && ((this.hover = null), this.applyFocus()));
    // The reader zooms with the wheel, pans by dragging, and double-clicks to fit again, as in draw.io.
    this.view = { z: 1, x: 0, y: 0 };
    this.onView = null;
    const frac = (ev) => { const r = host.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height, r]; };
    this.listen(host, 'wheel', (ev) => {
      if (!this.cam) return;
      ev.preventDefault();
      const [fx, fy] = frac(ev);
      this.setView(zoomAt(this.cam, this.view, Math.exp(-ev.deltaY * 0.0015), fx, fy));
    }, { passive: false });
    let drag = null;
    this.listen(host, 'pointerdown', (ev) => {
      if (ev.button > 1 || !this.cam) return;
      // a press that does not move is a click: on a node it opens the popup, on empty floor it closes it
      const id = ev.target.closest('.layer-ents [data-id], .layer-over [data-id]')?.dataset.id, k = this.scene?.entities[id]?.kind;
      drag = { x: ev.clientX, y: ev.clientY, v: { ...this.view }, moved: false, pick: ev.button ? undefined : k && k !== 'card' && k !== 'group' ? id : null };
      host.setPointerCapture(ev.pointerId);
    });
    this.listen(host, 'pointermove', (ev) => {
      if (!drag) return;
      const dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      host.classList.add('is-panning');
      const a = applyView(this.cam, drag.v), r = host.getBoundingClientRect();
      this.setView({ ...drag.v, x: drag.v.x - (dx * a.w) / r.width, y: drag.v.y - (dy * a.h) / r.height });
    });
    const end = () => ((drag = null), host.classList.remove('is-panning'));
    this.listen(host, 'pointerup', () => (drag && !drag.moved && drag.pick !== undefined && this.select(drag.pick), end()));
    this.listen(host, 'pointercancel', end);
    this.listen(host, 'dblclick', () => this.resetView());
    this.hold = false; // set while the page relayouts on purpose: the viewBox just scales, refit() lands it after
    this.observer = new ResizeObserver(() => {
      const s = `${host.clientWidth}x${host.clientHeight}`;
      if (this.destroyed || s === this.size || this.hold) return;
      this.size = s;
      if (this.scene) {
        this.frame(this.scenes);
        this.anim ? this.retarget() : this.goTo(this.scene, { instant: true });
      }
    });
    this.observer.observe(host);
    const loop = (now) => {
      if (this.destroyed) return;
      this.tick(now);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  markup(svg) {
    return themedSvg(svg, this.dark, this.embedded).replace(/\bid="([^"]+)"/g, (_, id) => `id="${this.prefix}${id}"`)
      .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${this.prefix}${id})`);
  }

  listen(target, type, fn, options = {}) {
    target.addEventListener(type, fn, { ...options, signal: this.events.signal });
  }

  delay(fn, ms) {
    const id = setTimeout(() => { this.timers.delete(id); if (!this.destroyed) fn(); }, ms);
    this.timers.add(id);
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.events.abort();
    for (const id of this.timers) clearTimeout(id);
    this.timers.clear();
    this.onPick = this.onCam = this.onView = this.onSettle = null;
    this.clear();
    this.plans.clear();
    this.scenes = [];
    this.scene = null;
    this.svg.remove();
  }

  // ---- camera ----------------------------------------------------------------

  get W() { return Math.max(1, this.host.clientWidth); }
  get H() { return Math.max(1, this.host.clientHeight); }
  get hud() { return Math.min(1.16, Math.max(0.86, this.W / 780)); } // cards scale with the stage, within limits
  get cards() { return this.W >= 520; }

  /** Everything a scene occupies, in screen units at zoom 1. */
  measure(scene) {
    const boxes = [], polys = [], shape = {}, solid = [];
    let b = [Infinity, Infinity, -Infinity, -Infinity], card = null;
    const grow = (r) => (b = [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])]);
    for (const [id, raw] of Object.entries(scene.entities)) {
      const e = full(raw);
      if (e.kind === 'card') { if (this.cards) card = { w: e.bw * this.hud, h: (e.bh + 4) * this.hud }; continue; }
      const r = RENDER[e.kind](e);
      shape[id] = r.poly;
      solid.push(...r.tight);
      grow(r.bounds);
      e.kind === 'group' ? polys.push(r.poly) : boxes.push(r.bounds);
    }
    const paths = {}, dots = {}, spots = {}, curves = {};
    for (const [id, k] of Object.entries(scene.links)) {
      if (k.curve) curves[id] = trimCurve(k.curve, shape[k.from], shape[k.to]);
      paths[id] = k.curve ? Array.from({ length: 33 }, (_, i) => curvePoint(curves[id].points, i / 32)) : this.path(k, shape);
      dots[id] = k.curve ? paths[id] : dense(paths[id]);
    }
    for (const [id, k] of Object.entries(scene.links)) {
      if (!k.label) continue;
      if (k.curve && k.labelAt) {
        const spot = curveLabel(k, curves[id]);
        spots[id] = spot;
        solid.push(spot.rect);
        boxes.push(spot.rect);
        grow(spot.rect);
        continue;
      }
      // try places along the link, beside it on both sides (and further out), and on it; keep the one that
      // covers the least. Prefer the middle, close to the line. On the line the pill hides a stretch of its
      // own link: worse than beside it, better than on a shape.
      // ponytail: up to 15 x 20 = 300 tries per label against every shape; fine below ~30 shapes a step.
      const w = pillW(k.label, 9.5);
      let best = null;
      for (const side of [1, -1, 0])
        for (const extra of side ? [0, 8, 16, 24, 32, 40, 48] : [0])
          for (let t = 0.12; t < 0.9; t += 0.04) {
          const { rect } = labelSpot(paths[id], w, side, t, extra), wide = [rect[0] - 4, rect[1] - 4, rect[2] + 4, rect[3] + 4];
          // covering a shape or label always loses to a free place; only touching its 4 px margin costs little
          let cost = Math.abs(t - 0.5) * 40 + (side ? 0 : 60) + extra * 2.5, hits = 0;
          for (const r of solid) if (hit(rect, r)) (cost += 400 + area(rect, r) / 4), hits++;
          else if (hit(wide, r)) cost += 30;
          for (const [o, ds] of Object.entries(dots)) if (o !== id) for (const [x, y] of ds) if (x > rect[0] && x < rect[2] && y > rect[1] && y < rect[3]) cost += 18;
          if (!best || cost < best.cost) best = { t, side, extra, cost, rect, hits }; // hits: shapes or labels it covers
        }
      spots[id] = best;
      solid.push(best.rect);
      boxes.push(best.rect);
      grow(best.rect);
    }
    for (const [x, y] of Object.values(dots).flat()) grow([x - 3, y - 3, x + 3, y + 3]);
    if (b[0] === Infinity) b = [-100, -60, 100, 60];
    return { b, boxes, polys, card, spots };
  }

  /** Default polylines clip to shapes; quadratics trim only hidden terminals along the original trajectory. */
  path(k, shape) {
    if (k.curve) {
      const { points } = trimCurve(k.curve, shape[k.from], shape[k.to]);
      return Array.from({ length: 33 }, (_, i) => curvePoint(points, i / 32));
    }
    let pts = k.pts.map(([x, y]) => P(x, y));
    pts = trimStart(pts, shape[k.from], 3);
    return trimEnd(pts, shape[k.to], k.heads === 'none' ? 3 : 4);
  }

  dock(corner, w, h) {
    const x = corner[1] === 'l' ? 10 : this.W - 10 - w, y = corner[0] === 't' ? 16 : this.H - 10 - h;
    return [x, y, x + w, y + h];
  }

  /**
   * Pick zoom and position for a scene. With a card: try each corner, and for each the largest zoom
   * at which the card covers nothing. `prev` keeps the camera still when the next scene still fits it.
   */
  planFor(scene, prev) {
    const m = this.measure(scene), W = this.W, H = this.H, [x0, y0, x1, y1] = m.b;
    if (scene.frame) {
      const [left, top, right, bottom] = scene.frame;
      const zoom = Math.min(W / (right - left), H / (bottom - top));
      return { cam: { x: (left + right - W / zoom) / 2, y: (top + bottom - H / zoom) / 2,
        w: W / zoom, h: H / zoom }, zoom, corner: null, spots: m.spots };
    }
    const bw = Math.max(1, x1 - x0), bh = Math.max(1, y1 - y0);
    const cam = (z, ax, ay) => {
      const sx = ax === 0 ? (W - bw * z) / 2 : ax < 0 ? MARGIN : W - MARGIN - bw * z;
      const sy = ay === 0 ? (H - bh * z) / 2 : ay < 0 ? MARGIN : H - MARGIN - bh * z;
      return { x: x0 - sx / z, y: y0 - sy / z, w: W / z, h: H / z };
    };
    const clear = (c, corner) => {
      const k = W / c.w, d = this.dock(corner, m.card.w, m.card.h);
      const r = [c.x + (d[0] - 12) / k, c.y + (d[1] - 12) / k, c.x + (d[2] + 12) / k, c.y + (d[3] + 12) / k];
      return !m.boxes.some((q) => hit(q, r)) && !m.polys.some((poly) => hit(r, [Math.min(...poly.map((p) => p[0])), Math.min(...poly.map((p) => p[1])), Math.max(...poly.map((p) => p[0])), Math.max(...poly.map((p) => p[1]))]));
    };
    // A narrow embedding must fit the whole scene even below the desktop zoom floor.
    const fit = Math.max(0.01, Math.min(ZOOM_MAX, (W - 32) / bw, (H - 32) / bh));
    const snap = (z) => Math.max(Math.min(ZOOM_MIN, fit), Math.floor(z * 20 + 1e-6) / 20);
    let best = null;
    if (!m.card) best = { zoom: snap(fit), ax: 0, ay: 0, corner: null };
    else {
      CORNERS.forEach((corner, ci) => {
        const px = corner[1] === 'l' ? 1 : -1, py = corner[0] === 't' ? 1 : -1; // push the drawing away from the card
        const tries = [[0, 0], [px, 0], [0, py], [px, py]];
        for (let z = snap(fit); z >= ZOOM_MIN - 1e-6; z = Math.round((z - 0.05) * 100) / 100) {
          const ti = tries.findIndex(([ax, ay]) => clear(cam(z, ax, ay), corner));
          if (ti < 0) continue;
          const score = z - ti * 0.004 - ci * 0.001 + (prev && prev.corner === corner ? 0.045 : 0);
          if (!best || score > best.score) best = { zoom: z, ax: tries[ti][0], ay: tries[ti][1], corner, score };
          break;
        }
      });
      best ||= { zoom: snap(fit * 0.7), ax: -1, ay: 1, corner: 'tr' };
    }
    let c = cam(best.zoom, best.ax, best.ay), corner = best.corner, zoom = best.zoom;
    if (prev && (Math.abs(prev.zoom - zoom) < 1e-6 || (prev.zoom < zoom && prev.zoom >= zoom * 0.9))) {
      const p = prev.cam, pad = 12 / prev.zoom, tol = prev.zoom === zoom ? 0.12 : 0.18;
      const fits = x0 >= p.x + pad && y0 >= p.y + pad && x1 <= p.x + p.w - pad && y1 <= p.y + p.h - pad;
      const centred = Math.abs((x0 + x1) / 2 - (p.x + p.w / 2)) / p.w < tol && Math.abs((y0 + y1) / 2 - (p.y + p.h / 2)) / p.h < tol;
      const keep = m.card ? [prev.corner, ...CORNERS].filter(Boolean).find((q) => clear(p, q)) : null;
      if (fits && centred && (!m.card || keep)) (c = p), (corner = keep), (zoom = prev.zoom);
    }
    return { cam: c, zoom, corner, spots: m.spots };
  }

  /** Plan every step of a lesson in order, so the camera only moves when a step needs it to. */
  frame(scenes) {
    this.size = `${this.host.clientWidth}x${this.host.clientHeight}`;
    this.scenes = scenes;
    this.plans = new Map();
    let prev = null;
    for (const s of scenes) this.plans.set(s, (prev = this.planFor(s, prev)));
  }
  plan(scene) {
    if (!this.plans.has(scene)) this.plans.set(scene, this.planFor(scene, null));
    return this.plans.get(scene);
  }

  /** `c` is the camera the lesson asks for; what the screen shows adds the reader's zoom and pan on top. */
  setCam(cam) {
    this.cam = cam;
    const c = applyView(cam, this.view);
    this.svg.setAttribute('viewBox', `${r2(c.x)} ${r2(c.y)} ${r2(c.w)} ${r2(c.h)}`);
    this.onCam?.();
    // the hud layer cancels the camera, so cards are placed in stage pixels
    this.L.hud.setAttribute('transform', `translate(${r2(c.x)} ${r2(c.y)}) scale(${(c.w / this.W).toFixed(5)})`);
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2;
    this.fade.setAttribute('cx', r2(cx));
    this.fade.setAttribute('cy', r2(cy));
    this.fade.setAttribute('r', r2(c.w * 0.56));
    this.fade.setAttribute('gradientTransform', `translate(${r2(cx)} ${r2(cy)}) scale(1 0.6) translate(${r2(-cx)} ${r2(-cy)})`);
  }

  /** A real layout change must not finish/restart the step's entrance or traffic clock. */
  retarget() {
    const plan = this.plan(this.scene);
    this.anim.cam.to = plan.cam;
    if (!this.cam) this.anim.cam.from = { ...plan.cam };
    for (const [id, raw] of Object.entries(this.scene.entities)) {
      if (raw.kind !== 'card') continue;
      const e = this.ents.get(id);
      if (!this.cards || !plan.corner) {
        if (e) this.drop(id);
        continue;
      }
      const card = full(raw), [sx, sy] = this.dock(plan.corner, card.bw * this.hud, (card.bh + 4) * this.hud);
      const layout = { corner: plan.corner, sx, sy };
      if (!e) this.add(id, { ...card, ...layout });
      else {
        Object.assign(e.cur, layout);
        if (e.tween) {
          Object.assign(e.tween.from, layout);
          Object.assign(e.tween.to, layout);
        }
        this.render(e);
      }
    }
  }

  /** After a planned resize: replan for the new box and glide the camera and the note card there. Traffic keeps running. */
  refit() {
    const s = `${this.host.clientWidth}x${this.host.clientHeight}`;
    if (s === this.size || !this.scene) return;
    this.size = s;
    this.frame(this.scenes);
    if (this.anim) return this.retarget();
    const plan = this.plan(this.scene), now = performance.now();
    for (const e of this.ents.values()) {
      if (e.cur.kind !== 'card' || !plan.corner || !this.cards) continue;
      const d = this.dock(plan.corner, e.cur.bw * this.hud, (e.cur.bh + 4) * this.hud);
      e.tween = { from: { ...e.cur }, to: { ...e.cur, corner: plan.corner, sx: d[0], sy: d[1] }, start: now, delay: 0, dur: DUR.move, ease: ease.inOut, redock: e.cur.corner === plan.corner };
    }
    this.anim = { cam: { from: { ...this.cam }, to: plan.cam, delay: 0, dur: DUR.move }, start: now, end: now + DUR.move, flows: this.scene.flows, spot: [] };
  }

  setView(v) {
    this.view = v;
    if (this.cam) this.setCam(this.cam);
    this.onView?.(v);
  }
  resetView() { this.setView({ z: 1, x: 0, y: 0 }); }
  select(id) {
    if (id === this.pick) return;
    this.pick = id;
    this.applyFocus();
    this.onPick?.(id);
  }
  zoomBy(k) { if (this.cam) this.setView(zoomAt(this.cam, this.view, k)); }

  // ---- scenes ----------------------------------------------------------------

  clear() {
    this.finish(true);
    for (const e of this.ents.values()) (e.el.remove(), e.overEl.remove());
    for (const k of this.links.values()) (k.el.remove(), k.label.remove());
    this.ents.clear();
    this.links.clear();
    this.clearPackets(true);
    this.flows = [];
    this.L.floor.innerHTML = '';
    this.select(null);
  }

  goTo(scene, { instant = false } = {}) {
    instant ||= this.reducedMotion;
    this.finish(true);
    this.clearPackets();
    this.flows = [];
    const now = performance.now(), plan = this.plan(scene), next = {};
    for (const [id, raw] of Object.entries(scene.entities)) {
      const e = full(raw);
      if (e.kind !== 'card') next[id] = e;
      else if (this.cards && plan.corner) {
        const d = this.dock(plan.corner, e.bw * this.hud, (e.bh + 4) * this.hud);
        next[id] = { ...e, corner: plan.corner, sx: d[0], sy: d[1] };
      }
    }
    const leaving = [...this.ents.keys()].filter((id) => !next[id]);
    const changed = Object.keys(next).filter((id) => this.ents.has(id) && !same(this.ents.get(id).cur, next[id]));
    const entering = Object.keys(next).filter((id) => !this.ents.has(id)).sort((a, b) => depth(next[a]) - depth(next[b]));
    const tMove = leaving.length ? DUR.exit * 0.55 : 0;
    const tEnter = changed.length ? tMove + DUR.move * 0.75 : leaving.length ? DUR.exit * 0.7 : 0;
    const ready = {}; // when each shape is settled enough for a link to reach it
    let end = 0;
    for (const id of leaving) {
      const e = this.ents.get(id);
      e.tween = { from: { ...e.cur }, to: { ...e.cur, opacity: 0, ...(LEAVE[e.cur.kind] || { lift: -22 }) }, start: now, delay: 0, dur: DUR.exit, ease: ease.inOut, remove: true };
      end = Math.max(end, DUR.exit);
    }
    for (const id of Object.keys(next)) {
      if (!this.ents.has(id)) continue;
      ready[id] = 0;
      if (!changed.includes(id)) continue;
      const e = this.ents.get(id), to = next[id];
      e.tween = {
        from: { ...e.cur }, to, start: now, delay: tMove, dur: DUR.move, ease: ease.inOut,
        tagSwap: !same(e.cur.tags, to.tags),
        labelSwap: !same([e.cur.label, e.cur.sub, e.cur.title, e.cur.lines, e.cur.nameAt], [to.label, to.sub, to.title, to.lines, to.nameAt]),
        redock: to.kind === 'card' && e.cur.corner === to.corner,
      };
      ready[id] = tMove + DUR.move;
      end = Math.max(end, ready[id]);
    }
    entering.forEach((id, i) => {
      const to = next[id], from = { ...to, opacity: 0, ...(ENTER[to.kind] || { lift: 120 }) }, delay = tEnter + i * DUR.stagger;
      this.add(id, from).tween = { from, to, start: now, delay, dur: DUR.enter, ease: ease.out, liftEase: ease.back, countEase: ease.inOut };
      ready[id] = delay + DUR.enter * 0.8;
      end = Math.max(end, delay + DUR.enter);
    });
    for (const [id, k] of this.links) if (!scene.links[id]) k.tween = { key: 'opacity', from: k.opacity, to: 0, start: now, delay: 0, dur: 300, remove: true };
    let n = 0;
    for (const [id, spec] of Object.entries(scene.links)) {
      if (this.links.has(id)) { this.links.get(id).spec = spec; continue; }
      const k = this.addLink(id, spec);
      const delay = Math.max(ready[spec.from] ?? 0, ready[spec.to] ?? 0, tMove + (changed.length ? DUR.move * 0.6 : 0)) + 60 + n++ * 90;
      k.draw = 0;
      k.tween = { key: 'draw', from: 0, to: 1, start: now, delay, dur: DUR.draw };
      end = Math.max(end, delay + DUR.draw);
    }
    this.scene = scene;
    if (this.pick && !scene.entities[this.pick]) this.select(null); // the picked node left the stage
    const camDelay = leaving.length ? DUR.exit * 0.4 : 0;
    end = Math.max(end, camDelay + DUR.move);
    this.anim = { cam: { from: { ...(this.cam || plan.cam) }, to: plan.cam, delay: camDelay, dur: DUR.move }, start: now, end: now + end, flows: scene.flows, nudge: !instant, spot: instant ? [] : [...entering, ...changed].filter((id) => next[id].kind !== 'card' && next[id].kind !== 'group') };
    this.applyFocus(); // after this.anim is set: a step's own focus waits until the step has landed
    if (instant) this.finish();
  }

  /** Jump to the end of the running transition. `silent` skips starting the traffic. */
  finish(silent = false) {
    if (!this.anim) return;
    for (const [id, e] of [...this.ents]) {
      if (!e.tween) continue;
      if (e.tween.remove) this.drop(id);
      else (e.cur = e.tween.to), (e.tween = null), this.render(e);
    }
    for (const [id, k] of [...this.links]) {
      if (!k.tween) continue;
      if (k.tween.remove) (k.el.remove(), k.label.remove(), this.links.delete(id));
      else (k[k.tween.key] = k.tween.to), (k.tween = null);
    }
    this.setCam(this.anim.cam.to);
    this.sort();
    this.updateLinks();
    const a = this.anim;
    this.anim = null;
    if (!silent) this.settle(a);
  }

  settle(a) {
    this.flows = a.flows.map((f) => ({ ...f, acc: 0.6 - (f.after || 0) * f.rate, n: 0 })); // `after`: the first packet waits, so one flow reads as the answer to another
    for (const id of a.spot) this.spotlight(id);
    if (a.spot.length || a.nudge) this.nudge(this.scene.fx);
    this.applyFocus();
    this.onSettle?.();
  }

  add(id, cur) {
    const body = el('g', { 'data-id': id, class: `ent ent--${cur.kind}` }), over = el('g', { 'data-id': id });
    (cur.kind === 'group' ? this.L.floor : this.L.ents).appendChild(body);
    (cur.kind === 'card' ? this.L.hud : this.L.over).appendChild(over);
    const e = { id, cur, el: body, overEl: over, poly: null, tween: null };
    this.ents.set(id, e);
    this.render(e);
    return e;
  }
  drop(id) {
    const e = this.ents.get(id);
    e.el.remove();
    e.overEl.remove();
    this.ents.delete(id);
  }
  render(e) {
    const r = RENDER[e.cur.kind](e.cur);
    e.el.innerHTML = this.markup(r.body);
    e.overEl.innerHTML = this.markup(e.cur.kind === 'card' ? `<g transform="translate(${r2(e.cur.sx)} ${r2(e.cur.sy)}) scale(${r2(this.hud)})">${r.over}</g>` : r.over);
    e.poly = r.poly;
  }
  /** Shapes further back are painted first. */
  sort() {
    const order = [...this.ents.values()].filter((e) => e.el.parentNode === this.L.ents).sort((a, b) => depth(a.cur) - depth(b.cur));
    const now = [...this.L.ents.children];
    if (order.some((e, i) => now[i] !== e.el)) for (const e of order) this.L.ents.appendChild(e.el);
  }
  /** A ring on the floor under a shape that is new or has changed. */
  spotlight(id) {
    const e = this.ents.get(id);
    if (!e) return;
    const [x0, x1, y0, y1] = footprint(e.cur), o = 0.6;
    const ring = el('path', { class: 'spot', d: roundPoly([P(x0 - o, y0 - o), P(x0 - o, y1 + o), P(x1 + o, y1 + o), P(x1 + o, y0 - o)], 7) });
    this.L.floor.appendChild(ring);
    this.delay(() => ring.remove(), 1600);
  }

  /** Redraw everything after the theme changed. */
  retheme() {
    this.svg.querySelector('.defs-theme').innerHTML = this.markup(defs());
    for (const e of this.ents.values()) this.render(e);
    for (const k of this.links.values()) k.text = null;
    this.updateLinks();
  }

  /**
   * Spotlight the hovered node: what it takes part in stays bright (its links drawn heavier), the rest
   * turns grey and sinks back, the stage darkens a little, and the node itself gets a ring and a glow.
   */
  applyFocus() {
    const f = this.hover ?? this.pick, e0 = this.scene && this.scene.entities[f];
    // the reader's hover or pick wins; otherwise the step's own focus, if it has one, holds the eye
    this.lit = e0 && e0.kind !== 'group' && e0.kind !== 'card' ? related(this.scene, f) : this.stepFocus();
    const on = !!this.lit, dim = (id) => on && !this.lit.has(id);
    this.svg.classList.toggle('is-focus', on);
    for (const e of this.ents.values()) {
      const d = dim(e.id) && e.cur.kind !== 'group' && e.cur.kind !== 'card'; // zones and the note card stay as context
      e.el.classList.toggle('is-dim', d);
      e.overEl.classList.toggle('is-dim', d);
      e.el.classList.toggle('is-hover', on && e.id === f);
    }
    for (const k of this.links.values()) {
      for (const n of [k.el, k.label]) n.classList.toggle('is-dim', dim(k.id));
      k.el.classList.toggle('is-lit', on && this.lit.has(k.id));
    }
    for (const p of this.packets) p.el.classList.toggle('is-dim', this.dimRoute(p.route));
    this.ring?.remove();
    this.ring = null;
    const h = on && this.ents.get(f);
    if (h) {
      const [x0, x1, y0, y1] = footprint(h.cur), o = 0.9;
      this.ring = el('path', { class: 'focus-ring', d: roundPoly([P(x0 - o, y0 - o), P(x0 - o, y1 + o), P(x1 + o, y1 + o), P(x1 + o, y0 - o)], 8) });
      this.L.floor.appendChild(this.ring);
    }
  }
  dimRoute(route) { return !!this.lit && !route.every((id) => this.lit.has(id)); }
  /** What `scene.focus` keeps bright once the step has landed: the named nodes and links, and links between named nodes. */
  stepFocus() {
    const s = this.scene;
    if (!s?.focus || this.anim) return null;
    const lit = new Set(s.focus);
    for (const [id, k] of Object.entries(s.links)) if (lit.has(k.from) && lit.has(k.to)) lit.add(id);
    for (const id of s.focus) if (s.links[id]) lit.add(s.links[id].from).add(s.links[id].to);
    return lit;
  }
  /** One-off nudge when a step lands, like the reference site's hop / shake / squash. CSS animates the inner group. */
  nudge(fx) {
    for (const [id, kind] of Object.entries(fx || {})) {
      const g = this.ents.get(id)?.el;
      if (!g) continue;
      g.classList.remove('fx-hop', 'fx-shake', 'fx-squash');
      void g.getBBox(); // restart the animation when the same nudge repeats
      g.classList.add(`fx-${kind}`);
      this.delay(() => g.classList.remove(`fx-${kind}`), 700);
    }
  }

  // ---- links -----------------------------------------------------------------

  addLink(id, spec) {
    const path = el('path', { class: 'link' }), label = el('g', { class: 'link-label' });
    this.L.links.appendChild(path);
    this.L.over.appendChild(label);
    const k = { id, spec, el: path, label, draw: 1, opacity: 1, tween: null, len: 0, text: null };
    this.links.set(id, k);
    return k;
  }

  updateLinks() {
    const shape = Object.fromEntries([...this.ents].map(([id, e]) => [id, e.poly]));
    const spots = this.plans.get(this.scene)?.spots || {};
    for (const k of this.links.values()) {
      const s = k.spec;
      if (!this.ents.has(s.from) || !this.ents.has(s.to)) continue;
      const curve = s.curve && trimCurve(s.curve, shape[s.from], shape[s.to]);
      const pts = curve ? null : this.path(s, shape);
      k.el.setAttribute('d', curve ? `M${curve.points[0]} Q${curve.points[1]} ${curve.points[2]}` : roundLine(pts, 9));
      const kind = this.embedded && s.kind ? ` flow-kind-${s.kind}` : '';
      k.el.setAttribute('class', `link link--${s.style}${kind}${!this.lit ? '' : this.lit.has(k.id) ? ' is-lit' : ' is-dim'}`);
      k.label.setAttribute('class', `link-label${kind}${!this.lit ? '' : this.lit.has(k.id) ? ' is-lit' : ' is-dim'}`);
      k.len = k.el.getTotalLength();
      const arrow = `url(#${this.prefix}${kind ? 'arrow-flow' : s.style === 'off' ? 'arrow-muted' : 'arrow'})`;
      const heads = k.draw > 0.97 && s.style !== 'beat' && s.style !== 'cut'; // arrowheads appear once the line has arrived
      k.el.setAttribute('marker-end', heads && s.heads !== 'none' ? arrow : '');
      k.el.setAttribute('marker-start', heads && s.heads === 'both' ? arrow : '');
      if (k.draw < 1 && s.style === 'solid') {
        // a dash as long as the line, slid back along it, makes the line appear to draw itself
        k.el.style.strokeDasharray = `${r2(k.len)} ${r2(k.len)}`;
        k.el.style.strokeDashoffset = r2(k.len * (1 - k.draw));
        k.el.style.opacity = 1;
      } else {
        k.el.style.strokeDasharray = '';
        k.el.style.strokeDashoffset = '';
        k.el.style.opacity = r2(k.opacity * (s.style === 'solid' ? 1 : clamp01(k.draw * 1.4)));
      }
      if (!s.label) { if (k.text !== null) (k.label.innerHTML = ''), (k.text = null); continue; }
      if (k.text !== s.label) (k.label.innerHTML = this.markup(pill(0, 0, s.label, { size: 9.5 }))), (k.text = s.label);
      const spot = spots[k.id] || { t: 0.5, side: 1, extra: 0 };
      const at = curve && s.labelAt ? curveLabel(s, curve) : labelSpot(pts || this.path(s, shape), pillW(s.label, 9.5), spot.side, spot.t, spot.extra);
      k.label.setAttribute('transform', `translate(${r2(at.cx)} ${r2(at.cy)}) scale(${s.labelAt?.scale ?? 1})`);
      k.label.style.opacity = r2(clamp01((k.draw - 0.6) / 0.4) * k.opacity);
    }
  }

  // ---- traffic ---------------------------------------------------------------

  clearPackets(now = false) {
    for (const p of this.packets) now ? p.el.remove() : (p.el.classList.add('pkt--leave'), this.delay(() => p.el.remove(), 260));
    this.packets = [];
  }
  spawn(f) {
    // a hop with several links takes them in turn: packet n follows choice n of every hop
    const route = f.route.map((h) => (Array.isArray(h) ? h[f.n % h.length] : h));
    f.n += 1;
    if (!route.every((id) => this.links.has(id))) return;
    const g = el('g', { class: `pkt pkt--${f.kind}` });
    g.innerHTML = (SQUARE.has(f.kind) ? '<rect x="-4.8" y="-4.8" width="9.6" height="9.6" rx="2.4"/>' : `<circle r="${f.kind === 'ping' ? 3.6 : 4.3}"/>`)
      // a named packet carries its name above it, like the reference site's packet tag: the reader sees what travels
      + (f.label ? `<g class="pkt__tag" transform="translate(0 -15)">${this.markup(pill(0, 0, f.label))}</g>` : '');
    g.style.opacity = 0;
    if (this.dimRoute(route)) g.classList.add('is-dim');
    this.L.packets.appendChild(g);
    this.packets.push({ route, seg: 0, d: 0, kind: f.kind, el: g, back: false, bounce: f.bounce, dwell: 0, speed: f.speed, hold: f.hold, fresh: true });
  }
  burst(x, y, kind) {
    const g = el('g', { class: `fx fx--${kind}`, transform: `translate(${r2(x)} ${r2(y)})` });
    g.innerHTML = kind === 'fail' ? '<circle r="5" class="fx-ring"/><path d="M-3.6,-3.6 L3.6,3.6 M3.6,-3.6 L-3.6,3.6" class="fx-x"/>' : '<circle r="4.3" class="fx-ring"/>';
    this.L.packets.appendChild(g);
    this.delay(() => g.remove(), 700);
  }
  stepPackets(dt) {
    for (const f of this.flows) for (f.acc += dt * f.rate; f.acc >= 1; f.acc -= 1) this.spawn(f);
    this.packets = this.packets.filter((p) => {
      if (p.dwell > 0) {
        p.dwell -= dt;
        if (p.dwell > 0) return true;
        p.el.style.opacity = 1;
        if (p.back) (p.el.classList.remove('pkt--held'), p.el.classList.add('pkt--back'));
      }
      const k = this.links.get(p.route[p.seg]);
      if (!k || !k.len) return p.el.remove(), false;
      p.d += SPEED * p.speed * (PACE[p.kind] || 1) * dt;
      const heads = k.spec.style === 'beat' || k.spec.style === 'cut' ? 'none' : k.spec.heads;
      let a = heads === 'both' ? HEAD : 0, b = k.len - (heads === 'none' ? 0 : HEAD);
      if (b - a < 10) (a = 0), (b = k.len);
      if (p.d >= b - a) {
        const at = k.el.getPointAtLength(p.back ? a : b);
        if (!p.back && Math.random() < k.spec.fail) return this.burst(at.x, at.y, 'fail'), p.el.remove(), false;
        const hop = () => ((p.d = 0), (p.dwell = 0.16), (p.el.style.opacity = 0), true); // unseen while it crosses a shape
        if (!p.back && p.seg < p.route.length - 1) return (p.seg += 1), hop();
        if (p.bounce && !p.back) {
          p.back = true;
          p.d = 0;
          p.hold ? ((p.dwell = p.hold), p.el.classList.add('pkt--held')) : p.el.classList.add('pkt--back');
          return true;
        }
        if (p.back && p.seg > 0) return (p.seg -= 1), hop();
        return this.burst(at.x, at.y, 'ok'), p.el.remove(), false;
      }
      const at = k.el.getPointAtLength(p.back ? b - p.d : a + p.d);
      p.el.setAttribute('transform', `translate(${r2(at.x)} ${r2(at.y)})`);
      if (p.fresh) (p.fresh = false), (p.el.style.opacity = 1);
      return true;
    });
  }

  // ---- frame loop ------------------------------------------------------------

  tick(now) {
    const elapsed = now - this.last;
    if (this.paused) {
      this.last = now;
      if (this.anim) {
        this.anim.start += elapsed;
        this.anim.end += elapsed;
        for (const e of this.ents.values()) if (e.tween) e.tween.start += elapsed;
        for (const k of this.links.values()) if (k.tween) k.tween.start += elapsed;
      }
      return;
    }
    const dt = Math.min(0.05, (now - this.last) / 1000); // a tab that was in the background must not jump ahead
    this.last = now;
    if (this.anim) {
      const c = this.anim.cam, t = ease.inOut(clamp01((now - this.anim.start - c.delay) / c.dur));
      this.setCam({ x: lerp(c.from.x, c.to.x, t), y: lerp(c.from.y, c.to.y, t), w: lerp(c.from.w, c.to.w, t), h: lerp(c.from.h, c.to.h, t) });
      let moved = false;
      for (const [id, e] of [...this.ents]) {
        const tw = e.tween;
        if (!tw) continue;
        const raw = (now - tw.start - tw.delay) / tw.dur;
        if (raw < 0) continue;
        const k = clamp01(raw), cur = tw.remove || k >= 0.5 ? { ...tw.to } : { ...tw.from }; // text and colour switch at the halfway point
        for (const key in tw.to) {
          const a = tw.from[key], b = tw.to[key];
          if (typeof a !== 'number' || typeof b !== 'number' || (key === 'meter' && (a < 0 || b < 0))) continue;
          cur[key] = lerp(a, b, key === 'lift' && tw.liftEase ? tw.liftEase(k) : key === 'count' && tw.countEase ? tw.countEase(k) : tw.ease(k));
        }
        // text that changes fades out before the halfway point and back in after it
        const fade = k < 0.5 ? 1 - clamp01(k / 0.42) : clamp01((k - 0.55) / 0.4);
        if (tw.tagSwap) cur.tagFade = fade;
        if (tw.labelSwap) cur.labelFade = fade;
        if (tw.redock) [cur.sx, cur.sy] = this.dock(cur.corner, cur.bw * this.hud, (cur.bh + 4) * this.hud); // stay in the corner while the size changes
        e.cur = cur;
        this.render(e);
        moved = true;
        if (k >= 1) tw.remove ? this.drop(id) : ((e.cur = tw.to), (e.tween = null), this.render(e));
      }
      for (const [id, k] of [...this.links]) {
        const tw = k.tween;
        if (!tw) continue;
        const t2 = clamp01((now - tw.start - tw.delay) / tw.dur);
        k[tw.key] = lerp(tw.from, tw.to, ease.inOut(t2));
        if (t2 >= 1) tw.remove ? (k.el.remove(), k.label.remove(), this.links.delete(id)) : (k.tween = null);
      }
      if (moved) this.sort();
      this.updateLinks();
      if (now >= this.anim.end) {
        const a = this.anim;
        this.anim = null;
        this.updateLinks();
        this.settle(a);
      }
    }
    if (!this.reducedMotion) this.stepPackets(dt);
  }
}
