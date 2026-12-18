import css from './style.css';
import embeddedCss from './embedded.css';
import { themedSvg } from './embedded-theme.js';
import { Stage } from './stage.js';
import { sequenceSvg } from './sequence.js';
import { icon, esc, darkCss, uid } from './iso.js';
import { CHAPTERS, CALLOUTS, RELAYOUT_MS } from './config.js';
import { acquireFont } from './font.js';
import { renderRich } from './rich.js';

const mounted = new WeakMap();
const darkCssText = css.replace(/([^{}]*)\{([^{}]*)\}/g, (rule, sel, body) =>
  /\.(pkt|lg)\b/.test(sel) ? `${sel}{${body.replace(/stroke: #[0-9a-fA-F]{3,8}\b/g, (m) => m.replace(/#\w+/, darkCss))}}` : rule.replace(/#[0-9a-fA-F]{3,8}\b/g, darkCss));
const embeddedDarkCssText = embeddedCss.replace(/([^{}]*)\{([^{}]*)\}/g, (rule, _selector, body) =>
  body.includes('--lp-flow-') ? rule : rule.replace(/#[0-9a-fA-F]{3,8}\b/g, darkCss));

/** Mount a compiled IsoLearn lesson. All step indices are zero-based. */
export function mount(host, { lesson, initialStep = 0, theme = 'light', compact = false, embedded = false, onStep } = {}) {
  if (!(host instanceof HTMLElement)) throw new TypeError('mount requires an HTMLElement');
  if (!lesson?.steps?.length) throw new TypeError('lesson must contain compiled steps');
  if (mounted.has(host)) throw new Error('Destroy the existing player before mounting again');
  if (!['light', 'dark'].includes(theme)) throw new TypeError('theme must be light or dark');
  if (!Number.isInteger(initialStep) || initialStep < 0 || initialStep >= lesson.steps.length) throw new RangeError('initialStep is out of range');
  const container = document.createElement('div');
  host.appendChild(container);
  const root = container.attachShadow({ mode: 'open' });
  const $ = (s) => root.querySelector(s);
  const $$ = (s) => root.querySelectorAll(s);
  const events = new AbortController();
  const listen = (target, type, fn, options = {}) => target.addEventListener(type, fn, { ...options, signal: events.signal });
  const frames = new Set();
  let destroyed = false;
  const requestFrame = (fn) => { const id = requestAnimationFrame((now) => { frames.delete(id); if (!destroyed) fn(now); }); frames.add(id); return id; };
  const releaseFont = acquireFont();
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const state = { step: initialStep, seq: false };
  const cur = () => ({ lesson });
  const I = (name, size = 14, stroke = 2, cls = '') =>
    `<svg class="i ${cls}" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${icon(name, size / 2, size / 2, size, { stroke, color: 'currentColor' })}</svg>`;
const CHAPTER_TONE = { setup: 'sand', problem: 'red', technique: 'blue', solution: 'green', insight: 'violet', tradeoff: 'amber', recap: 'ink' };
const CALLOUT_ICON = { tip: 'lightbulb', insight: 'sparkles', warn: 'triangle-alert', next: 'arrow-right' };
const LEVEL = { beginner: 'Cơ bản', intermediate: 'Trung cấp', advanced: 'Nâng cao' };
root.innerHTML = `<style>${css}</style><style id="dark-style"></style>${embedded ? `<style id="embedded-style">${theme === 'dark' ? embeddedDarkCssText : embeddedCss}</style>` : ''}<div class="window" tabindex="0" role="region" aria-label="Trình phát bài học">
${embedded ? '' : `<header class="topbar"><span class="brand">${I('layers', 22, 2.2)}<span>Lesson player</span></span><button id="theme" class="tool theme-btn"></button></header>`}
<div class="body">
<main class="sheet"><div id="head" class="lesson-head"></div>
<section class="card stage"><div id="hud" class="stage__hud"></div>
<div class="stage__tools"><button id="replay" class="tool" title="Chạy lại bước này (R)">${I('rotate-ccw', 13, 2.2)}<span>Chạy lại</span></button><button id="pause" class="tool" title="Dừng chuyển động (Space)"></button><button id="seq-btn" class="tool" title="Xem theo thứ tự thời gian (V)">${I('arrow-down-up', 13, 2.2)}<span>Tuần tự</span></button><button id="full" class="tool tool--icon"></button></div>
<div class="stage__viewport"><div id="canvas" class="stage__canvas"></div><div id="seq" class="seqview" aria-hidden="true"></div></div><div id="legend" class="stage__legend"></div>
<div class="stage__zoom"><button id="zoom-out" class="tool tool--icon" title="Thu nhỏ (-)">${I('zoom-out', 14, 2.2)}</button><button id="zoom-fit" class="tool zoom__pct" title="Vừa khung (0, hoặc nhấp đúp vào sơ đồ)"></button><button id="zoom-in" class="tool tool--icon" title="Phóng to (+)">${I('zoom-in', 14, 2.2)}</button></div>
<div id="pop" class="pop" role="dialog" aria-label="Giải thích thành phần"></div>
</section>
<section id="timeline" class="card timeline"></section></main>
<aside class="rail"><section id="guide" class="card guide"></section><section id="goals" class="card goals"></section></aside>
</div></div>`;
const darkSheet = $('#dark-style');
const win = $('.window');
win.classList.toggle('is-compact', compact);
const stage = new Stage($('#canvas'), { embedded });
let themeAnimation = null, themeSnapshot = null;
function clearThemeAnimation() {
  themeAnimation?.cancel();
  themeAnimation = null;
  themeSnapshot?.remove();
  themeSnapshot = null;
}
function setTheme(value) {
  if (destroyed) return;
  if (!['light', 'dark'].includes(value)) throw new TypeError('theme must be light or dark');
  clearThemeAnimation();
  theme = value;
  container.dataset.theme = value;
  darkSheet.textContent = value === 'dark' ? darkCssText : '';
  if (embedded) $('#embedded-style').textContent = value === 'dark' ? embeddedDarkCssText : embeddedCss;
  else {
    $('#theme').innerHTML = I(value === 'dark' ? 'sun' : 'moon', 16, 2);
    $('#theme').title = value === 'dark' ? 'Giao diện sáng' : 'Giao diện tối';
  }
  stage.dark = value === 'dark';
  stage.retheme();
  if (state.seq) drawSeq();
}
// Preserve the source's circular reveal, but never transition the host document.
function toggleTheme() {
  const next = theme === 'dark' ? 'light' : 'dark';
  if (motion.matches || !win.animate) return setTheme(next);
  clearThemeAnimation();
  const snapshot = document.createElement('div');
  snapshot.inert = true;
  snapshot.setAttribute('aria-hidden', 'true');
  snapshot.dataset.theme = theme;
  snapshot.style.cssText = 'position:absolute;inset:0;z-index:1;pointer-events:none';
  const shadow = snapshot.attachShadow({ mode: 'open' });
  const sheet = document.createElement('style');
  sheet.textContent = theme === 'dark' ? darkCssText : css;
  shadow.appendChild(sheet);
  const clone = win.cloneNode(true), prefix = `snapshot-${uid()}-`;
  clone.innerHTML = clone.innerHTML.replace(/\bid="([^"]+)"/g, (_, id) => `id="${prefix}${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_, id) => `url(#${prefix}${id})`);
  clone.classList.add('is-paused');
  shadow.appendChild(clone);
  root.appendChild(snapshot);
  const originals = win.querySelectorAll('*'), copies = clone.querySelectorAll('*');
  originals.forEach((el, i) => { copies[i].scrollTop = el.scrollTop; copies[i].scrollLeft = el.scrollLeft; });
  const b = $('#theme').getBoundingClientRect(), w = win.getBoundingClientRect();
  const x = b.left + b.width / 2 - w.left, y = b.top + b.height / 2 - w.top;
  const radius = Math.hypot(Math.max(x, w.width - x), Math.max(y, w.height - y));
  setTheme(next);
  themeSnapshot = snapshot;
  const animation = win.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] }, { duration: 560, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
  themeAnimation = animation;
  animation.finished.then(() => { if (themeAnimation === animation) clearThemeAnimation(); }, () => {});
}
stage.onView = (v) => ($('#zoom-fit').textContent = `${Math.round(v.z * 100)}%`);
stage.onView(stage.view);

// A node popup follows the camera and explains the node and its current links.
const KIND = { box: 'Khối xử lý', store: 'Nơi lưu', people: 'Con người' }, KIND_ICON = { box: 'box', store: 'database', people: 'users' };
stage.onPick = (id) => {
  const pop = $('#pop'), l = cur(), L = l?.lesson, n = id && L?.nodes[id];
  pop.classList.toggle('is-open', !!n);
  if (!n) return;
  const name = (k) => esc(L.nodes[k]?.label || k);
  // what each link carries comes from the brief ("Cái gì đi qua", copied into links.<id>.about), not from the canvas label
  // history links (`history: true`) belong to earlier steps, not "Ở bước này"
  const rel = Object.entries(stage.scene.links).filter(([, k]) => !k.history && (k.from === id || k.to === id))
    .map(([lid, k]) => `<li>${k.from === id ? `${I('arrow-right', 12, 2.4)}<span>tới <b>${name(k.to)}</b>` : `${I('arrow-left', 12, 2.4)}<span>từ <b>${name(k.from)}</b>`}${L.links[lid]?.about ? `: ${md(L.links[lid].about)}` : ''}</span></li>`);
  pop.innerHTML = `<div class="pop__head"><span class="pop__icon" data-color="${n.color}">${I(n.icon || KIND_ICON[n.kind], 15, 2.2)}</span>
<div class="pop__name"><b>${esc(n.label)}</b><span>${esc(n.kindLabel || KIND[n.kind])}${n.group ? ` · ${esc(n.group)}` : ''}</span></div><button class="tool tool--icon pop__x" title="Đóng (Esc)">${I('x', 13, 2.4)}</button></div>
<p class="pop__about">${n.about ? md(n.about) : 'Bài này chưa ghi vai trò của thành phần này.'}</p>
${rel.length ? `<div class="pop__sec"><div class="eyebrow">Ở bước này</div><ul class="pop__rel">${rel.join('')}</ul></div>` : ''}
`;
  pop.classList.remove('is-in');
  delete pop.dataset.side; // a new node picks its side afresh
  stage.onCam();
  void pop.offsetWidth; // restart the entrance animation of the content
  pop.classList.add('is-in');
};
// The popup goes beside the node (four sides, four diagonals), or in an empty corner of the canvas, where it covers the least of the other shapes,
// counting the ones lit with it three times, and never the node itself. It follows the camera every frame and
// keeps its side unless another is clearly better, so it does not jump while the camera moves.
// ponytail: scores shape boxes only; add link labels to the score if a popup still hides one that matters.
stage.onCam = () => {
  const pop = $('#pop'), e = stage.pick && stage.ents.get(stage.pick);
  if (!e || !pop.classList.contains('is-open')) return;
  const host = pop.parentNode, cv = $('#canvas'), H = host.getBoundingClientRect(), k = host.offsetWidth / H.width; // .window has CSS zoom
  const rect = (el) => { const r = el.getBoundingClientRect(); return [(r.left - H.left) * k, (r.top - H.top) * k, (r.right - H.left) * k, (r.bottom - H.top) * k]; };
  const [x0, y0, x1, y1] = rect(e.el), W = pop.offsetWidth, h = pop.offsetHeight, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, G = 14;
  const canvasTop = rect(cv)[1];
  const lo = [12, canvasTop], hi = [host.offsetWidth - 12 - W, canvasTop + cv.offsetHeight - h];
  const clamp = (x, y) => [Math.max(lo[0], Math.min(x, hi[0])), Math.max(lo[1], Math.min(y, hi[1]))];
  const others = [...stage.ents.values()].filter((o) => o !== e && o.cur.kind !== 'group').map((o) => [rect(o.el), stage.lit?.has(o.id) ? 3 : 1]);
  const cover = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const spots = { right: [x1 + G, cy - h / 2], left: [x0 - G - W, cy - h / 2], below: [cx - W / 2, y1 + G], above: [cx - W / 2, y0 - G - h],
    'right-down': [x1 + G, y0], 'right-up': [x1 + G, y1 - h], 'left-down': [x0 - G - W, y0], 'left-up': [x0 - G - W, y1 - h],
    // a crowded stage: an empty corner of the canvas, away from the node, which stays ringed and lit
    'corner-tl': [lo[0], lo[1]], 'corner-tr': [hi[0], lo[1]], 'corner-bl': [lo[0], hi[1]], 'corner-br': [hi[0], hi[1]] };
  const away = W * h * 0.03; // a corner wins over a spot beside the node that hides more than this (a sliver of a lit shape)
  const score = Object.fromEntries(Object.entries(spots).map(([side, [x, y]]) => {
    const [px, py] = clamp(x, y), b = [px, py, px + W, py + h];
    return [side, { px, py, s: cover(b, [x0, y0, x1, y1]) * 100 + others.reduce((n, [o, w]) => n + cover(b, o) * w, 0) + (side.startsWith('corner') ? away : 0) }];
  }));
  const best = Object.keys(score).reduce((a, b) => (score[b].s < score[a].s ? b : a)), was = score[pop.dataset.side];
  const side = was && was.s <= score[best].s * 1.15 + 50 ? pop.dataset.side : best;
  pop.dataset.side = side;
  pop.style.left = `${score[side].px}px`;
  pop.style.top = `${score[side].py}px`;
};
listen($('#pop'), 'click', (e) => e.target.closest('.pop__x') && stage.select(null));
const full = (on = !win.classList.contains('is-full')) => {
  // the button is drawn first: the call at load asks for the state it is already in and returns early
  $('#full').innerHTML = I(on ? 'minimize-2' : 'maximize-2', 14, 2.2);
  $('#full').title = on ? 'Thoát toàn màn hình (F, Esc)' : 'Toàn màn hình (F)';
  if (on === win.classList.contains('is-full')) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!still) stage.hold = true;
  win.classList.toggle('is-full', on);
  clearTimeout(full.t);
  if (!still) full.t = setTimeout(() => ((stage.hold = false), stage.refit()), RELAYOUT_MS + 20);
};
function go(i) {
  if (destroyed) return;
  if (!Number.isInteger(i) || i < 0 || i >= lesson.steps.length) throw new RangeError('step is out of range');
  if (i === state.step) return;
  const dir = i >= state.step ? 1 : -1;
  state.step = i;
  renderStep(cur(), false, dir);
  // an open popover follows the step while its node is on stage, and closes when the node is gone
  if (stage.pick) lesson.steps[i].scene.entities[stage.pick] ? stage.onPick(stage.pick) : stage.select(null);
  onStep?.(i);
}
function renderLesson(l) {
  const L = l.lesson;
  stage.clear();
  stage.resetView();
  $('#head').innerHTML = `<div class="lesson-head__row"><h1 class="title">${esc(L.title)}</h1>
<div class="tags"><span class="tag tag--sand">${I('clock', 12, 2.2)}${L.minutes} phút</span><span class="tag tag--mint">${I('signal', 12, 2.2)}${esc(L.levelLabel || LEVEL[L.level] || L.level)}</span><span class="tag tag--violet">${I('list-ordered', 12, 2.2)}${L.steps.length} bước</span></div></div>
<p class="subtitle">${esc(L.summary)}</p>`;
  $('#hud').innerHTML = L.metrics.map((x) => `<div class="chip" data-k="${x.id}"><span class="chip__label">${esc(x.label)}</span><span class="chip__value"></span></div>`).join('');
  $('#legend').innerHTML = L.legend.map((g) => `<span><i class="lg lg--${g.kind}">${g.kind === 'fail' ? '×' : ''}</i>${esc(g.label)}</span>`).join('');
  const n = L.steps.length;
  $('#timeline').classList.toggle('is-tight', n > 12);
  $('#timeline').innerHTML = `<div class="timeline__head"><span class="eyebrow">Trong bài này</span><span class="timeline__count" id="tl-count"></span></div>
<div class="timeline__track" style="--n:${n}"><div class="timeline__rail"><span id="tl-fill"></span></div><ol class="timeline__steps">${L.steps
    .map((s, i) => `<li><button data-step="${i}"><span class="timeline__dot">${i + 1}</span><span class="timeline__label">${esc(s.short)}</span></button></li>`)
    .join('')}</ol></div>`;
  $('#goals').innerHTML = L.goals.length ? `<div class="eyebrow">${esc(L.labels?.goals || 'Bạn sẽ học')}</div><ul>${L.goals.map((g) => `<li><span class="check">${I('check', 11, 3)}</span>${esc(g.text)}</li>`).join('')}</ul>` : '';
  $('#goals').hidden = !L.goals.length;
}

const md = (s) =>
  String(s)
    .split('`') // odd parts are code, and code keeps its * and = characters
    .map((part, i) => (i % 2 ? `<code>${esc(part)}</code>` : esc(part).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/==(.+?)==/g, '<span class="term">$1</span>').replace(/\*(.+?)\*/g, '<em>$1</em>')))
    .join('');
const block = (b) =>
  typeof b === 'string'
    ? `<p>${md(b)}</p>`
    : b.rich ? renderRich(b.rich) : b.list
      ? `<ul class="takeaways">${b.list.map((x) => `<li>${md(x)}</li>`).join('')}</ul>`
      : b.code // a few lines copied from the source, the ones this step is about lit, like the reference site's pseudocode card
        ? `<ol class="codeblock">${b.code.map((l, i) => `<li class="${b.lines?.includes(i + 1) ? 'is-on' : ''}"><span>${i + 1}</span><code>${esc(l)}</code></li>`).join('')}</ol>`
        : `<table class="compare"><thead><tr>${b.table[0].map((h) => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${b.table.slice(1).map((r) => `<tr>${r.map((c) => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const nf = new Intl.NumberFormat('vi-VN');
function chips(L, s, animate) {
  for (const m of L.metrics) {
    const chip = $(`.chip[data-k="${m.id}"]`), out = chip.querySelector('.chip__value');
    const raw = s.metrics[m.id], v = raw?.value ?? raw, prev = chip.v;
    const fmt = (x) => (typeof x === 'number' ? nf.format(x) + (m.unit ? ` ${m.unit}` : '') : x);
    chip.v = v;
    chip.anim = null;
    chip.dataset.level = raw?.level || 'none';
    out.textContent = fmt(v);
    if (!animate || prev === undefined || prev === v) continue;
    chip.classList.remove('is-changed');
    void chip.offsetWidth; // restart the CSS animation
    chip.classList.add('is-changed');
    if (typeof prev !== 'number' || typeof v !== 'number') continue;
    const t0 = performance.now(), token = (chip.anim = {});
    const count = (now) => {
      if (chip.anim !== token) return;
      const t = Math.min(1, (now - t0) / 900);
      out.textContent = fmt(t < 1 ? Math.round(prev + (v - prev) * (1 - (1 - t) ** 3)) : v);
      if (t < 1) requestFrame(count);
    };
    count(t0);
  }
}

function renderStep(l, fresh, dir) {
  const L = l.lesson, i = state.step, n = L.steps.length, s = L.steps[i];
  chips(L, s, !fresh && !motion.matches);
  $('#tl-count').textContent = `Bước ${i + 1} trên ${n}`;
  $('#tl-fill').style.width = `${n > 1 ? (i / (n - 1)) * 100 : 0}%`;
  $$('.timeline__steps li').forEach((li, k) => (li.classList.toggle('is-done', k < i), li.classList.toggle('is-current', k === i)));
  $$('#goals li').forEach((li, k) => {
    const hit = i + 1 >= L.goals[k].step;
    li.classList.toggle('is-hit', hit);
    li.querySelector('.check').classList.toggle('is-on', hit);
  });
  const next = i < n - 1 ? `Tiếp: ${L.steps[i + 1].short}` : 'Hoàn tất';
  const sign = { '+': 'add', '~': 'mod', '-': 'del' };
  $('#guide').innerHTML = `<div class="guide__meta"><span class="eyebrow">Bước ${i + 1} / ${n}</span><span class="chapter chapter--${CHAPTER_TONE[s.chapter]}">${esc(s.chapterLabel || CHAPTERS[s.chapter])}</span></div>
<div class="guide__content is-in" style="--slide:${dir * 14}px"><h2 class="guide__title">${esc(s.title)}</h2><div class="guide__body">${s.body.map(block).join('')}</div>
${s.callout ? `<div class="callout callout--${s.callout.kind}"><div class="callout__icon">${I(CALLOUT_ICON[s.callout.kind], 15, 2.2)}</div><div><div class="callout__title">${CALLOUTS[s.callout.kind]}</div>${s.callout.content ? renderRich(s.callout.content) : `<p>${md(s.callout.text)}</p>`}</div></div>` : ''}
${s.changes.length ? `<div class="changes"><div class="eyebrow">${esc(L.labels?.changes || 'Thay đổi ở bước này')}</div><ul>${s.changes.map((c) => `<li><i class="chg chg--${sign[c[0]]}">${c[0] === '-' ? '−' : c[0]}</i><span>${md(c.slice(2))}</span></li>`).join('')}</ul></div>` : ''}</div>
<div class="guide__nav"><button id="back" class="btn-ghost"${i ? '' : ' disabled'}>${I('arrow-left', 14, 2.4)}Lùi</button><button id="next" class="btn-pop btn-next"${i < n - 1 ? '' : ' disabled'}><span>${esc(next)}</span>${I('arrow-right', 14, 2.4)}</button></div>
<div class="guide__hint"><span><kbd>←</kbd> <kbd>→</kbd> chuyển bước</span><span><kbd>R</kbd> chạy lại</span><span><kbd>Space</kbd> dừng</span><span><kbd>F</kbd> toàn màn hình</span><span><kbd>V</kbd> tuần tự</span><span>nhấp vào hình: giải thích</span><span>lăn chuột: phóng to</span><span>kéo: di chuyển</span><span>nhấp đúp: vừa khung</span></div>`;
  // Plan against the populated HUD/guide, not the empty initial placeholders.
  if (fresh) stage.frame(L.steps.map((step) => step.scene));
  stage.goTo(s.scene);
  if (state.seq) drawSeq();
}

// The sequence view lies over the stage: the same flows, one row per hop, read top to bottom.
function drawSeq() {
  const L = cur()?.lesson, box = $('#seq');
  if (!L) return;
  const q = sequenceSvg(L, state.step);
  box.innerHTML = q.svg ? themedSvg(q.svg, theme === 'dark', embedded) : '<p class="seqview__empty">Bài này chưa có luồng nào để xếp theo thời gian.</p>';
  box.style.setProperty('--seq-w', `${q.w * 1.15}px`);
  box.scrollTo({ top: Math.max(0, q.curY - 90), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}
function seq(on = !state.seq) {
  state.seq = on;
  $('#seq').classList.toggle('is-on', on);
  $('#seq').setAttribute('aria-hidden', String(!on));
  $('#seq-btn').classList.toggle('is-on', on);
  $('#seq-btn').setAttribute('aria-pressed', String(on));
  if (on) stage.select(null), drawSeq();
}
function step(d) {
  const i = state.step + d;
  if (i >= 0 && i < lesson.steps.length) go(i);
}
/** Play the change from the previous step again. */
function replay() {
  const L = cur()?.lesson;
  if (!L) return;
  if (state.step) stage.goTo(L.steps[state.step - 1].scene, { instant: true });
  else stage.clear();
  stage.goTo(L.steps[state.step].scene);
}
function pause(on = !stage.paused) {
  stage.paused = on;
  stage.last = performance.now();
  win.classList.toggle('is-paused', on);
  $('#pause').setAttribute('aria-pressed', String(on));
  $('#pause').innerHTML = on ? `${I('play', 13, 2.2)}<span>Chạy</span>` : `${I('pause', 13, 2.2)}<span>Dừng</span>`;
  $('#pause').classList.toggle('is-on', on);
}

listen($('#guide'), 'click', (e) => (e.target.closest('#next') ? step(1) : e.target.closest('#back') ? step(-1) : 0));
listen($('#timeline'), 'click', (e) => {
  const b = e.target.closest('[data-step]');
  if (b) go(+b.dataset.step);
});
if (!embedded) listen($('#theme'), 'click', toggleTheme);
listen($('#replay'), 'click', replay);
listen($('#pause'), 'click', () => pause());
listen($('#full'), 'click', () => full());
listen($('#seq-btn'), 'click', () => seq());
listen($('#zoom-in'), 'click', () => stage.zoomBy(1.25));
listen($('#zoom-out'), 'click', () => stage.zoomBy(0.8));
listen($('#zoom-fit'), 'click', () => stage.resetView());
listen(win, 'keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, textarea, select, [contenteditable]')) return;
  // Space and Enter belong to a focused control (button, link, summary), not to the pause shortcut
  if (e.code === 'Space' && e.target.closest('button, a, summary, [role=button]')) return;
  if (['ArrowRight', 'ArrowLeft'].includes(e.key)) e.preventDefault();
  if (e.key === 'ArrowRight') step(1);
  else if (e.key === 'ArrowLeft') step(-1);
  else if (e.key === 'r' || e.key === 'R') replay();
  else if (e.code === 'Space') (e.preventDefault(), pause());
  else if (e.key === 'f' || e.key === 'F') full();
  else if (e.key === 'v' || e.key === 'V') seq();
  else if (e.key === '+' || e.key === '=') stage.zoomBy(1.25);
  else if (e.key === '-') stage.zoomBy(0.8);
  else if (e.key === '0') stage.resetView();
  else if (e.key === 'Escape') stage.pick ? stage.select(null) : state.seq ? seq(false) : full(false);
});
listen(win, 'pointerdown', (e) => { if (!e.target.closest('button, a, input, textarea, select')) win.focus({ preventScroll: true }); });
listen(motion, 'change', () => {
  stage.reducedMotion = motion.matches;
  if (motion.matches) { clearThemeAnimation(); stage.finish(); stage.clearPackets(true); }
});
stage.reducedMotion = motion.matches;
renderLesson(cur());
setTheme(theme);
pause(false);
full(false);
renderStep(cur(), true, 1);
const api = Object.freeze({
  goTo: go,
  setTheme,
  /** Move keyboard focus into the player so its shortcuts work without a click first. */
  focus() { if (!destroyed) win.focus({ preventScroll: true }); },
  get step() { return state.step; },
  destroy() {
    if (destroyed) return;
    destroyed = true;
    events.abort();
    clearThemeAnimation();
    clearTimeout(full.t);
    for (const id of frames) cancelAnimationFrame(id);
    frames.clear();
    stage.destroy();
    container.remove();
    releaseFont();
    mounted.delete(host);
  },
});
mounted.set(host, api);
return api;
}
