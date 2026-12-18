import { htmlToRich, richText } from '../packages/lesson-player/src/rich.js';
import { ACADEMY_SCALE, academyLayout, academyCurve, separateOpposingCurves, placeAcademyLabels } from './lesson-player-routing.js';
import { full, RENDER } from '../packages/lesson-player/src/iso.js';

// Academy icons describe roles, not infrastructure types. Retain that meaning in
// the glyph/metadata; only database and explicit people icons select special shapes.
const ACTORS = {
  person: ['people', 'user', 'Con người', 'green'], team: ['people', 'users', 'Nhóm người', 'green'],
  farmer: ['people', 'sprout', 'Nhà nông', 'green'], buyer: ['people', 'shopping-bag', 'Người mua', 'green'],
  database: ['store', 'database', 'Kho dữ liệu', 'purple'],
  coop: ['box', 'warehouse', 'Hợp tác xã', 'green'], factory: ['box', 'factory', 'Nhà máy', 'orange'],
  company: ['box', 'building-2', 'Doanh nghiệp', 'blue'], bank: ['box', 'landmark', 'Tài chính / ngân hàng', 'teal'],
  money: ['box', 'banknote', 'Tiền / tài khoản', 'green'], shield: ['box', 'shield-check', 'Kiểm soát', 'yellow'],
  server: ['box', 'server', 'Hệ thống', 'blue'], queue: ['box', 'list-tree', 'Hàng đợi', 'purple'],
  warehouse: ['box', 'warehouse', 'Kho hàng', 'orange'], truck: ['box', 'truck', 'Vận chuyển', 'orange'],
  ship: ['box', 'ship', 'Vận chuyển', 'blue'], shop: ['box', 'store', 'Cửa hàng', 'orange'],
  globe: ['box', 'globe', 'Thị trường', 'teal'], contract: ['box', 'file-text', 'Chứng từ', 'purple'],
  customs: ['box', 'landmark', 'Hải quan', 'gray'], phone: ['box', 'smartphone', 'Thiết bị', 'blue'],
  laptop: ['box', 'laptop', 'Thiết bị', 'blue'], cloud: ['box', 'cloud', 'Dịch vụ', 'blue'],
  chart: ['box', 'chart-column', 'Báo cáo', 'yellow'], scale: ['box', 'scale', 'Cân đo', 'gray'],
  qr: ['box', 'qr-code', 'Mã truy xuất', 'gray'],
};
const FLOWS = {
  money: ['res', 'Tiền'], goods: ['heavy', 'Hàng hoá'], doc: ['alt', 'Chứng từ'],
  data: ['req', 'Dữ liệu'], request: ['ping', 'Yêu cầu'], event: ['msg', 'Sự kiện'], risk: ['bad', 'Rủi ro'],
};
const CHAPTERS = {
  problem: ['problem', 'Vấn đề'], concept: ['insight', 'Khái niệm'], how: ['technique', 'Cách vận hành'],
  case: ['tradeoff', 'Tình huống'], risk: ['problem', 'Rủi ro'], recap: ['recap', 'Tóm tắt'],
};
const text = html => richText(htmlToRich(html));
const element = (tag, children) => ({ tag, children });
const rich = html => ({ rich: htmlToRich(html) });
const toGrid = ([x, y]) => [x / 28 + y / 14, x / 28 - y / 14];
const flowKey = flow => JSON.stringify([flow.from, flow.to, flow.kind]);

function labelLines(label) {
  const words = label.split(/\s+/);
  if (words.length < 2 || label.length <= 12) return [label];
  let split = 1;
  for (let i = 2; i < words.length; i++) {
    if (Math.abs(words.slice(0, i).join(' ').length - words.slice(i).join(' ').length)
      < Math.abs(words.slice(0, split).join(' ').length - words.slice(split).join(' ').length)) split = i;
  }
  return [words.slice(0, split).join(' '), words.slice(split).join(' ')];
}

/** Convert Python-enriched Academy scene data; never read or write learner state. */
export function adaptAcademyScene(lesson, scene, { levelLabel, tags = {}, flowLabels = {} } = {}) {
  // Step tags and flow names follow the original player (window.Scenes.TAGS / FLOW) when the host passes them.
  const tagLabel = (tag, fallback) => tags[tag] || fallback;
  const flowLabel = (kind) => flowLabels[kind] || FLOWS[kind][1];
  const nodes = {}, entities = {};
  const metrics = scene.metrics || [];
  const layout = academyLayout(scene.actors);
  for (const actor of scene.actors) {
    const [kind, icon, kindLabel, color] = ACTORS[actor.icon] || ['box', actor.icon, actor.icon || 'Thành phần', 'gray'];
    // The same uniform projection applies to actors, curves, labels and the fixed frame.
    const position = layout.positions[actor.id].map(v => v * ACADEMY_SCALE);
    const [x, y] = toGrid(position);
    nodes[actor.id] = { kind, icon, kindLabel, color, label: actor.label, about: actor.sub || '', academyIcon: actor.icon };
    entities[actor.id] = {
      kind, icon, color, x, y, label: kind === 'box' ? labelLines(actor.label) : actor.label,
      ...(kind === 'box' ? { s: 5, h: 50 } : kind === 'people' ? { w: 5, d: 5, count: actor.icon === 'team' ? 3 : 1 } : { r: 2, h: 44 }),
    };
  }

  const links = {}, routes = new Map(), kinds = new Set();
  for (const step of scene.steps) for (const flow of step.flows || []) {
    const key = flowKey(flow);
    kinds.add(flow.kind);
    if (routes.has(key)) continue;
    const id = `flow-${routes.size}`;
    routes.set(key, { id, from: flow.from, to: flow.to });
    links[id] = { from: flow.from, to: flow.to, about: `${flowLabel(flow.kind)}: ${flow.label || ''}`, academyKind: flow.kind };
  }

  const visible = new Set(), history = [], values = {};
  const steps = scene.steps.map((step, index) => {
    for (const id of step.show || []) visible.add(id);
    for (const id of step.hide || []) visible.delete(id);
    Object.assign(values, step.metrics);
    const alerts = new Set(step.alert || []);
    const present = Object.fromEntries([...visible].map(id => [id, {
      ...entities[id], heat: alerts.has(id) ? 1 : 0,
      tags: alerts.has(id) ? [{ text: 'Cảnh báo', tone: 'red', icon: 'triangle-alert' }] : [],
    }]));
    const sceneLinks = {};
    const seen = new Set();
    history.forEach((flow, k) => {
      const key = flowKey(flow);
      if (seen.has(key) || !visible.has(flow.from) || !visible.has(flow.to)) return;
      seen.add(key);
      const { id, ...route } = routes.get(key);
      sceneLinks[`history-${id}`] = { ...route, curve: academyCurve(layout, flow, k),
        kind: FLOWS[flow.kind][0], style: 'off', heads: 'none', label: '', fail: 0, history: true };
    });
    const flows = [], active = [];
    (step.flows || []).forEach((flow, k) => {
      const key = flowKey(flow), { id, ...route } = routes.get(key);
      if (visible.has(flow.from) && visible.has(flow.to)) {
        sceneLinks[id] = { ...route, curve: academyCurve(layout, flow, k), kind: FLOWS[flow.kind][0],
          style: flow.kind === 'risk' ? 'dashed' : 'solid', heads: 'end', label: flow.label || '', fail: 0 };
        active.push(sceneLinks[id]);
        flows.push({ route: [id], kind: FLOWS[flow.kind][0], rate: 1, speed: 1, hold: 0, after: 0, bounce: false });
      }
      history.push(flow);
    });
    separateOpposingCurves(active);
    placeAcademyLabels(layout, visible, active);
    const body = [rich(step.body)];
    // Actor descriptions (`sub`) are visible text on main; keep them readable without the pointer-only popover.
    if (index === 0) {
      const described = scene.actors.filter(actor => actor.sub);
      if (described.length) body.push({ rich: [element('h3', ['Thành phần']), element('ul', described.map(actor => element('li', [element('strong', [actor.label]), ': ', actor.sub])))] });
    }
    if (index === 0 && lesson.goals?.length) body.push({ rich: [element('h3', ['Mục tiêu bài gốc']), element('ul', lesson.goals.map(goal => element('li', htmlToRich(goal))))] });
    if (step.card) {
      const card = step.card;
      body.push({ rich: [element('table', [
        element('caption', [card.title || 'Thẻ ghi nhớ']),
        element('tbody', card.rows.map(row =>
          element('tr', row.map(cell => element('td', htmlToRich(cell)))))),
      ]), ...(card.foot ? [element('p', htmlToRich(card.foot))] : [])] });
    }
    // `user_sees`, `code` and `predict` are not rendered or validated on main, so the preview leaves them out too.
    if (step.cite?.length) body.push({ rich: [element('h3', ['Trong code']), element('ul', step.cite.map(cite => element('li', htmlToRich(cite))))] });
    if (index === scene.steps.length - 1 && lesson.sources?.length) body.push({ rich: [element('h3', ['Nguồn của bài học']), element('ul', lesson.sources.map(source => element('li', htmlToRich(source))))] });
    const [chapter, defaultLabel] = CHAPTERS[step.tag] || ['setup', step.tag || 'Bước'];
    const chapterLabel = tagLabel(step.tag, defaultLabel);
    return {
      short: step.short || step.title, title: step.title, chapter, chapterLabel, body,
      callout: step.key ? { kind: 'insight', content: htmlToRich(step.key) } : null,
      changes: (step.changes || []).map(change => `~ ${text(change)}`),
      metrics: Object.fromEntries(metrics.map(metric => [metric.id, `${values[metric.id] ?? '—'}${metric.unit ? ` ${metric.unit}` : ''}`])),
      scene: {
        entities: present, links: sceneLinks, flows, frame: layout.scaledFrame,
        // Keep authored focus, but never dim the direction currently being taught.
        // Shared stepFocus expands focused link IDs to their source/target nodes.
        focus: step.focus?.length ? [...new Set([...step.focus, ...flows.flatMap(flow => flow.route)])] : null,
      },
    };
  });
  // Keep one source-derived frame, extending it only where new silhouettes/name/status pills need room.
  for (const step of steps) for (const raw of Object.values(step.scene.entities)) {
    for (const b of RENDER[raw.kind](full(raw)).tight) {
      layout.scaledFrame[0] = Math.min(layout.scaledFrame[0], b[0] - 4);
      layout.scaledFrame[1] = Math.min(layout.scaledFrame[1], b[1] - 4);
      layout.scaledFrame[2] = Math.max(layout.scaledFrame[2], b[2] + 4);
      layout.scaledFrame[3] = Math.max(layout.scaledFrame[3], b[3] + 4);
    }
  }
  return {
    id: lesson.id, title: scene.title || lesson.title, summary: text(scene.subtitle || lesson.summary),
    level: lesson.level, levelLabel, minutes: lesson.minutes, parts: [], nodes, links, steps,
    metrics: metrics.map(metric => ({ id: metric.id, label: metric.label, unit: '' })),
    legend: [...kinds].map(kind => ({ kind: FLOWS[kind][0], label: flowLabel(kind) })),
    labels: { changes: 'Điều vừa thay đổi', goals: 'Bạn sẽ hiểu' },
    goals: (scene.learn || []).map((goal, index) => {
      const learned = scene.steps.findIndex(step => (step.learned || []).includes(index));
      return { text: text(goal), step: learned < 0 ? steps.length + 1 : learned + 1 };
    }),
  };
}
