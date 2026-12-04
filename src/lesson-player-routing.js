// Academy scene.js owns this geometry: iso(), layout(), flowPath() and label candidates.
// Keep the existing Academy normalization; terminal clipping belongs to the renderer.
export const ACADEMY_SCALE = .8;
const scale = point => point.map(v => v * ACADEMY_SCALE);
const overlap = (a, b, m = 0) => Math.max(0, Math.min(a.x + a.w + m, b.x + b.w + m) - Math.max(a.x - m, b.x - m))
  * Math.max(0, Math.min(a.y + a.h + m, b.y + b.h + m) - Math.max(a.y - m, b.y - m));
const point = ([a, c, b], t) => a.map((v, i) => (1 - t) ** 2 * v + 2 * (1 - t) * t * c[i] + t * t * b[i]);

export function academyLayout(actors) {
  const positions = {}, bodies = {}, names = {}, placed = [];
  for (const a of actors) {
    const p = positions[a.id] = [(a.x - a.y) * 102, (a.x + a.y) * 59];
    bodies[a.id] = { x: p[0] - 50, y: p[1] - 68, w: 100, h: 114 };
  }
  for (const a of actors) {
    const [x, y] = positions[a.id];
    const w = Math.max(72, Math.min(230, Math.max(a.label.length * 7.4, (a.sub || '').length * 6.2) + 24)), h = a.sub ? 38 : 24;
    const candidates = [[x - w / 2, y + 52], [x + 58, y - h / 2 + 6], [x - 58 - w, y - h / 2 + 6],
      [x - w / 2, y - 76 - h], [x + 54, y + 40], [x - 54 - w, y + 40]];
    let best, cost = Infinity;
    candidates.forEach(([x, y], i) => {
      const box = { x, y, w, h };
      const score = i * .5 + actors.reduce((sum, other) => sum + (other.id === a.id ? 0 : overlap(box, bodies[other.id], 6) * 10), 0)
        + placed.reduce((sum, other) => sum + overlap(box, other, 6) * 10, 0);
      if (score < cost) { best = box; cost = score; }
    });
    names[a.id] = best;
    placed.push(best);
  }
  const boxes = [...Object.values(bodies), ...placed];
  const frame = [Math.min(...boxes.map(b => b.x)) - 34, Math.min(...boxes.map(b => b.y)) - 34,
    Math.max(...boxes.map(b => b.x + b.w)) + 34, Math.max(...boxes.map(b => b.y + b.h)) + 34];
  return { positions, bodies, names, frame, scaledFrame: scale(frame) };
}

/** Exact source quadratic. k is active-step order, or raw cumulative history order. */
export function academyCurve(layout, flow, k) {
  const [ax, ay] = layout.positions[flow.from], [bx, by] = layout.positions[flow.to];
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  const start = [ax + dx / len * 46, ay - 6 + dy / len * 46 * .6];
  const end = [bx - dx / len * 46, by - 6 - dy / len * 46 * .6];
  const bend = (k % 2 ? -1 : 1) * Math.min(60, len * .16), normal = [-dy / len, dx / len];
  const control = start.map((v, i) => (v + end[i]) / 2 + normal[i] * bend);
  return [start, control, end].map(scale);
}

/** Only exact reversed active curves separate: ±3 legacy units, perpendicular to travel. */
export function separateOpposingCurves(links) {
  const originals = links.map(k => k.curve);
  const samePoint = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 1e-7);
  links.forEach((link, i) => {
    const p = originals[i];
    if (!links.some((other, j) => j !== i && other.from === link.to && other.to === link.from
      && p.every((v, k) => samePoint(v, originals[j][2 - k])))) return;
    const dx = p[2][0] - p[0][0], dy = p[2][1] - p[0][1], len = Math.hypot(dx, dy) || 1;
    const offset = [-dy / len * 3 * ACADEMY_SCALE, dx / len * 3 * ACADEMY_SCALE];
    link.curve = p.map(v => v.map((n, axis) => n + offset[axis]));
  });
}

/** Source label candidate order/cost, on the same quadratic that Stage draws. */
export function placeAcademyLabels(layout, visible, links) {
  const obstacles = [...visible].flatMap(id => [layout.bodies[id], layout.names[id]]);
  const [x0, y0, x1, y1] = layout.frame;
  for (const link of links) {
    if (!link.label) continue;
    const curve = link.curve.map(p => p.map(v => v / ACADEMY_SCALE));
    // Source uses actor-centre direction, not the anisotropically inset endpoints.
    const from = layout.positions[link.from], to = layout.positions[link.to];
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]) || 1;
    const nx = -(to[1] - from[1]) / len, ny = (to[0] - from[0]) / len;
    const w = Math.max(56, link.label.length * 6.7 + 24), h = 24;
    let best, bestCost = Infinity;
    [.5, .42, .58, .34, .66, .26, .74, .18, .82].forEach((t, ti) => {
      const q = point(curve, t);
      [0, 18, -18, 34, -34, 52, -52].forEach((o, oi) => {
        const box = { x: Math.max(x0 + 4, Math.min(x1 - w - 4, q[0] + nx * o - w / 2)),
          y: Math.max(y0 + 4, Math.min(y1 - h - 4, q[1] + ny * o - h / 2)), w, h };
        const cost = ti * 2 + oi * 3 + obstacles.reduce((sum, r) => sum + overlap(box, r, 4) * 10, 0);
        if (cost < bestCost) { bestCost = cost; best = { box, t, offset: scale([box.x + w / 2 - q[0], box.y + h / 2 - q[1]]) }; }
      });
    });
    obstacles.push(best.box);
    link.labelAt = { t: best.t, offset: best.offset, scale: ACADEMY_SCALE };
  }
}
