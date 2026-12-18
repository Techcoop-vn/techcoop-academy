# Shared lesson player

The IsoLearn player extracted into an isolated browser package. Academy's optional two-pilot integration lives in the host `src/` directory; course routing, progress and the legacy renderer remain outside this package.

## Build and demo

Requires Node.js 22+ and npm. From this directory:

```sh
npm ci
npm run build
npm run demo
```

Open `http://127.0.0.1:5187/examples/` for the neutral example. Open `dist/standalone.html` directly for the same example with inline JS, CSS, fonts and lesson data; no server or network is needed. The demo server binds only to loopback.

Build outputs (ignored by Git):

- `dist/lesson-player.js`: bundled ES module exporting `mount`.
- `dist/lesson-player.browser.js`: browser script exposing `LessonPlayer.mount`.
- `dist/lesson-player.css`: the shadow-root stylesheet, also embedded in both JS bundles. Do **not** load this stylesheet into the host document: its selectors are intentionally scoped by Shadow DOM, not a class prefix.
- `dist/standalone.html`: inline neutral example.
- `dist/THIRD-PARTY-NOTICES.txt` and generated JS legal notices: retain with redistributed bundles. The standalone file includes the font/icon notices inline.

The default build reads only `src/`, `examples/` and installed dependencies. `npm run build:academy` additionally bundles the host's `../../src/academy-player-entry.js` into `dist/academy-lesson-player.js`; see the repository README for Python opt-in distribution. Neither build discovers lesson folders or private fixtures. All icon names supported by IsoLearn remain available; retaining the full Lucide registry deliberately favors contract compatibility over bundle size.

## Mount API

```js
import { mount } from './dist/lesson-player.js';

const player = mount(document.querySelector('#lesson'), {
  lesson: compiledLesson,
  initialStep: 0,
  theme: 'light',
  onStep(index) {
    // Host may update its router or progress store here.
  },
});

player.goTo(2);
player.setTheme('dark');
console.log(player.step);
player.destroy();
```

Give the host a height, for example `height: 100dvh; min-height: 720px`. At widths up to 800px the player stacks the diagram above narration and may grow beyond this height; allow the surrounding page to scroll. The narrow diagram/sequence viewport has a definite 420px height to prevent SVG/ResizeObserver sizing feedback. Controls reflow below 1400px to leave room for multi-row metrics. Larger diagrams remain zoomable/pannable; timelines and readable sequence lanes scroll horizontally on narrow screens. As in IsoLearn, stage note cards are omitted when the canvas is narrower than 520px; narration and sequence mode remain available.

Initial camera planning runs after the first step populates the HUD and narration and records that measured canvas size. Resize notifications with unchanged dimensions do nothing. A genuine resize during an entrance/step transition retargets the camera and authored card docking without finishing or restarting node/link tweens or their traffic clock. There is no entrance timer or wait for external fonts; reduced-motion mounts remain immediately static.

- `lesson`: a valid compiled IsoLearn lesson, not an authoring spec or an Academy scene. Treat it as immutable for the life of the mount. Destroy/remount to replace the lesson.
- `initialStep`: zero-based integer, default `0`; out-of-range values throw.
- `theme`: `'light'` (default) or `'dark'`; there is no implicit system-theme or storage lookup.
- `compact`: boolean, default `false`. Above 800px container width, use compact desktop chrome and remove the default 620px floor so the player fits its host's explicit height. Narration and goals scroll internally; navigation stays outside the narration scroller. The repeated shortcut hint is omitted, but shortcuts and button titles remain. At 800px or below, the normal stacked layout applies. Academy opts in; the neutral demo and other default mounts do not.
- `embedded`: boolean, default `false`. Omit duplicate brand/theme chrome and load the inherited semantic skin described below. Independent of `compact`; use both for a host-owned desktop viewport. Without this option, the original stylesheet, palette and theme control remain unchanged.
- `onStep(index)`: called once after a changed step is rendered, including `goTo`, timeline and keyboard navigation. Not called on initial mount, replay, same-step navigation or destroy. The last step does not navigate to another lesson.
- `goTo(index)`: zero-based, range-checked. `step` returns the current index.
- `focus()`: moves keyboard focus into the player so its shortcuts work without a click; Academy calls it after mount. Space on a focused button, link or `<summary>` activates that control instead of pausing.
- `setTheme(theme)`: immediate local theme update, also used by embedded hosts. Non-embedded mounts retain IsoLearn's circular theme-button reveal scoped to this player, never a document-wide transition.
- `destroy()`: idempotent; cancels stage/metric animation frames, timers and theme animation, disconnects the resize observer, aborts listeners, releases owned font registrations when the last instance exits, and removes only the player's own child. The host and its existing children are untouched. `goTo`/`setTheme` after destruction do nothing. A second mount on an occupied host throws; remount after destroy is supported.

All DOM/CSS lives in an open shadow root on an owned child of the host. SVG definitions/references are uniquely namespaced. Themes, cameras, focus, controls and progress callbacks are instance-local. There are no document keyboard listeners, route changes, title changes, localStorage writes, global CSS resets or lesson fetches. FontFace registrations use the package-specific `LessonPlayer Mono` family and are reference-counted.

Focus/click inside a player before using its shortcuts: arrows navigate; R replays; Space pauses/resumes; F toggles presentation/full mode; V toggles sequence; +/− zoom; 0 fits; Escape dismisses a node popup, then sequence, then presentation mode. Wheel zoom, drag pan and double-click fit are retained. Presentation/full mode is the original in-player layout, not the browser Fullscreen API. Pause freezes stage transitions, traffic and CSS animations. Reduced-motion preference suppresses transitions/traffic and animation while preserving the static scene and sequence; changes to the preference are observed live.

## Embedded host theme contract

Set semantic custom properties on the element passed to `mount`, then pass `{embedded: true, theme}`. Tokens cross the Shadow DOM boundary by inheritance; do not inject host selectors or duplicate player markup. `src/embedded.css` is included in the JS bundle and installed only for embedded mounts, after the original light/dark stylesheet. Missing tokens use reference-palette fallbacks, including bright packet colors in dark mode.

Public tokens use the `--lp-` prefix:

- Surfaces/text: `background`, `surface`, `surface-alt`, `sunk`, `heading`, `text`, `muted`, `muted-soft`, `border`, `border-strong`, `shadow`.
- Controls/status: `primary`, `primary-ink`, `primary-soft`, `on-primary`, `focus`; `success`, `warning`, `danger`, `info`, each with a matching `-soft` background.
- Typography/layout: `font-body`, `font-heading`, `font-mono`, `font-diagram`, `radius-sm`, `radius`, `radius-lg`, `radius-pill`, `gap`, `metric-value-min-height` (default `auto`). Academy reserves `2lh` for metric values so its fixed diagram frame does not rescale when text wraps. Keep `font-diagram` metric-compatible with the bundled JetBrains Mono face: existing SVG label sizing assumes a 0.6em glyph advance.
- SVG paints: `stage`, `node-top`, `node-left`, `node-right`, `diagram-edge`, `diagram-ink`, `diagram-grid`, `diagram-shadow`, `grid-opacity`, `pill-shadow-opacity`. `embedded-theme.js` rewrites paint attributes only; shape coordinates, text, IDs, routes and animation clocks are not rewritten. Status paints remain separate from neutral faces.
- Traffic: `flow-req`, `flow-res`, `flow-slow`, `flow-alt`, `flow-msg`, `flow-write`, `flow-heavy`, `flow-ping`, `flow-bad`. One token supplies each kind's packet, legend, sequence arrow and optional kind-bearing diagram link/label border. Those links use a namespaced `context-stroke` marker; default links keep their original markers.
- Link strokes: `history-dash` and `history-opacity` default to `4 5` and full stroke opacity. `active-dash` optionally styles settled kind-bearing links, without replacing their entrance draw. Academy chooses main's `7 6` active stroke and `3 5`, `.45` history, with no historical heads. Default/non-embedded styles are unchanged.

The host owns theme selection and calls `setTheme` when it changes; the shared package does not read document theme attributes or install a system-color-scheme listener. Academy's scoped mapping lives in `src/lesson-player-preview.css`, not this package. Its integration gives explicit root `data-theme="light"`/`"dark"` precedence over OS color scheme, and disconnects its root MutationObserver and aborts its media listener before destroying the player. Changing themes preserves the current step and sequence mode.

## Compiler-to-stage boundary

The source compiler remains outside this package. Pass the `lesson` member returned by IsoLearn `compile(spec)` after checking its `errors`. The compiler can return a drawable lesson with errors; the host must decide whether to accept it. No layout compiler or alternate renderer is included in this package.

Required compiled shape (see `examples/sample.json` for complete neutral data):

- Header: `title`, `summary`, `minutes`, `level`; optional `levelLabel` preserves host terminology.
- `nodes`: id → `{ kind, label, icon?, color?, group?, about?, kindLabel? }` for popovers; `links`: id → `{ from, to, label?, about? }`.
- `metrics`: `{ id, label, unit? }[]`; `legend`: `{ kind, label }[]`; `goals`: `{ text, step }[]`, where goal `step` is **one-based**.
- `steps`: `{ short, chapter, chapterLabel?, title, body, callout?, changes, metrics, scene }[]`. Optional `chapterLabel` changes the displayed label, not its theme category.
- `body`: strings with source markdown emphasis/code, or `{ list }`, `{ code, lines? }`, `{ table }`, `{ rich }` blocks. Rich nodes are strings or `{tag, children, href?}`; allowed text/table/list/detail tags are defined in `src/rich.js`, with HTTPS/simple hash links only. Host adapters can use its `htmlToRich` for generated HTML. Callouts can supply the same nodes in `content` instead of Markdown `text`. `changes` uses the source `+ `, `~ `, `- ` prefixes. Metric values may be scalars or `{ value, level }`.
- `scene.entities`: id → compiled box/store/people/group/card geometry, including positions and state. `iso.js` retains source `DEFAULTS`, shape sizing, projection and drawing functions without a second set of geometry defaults.
- `scene.links`: id → `{ from, to, pts, heads, style, label, fail }`; `pts` are grid-coordinate waypoints. Alternatively, `curve: [[sx,sy],[cx,cy],[ex,ey]]` supplies one quadratic in world/SVG coordinates, without `pts`. Only endpoints hidden inside their own silhouettes are trimmed, using an exact forward De Casteljau subcurve with 3 world units of clearance. If no positive interval remains, the original curve/direction is retained; such overlapping custom geometry can still be occluded.
- Quadratic links may provide `labelAt: {t, offset: [dx,dy], scale?}` (`scale` defaults to `1`). `t` refers to the authored quadratic; the renderer maps/clamps it to the visible subcurve, then applies the world-space offset. Labels and packets therefore follow the drawn quadratic rather than a rounded polyline. Optional `kind` uses the embedded traffic palette; it does not create packets.
- `scene.frame?: [left, top, right, bottom]` supplies positive-sized fixed world bounds. Reuse the same bounds across steps to keep actor positions fixed on screen. The compiler must include actual shapes/labels and padding. This fixed-frame mode does not dock SVG cards; Academy puts cards in narration. Reader zoom/pan still applies; omitted frames keep original adaptive planning.
- `scene.flows`: `{ route, kind, rate, bounce, speed, hold, after, label? }[]`. Each route hop is a link id or an array of alternative link ids. `scene.focus` and `scene.fx` retain source behavior.

Use compiler-normalized arrays and fields rather than partially populated objects. Lesson data is trusted compiler output; this package is not a schema validator or an untrusted-content sandbox. Narrative text is escaped as in the source. The host owns data loading, authoring validation and cross-lesson links.

## Provenance and extraction decisions

Transferred with user authorization from IsoLearn revision `c73341bd83252dfa4741477a60c397bb9a5a0c46`:

- `src/main.js` → `src/player.js`: header, metrics, narration, goals, timeline, popup positioning, replay/pause, keyboard, presentation, zoom and theme controls. Course tree, cross-lesson navigation, URL routing, persistent progress and viewport-wide scaling were excluded.
- `src/stage.js`, `src/iso.js`, `src/sequence.js`: original renderer, camera planning, transitions, packet behavior and sequence projection. Stage changes add owned cleanup, local theme/IDs, pause/reduced-motion handling and opt-in embedded paints. Optional world-space quadratics and fixed frames support Academy main's authored placement without replacing the default grid-polyline renderer. Narrow adaptive fits may go below the source's desktop zoom floor.
- `src/style.css`: original player styles scoped to Shadow DOM; host-only rules removed, responsive stacking added.
- `src/compile.js`: inspected for output shape and defaults. `CHAPTERS`/`CALLOUTS` presentation labels are retained in `src/config.js`; the compiler itself is not shipped.

The source's course links in the node popup are host navigation and are deliberately excluded. Within-lesson node/link explanations remain. Initial defaults are explicit; no source localStorage state leaks into an embedding host.

Only UI/renderer code is transferred. No private source lessons, briefs or source materials belong in this package. `examples/sample.json` is synthetic. `.local/` is ignored and reserved for an authorized developer's local-only comparison harness; it is never a build input. Dependencies retain their own licenses (Lucide ISC/Feather MIT; JetBrains Mono SIL OFL).

## Verification record

Verified on Chromium against the four original lessons using an ignored local-only harness and a separately bundled read-only source reference:

- 50 steps total (13 + 13 + 13 + 11): step navigation, narration, entity/link membership, goal completion and sequence row counts.
- At the extraction checkpoint, all 50 non-card shape SVG bodies matched the original renderer exactly after stripping instance prefixes. The later embedded paint hooks add semantic classes; the current geometry comparison is recorded below.
- Animated navigation, replay/pause, traffic, zoom and sequence/presentation controls; node popup, keyboard focus isolation, drag pan and fit.
- Two simultaneous opposite-theme instances: independent theme/step state and no duplicate SVG IDs.
- Repeated mount/destroy: zero live animation frames, timers, signal-owned listeners, resize observers or owned font faces after cleanup; 20 remount cycles, including teardown during active effects.
- Narrow 390px layout and reduced-motion behavior checked for all four lessons. Intrinsic-grid overflow and desktop camera-floor clipping were reproduced and corrected; all displayed nodes fit the 322px canvas at the checked dense steps.
- Offline `file://` standalone example: step navigation and settled SVG/narration verified, with zero HTTP requests. Scoped circular theme reveal creates one local animation and cleans its snapshot; no document animation is started.
- Academy `python3 build.py`: 138 lessons, 589 questions, 344 lab steps, 162 diagrams, 225 glossary terms; zero warnings/errors. Existing lesson/quiz/completion persistence and scene step navigation exercised without loading this package.

No Safari/Firefox or physical touch-device verification has been performed. The compiler authoring checks and Academy `--check` external-repository link audit are separate from this player extraction. See the root README and `SCENES.md` for the optional Academy pilot integration and its limits.

## Academy pilot verification (Step 2)

- Package and optional Python builds pass with zero Academy warnings/errors. A Python-only scratch build with no packages and empty `PATH` passes; missing optional assets fail before replacing `dist/`.
- Both pilots: all 25 steps checked against source accumulation, metrics/units, goals, short labels, card rows, citations, fixed coordinates and exact directed flows. Sequence retains the source's 10/11 flow rows.
- Chromium at 1512px and 390px: dense recaps, repeated resizing, stable 420px mobile canvas, no document-width overflow, readable card contrast and horizontally scrollable 15px sequence lane labels. Phone diagram overviews still need zoom/pan for small labels.
- Traffic/pause/replay, scoped keyboard, presentation/Escape, zoom/pan, actor roles, themes and reduced motion exercised. Reduced motion during theme reveal removes the snapshot and animation.
- Twenty navigation/destroy cycles, including interrupted effects: zero owned frames, timers, observers, signal listeners or font faces afterward; zero preview storage writes. Immediately cancelled mounts do not attach a player.
- Original scene step, quiz answer and completion survive preview with byte-identical progress storage. Normal site routes request no player bundle; preview entry requests it once.
- Direct `file://`, network offline: both final cards/citations and navigation work; all three embedded player font faces load. Only the host's existing optional Google Fonts request fails offline.
- Throwaway browser probes cover optional metrics, hide/re-show history and hostile generated HTML. Unsafe elements/attributes/URLs are absent; safe HTTPS citations and emphasis remain.
- Compact desktop follow-up: both pilots' first/last steps fit at 1366×768 (player top/height/bottom 139/613/752px; timeline bottom 735px) and 1440×900 (139/745/884px; timeline bottom 867px). Step-navigation bottoms are 593/725px respectively, with long narration scrolling internally. Both 390px resize round trips retain a stable 420px canvas; direct-file offline layout also fits. Default demo remains non-compact with its 620px floor and 54px topbar.

No external-repository citation audit, Safari/Firefox or physical touch-device run was performed.

## Academy embedded-theme verification

- Chromium: both pilots, light/dark, first/last steps at 1280×720, 1366×768, 1440×900 and 390×844. No document-width overflow. Desktop player bottoms are 704/752/884px; timeline bottoms 695/743/875px; step-navigation bottoms 549/597/729px. Long desktop narration scrolls internally. Mobile remains a vertically scrolling stack with a stable 420px diagram canvas.
- Live root/OS theme changes, explicit precedence, sequence mode and step retention passed. Academy Inter/Be Vietnam Pro families, stone stage paints, teal controls and native popup shadows observed; dark risk pills remain distinct (`#331718` background, `#f2898b` text). Desktop/mobile screenshots captured for both pilots in both themes.
- All seven Academy flow kinds checked against live computed paints: packet, legend and sequence arrow match the corresponding `--f-*` token in light and dark. Live packet movement and pause, presentation/Escape and node popup exercised.
- All 25 pilot steps compared between actual default and embedded mounts: entity/link/label SVG and sequence geometry are identical after removing paint attributes and instance IDs.
- Twenty route mount/destroy cycles: all 40 observer instances and 40 media listeners released; zero callbacks after teardown, zero storage writes. Seeded scene, quiz and completion progress remain byte-identical; the original scene, quiz and completed state still render.
- Default standalone retains warm paper, mono narration, 54px toolbar, 620px floor and its functioning theme toggle. An embedded mount without host tokens retains reference-color fallbacks. Offline `file://` pilots reach both final steps and render sequence lanes in both themes; all three bundled mono faces load. The existing optional Google Fonts request fails offline, so Academy body/headings use their existing fallback stacks.
- Final optional build passes. A separate Python-only build with no package directory and empty `PATH` passes (138 lessons, 589 questions, 344 lab steps, 162 diagrams, 225 terms; zero warnings/errors), emits no pilot integration, and rejects missing opt-in assets before changing the existing output.
- Node-palette follow-up: removed only Academy's three node-face overrides, restoring each actor's original IsoLearn face colors and `darkColor` variants. Independent Chromium acceptance confirmed five distinct business box palettes and four disbursement box/store palette families in both light and dark; live OS switching preserves the recap step and one-screen timeline fit at 1366×768. Host UI, label/edge paints and semantic flow colors remain mapped to Academy. The optional builds pass with zero warnings/errors.

No Safari/Firefox, physical-device or external-citation audit was performed. Dense phone diagram labels still need zoom/pan; host theming deliberately does not change their geometry.

## Academy main placement correction

- User-selected reference: original Academy main on 8766, `src/scene.js` (`iso`, actor/name layout, `flowPath`, history and label candidates). This supersedes the earlier IsoLearn grid-lane correction; the grid route helper has been removed.
- Baseline differences: cached grid routes replaced main's per-step quadratic bend parity; endpoint clipping changed placement; adaptive framing magnified the first two actors; history used neither raw cumulative parity nor main's ghost styling. The new adapter keeps `.8` authored actor normalization and a fixed source-derived frame, extending bounds only for actual shared silhouette/name/status-pill clearance.
- Exact reversed active curves alone separate by ±3 source units normal to travel. Currently this is the business first-step pair whose main endpoints/control exactly overdraw. Their directions and quadratic shape remain intact.
- Terminal exception: larger native prisms can cover main's raw arrow tips. The displayed curve is the original forward sub-arc, stopping just outside the new silhouette. All 21 active path instances need some terminal compensation; do not describe the result as pixel-identical legacy endpoints. No general obstacle router is retained.
- Independent coordinator Chromium acceptance: all 25 steps; all 21 active rendered SVGs are single forward quadratic sub-arcs of main, including only the known opposing-pair shift. Labels are present, and all 21 marker endpoints are outside sampled actual node silhouettes. Light/dark, first/dense steps, 390px mobile, `file://`, original quiz and byte-identical learner progress passed.
- Fixed-frame check: initial metric wrapping changed Systems canvas height by 16px. The host-owned two-line reservation removes that shift. Coordinator checked every step at 1280×720, 1366×768, 1440×900 and 390×844. Local checks also verified 122 actor instances against authored coordinates (maximum floating error below `6e-14`). The fixed frame additionally accommodates actual native silhouette/pill bounds; actors are never individually repositioned.
- Targeted actual-renderer boundary check: overlapping custom endpoint silhouettes retain the original forward `M0,-25 Q37.5,-25 75,-25`, with finite label coordinates, instead of a reversed/NaN subcurve.
- Final live business smoke: 63 partial-node frames and 131 drawing samples; arrow appeared before packet. Four packets were within `.007` world units of the actual SVG paths. Pause froze packet transforms; theme preserved curve geometry; zoom/fit restored the camera. Route teardown removed the player and all owned font faces; no browser errors. Frame counts are cadence-dependent, not duration guarantees.
- Final desktop light/dark and mobile images were captured for both pilots. Package and opt-in Python builds pass with zero warnings/errors. No commits, pushes, deploys, original-checkout edits or global UI/content changes. Chromium only; arbitrary authored crossings and overlapping custom nodes are not globally resolved. Native box/label styling and fit-all/zoom behavior intentionally differ from main's slabs and horizontally scrollable stage.

## Initial entrance choreography correction

- Baseline supplied by coordinator: cold business and Systems mounts briefly created opacity-zero/lifted nodes, then the first ResizeObserver forced an instant scene refresh (zero partial-opacity or link-draw frames). The read-only original IsoLearn cold load exhibited the same snap; its replay/step-change behavior, not its cold load, supplied the intended choreography.
- Shared-package-only fix: first `frame()` follows populated HUD/guide layout and caches actual dimensions. Actual resize/refit during motion updates camera/card layout while preserving existing tween start/delay/duration, pause state and settle/traffic sequence. No additional entrance trigger, authored target, effect, font wait or timer was added.
- Independent Chromium frame acceptance: business cold mount produced 39 partial-opacity frames and 81 line-drawing frames, with first arrow around 1.37s before first packet around 1.95s. Systems produced 40 partial-opacity frames and correctly no traffic on its flow-free first step. Original OpenSpec replay supplied the comparison (about 49 partial-opacity and 92 drawing samples); counts depend on frame cadence, not changed duration constants.
- Coordinator also verified business replay, Systems Outbox step, immediate static reduced-motion mounts, `file://`, 390px layout, legacy scene/quiz state and pause during initial fade → resize to 390px → exact frozen node state → resumed arrows/traffic.
- Targeted lifecycle smoke: 20 alternating pilot mounts, real canvas resize during entrance, live dark/light changes, next-step navigation, presentation toggle and immediate route teardown. All 20 resizes retained partial entrance frames; all 20 theme changes preserved current opacity. After teardown: zero tracked RAFs, timers, active observers, signal-owned listeners, owned font faces or storage writes; no browser errors.
- Local-only authored card fixture: resize below the 520px canvas threshold hid its card, widening restored exactly one card while other nodes continued entering, and settled docking stayed inside the canvas. Destroy released all owned font faces.
- `npm run build:academy` and the Python opt-in build pass with zero warnings/errors. No Academy route/content/global-style or original IsoLearn checkout changes belong to this correction.
