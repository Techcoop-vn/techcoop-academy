# TechCoop Academy

Lộ trình học theo vai trò cho người mới vào team Tech của TechCoop: 138 bài, 225 thuật ngữ, 589 câu hỏi, 344 bước lab, sơ đồ hệ thống bấm được và các câu chuyện chạy từng bước trên sân khấu isometric.

## Build và xem

```bash
python3 build.py            # sinh dist/ (index.html, dữ liệu, standalone.html)
python3 build.py --check    # build rồi kiểm mọi đường dẫn code với các repo clone ở thư mục cha
```

Mở `dist/standalone.html` bằng trình duyệt, hoặc phục vụ `dist/` bằng một server tĩnh bất kỳ:

```bash
python3 -m http.server 8766 --directory dist
```

### Shared-player pilots (opt-in)

The default `python3 build.py` still needs only Python and builds the legacy player, even without Node or package build outputs. To include the two preview routes, from the repository root:

```bash
npm --prefix packages/lesson-player ci
npm --prefix packages/lesson-player run build:academy
python3 build.py --lesson-player-pilots
python3 -m http.server 8767 --bind 127.0.0.1 --directory dist
```

- Business pilot: `http://127.0.0.1:8767/#preview-techcoop-middle-story`
- Systems pilot: `http://127.0.0.1:8767/#preview-flow-disbursement-story`
- Offline: open `dist/standalone.html` and use the same hashes, or the “Xem thử shared lesson player” link in either original lesson.

`#l-…` routes, `#sceneHost`, quizzes and saved progress remain the defaults. Preview playback is session-only: it starts at step 1, never hydrates quizzes or writes scene/progress/completion state, and destroys the mount when leaving or switching pilots. Return to the original lesson to take quizzes or mark completion.

Desktop preview uses a viewport budget (`100dvh` minus Academy's header and main padding), not a fixed minimum height. Navigation, the notice and the player share that budget; the optional explanation stays below it. The host opts into the shared player's `compact` layout so diagram controls, timeline and step-navigation remain visible while long narration scrolls inside its panel. At container widths up to 800px it returns to the normal vertically scrolling mobile stack.

The preview also opts into `embedded`: Academy's `app.css` remains the token authority. Only `.lesson-player-preview__player` maps the shared `--lp-*` contract to Academy typography, stone surfaces, teal controls, stage paints and semantic flow colors. Duplicate player branding/theme controls are omitted. The integration follows root `data-theme="light|dark"` or the OS preference when not explicitly selected, without saving a preference; its observer/media listener are removed on exit. Standalone/default mounts retain the original IsoLearn theme and toggle. Offline Academy typography uses its existing system fallbacks when Google Fonts is unavailable; diagram mono remains bundled.

The site loads a small optional integration component, then fetches the large bundle only on preview entry. Standalone embeds that bundle as inert JSON and executes it only on preview entry; player JS/CSS/fonts need no network. Academy's existing optional Google Fonts request is unchanged. A missing pilot bundle fails the opt-in build before replacing `dist/`; rebuild with the commands above. A normal build removes pilot assets/routes again.

`src/lesson-player-preview.js` owns host lifecycle; `src/lesson-player-adapter.js` translates Python-enriched scenes without copying lesson steps. The shared renderer lives in `packages/lesson-player/`. Adapter semantics and limits are documented in `SCENES.md`; the package API and provenance are in its README. `.local/` comparison fixtures and generated assets are not build inputs or tracked content.

## Thư mục

| Đường dẫn | Là gì |
|---|---|
| `content/` | Bài học (`lessons/`), câu chuyện isometric (`scenes/`), thuật ngữ, lộ trình (`plan.json`), bản đồ hệ thống (`system.json`) |
| `src/` | Giao diện web: `app.js`, `scene.js` (sân khấu isometric), `diagrams.js`, `app.css` |
| `build.py` | Kiểm và đóng gói `content/` + `src/` thành `dist/` |
| `AUTHORING.md`, `SCENES.md` | Cách soạn bài và soạn câu chuyện |
| `intro-video/` | Video giới thiệu 64 giây làm bằng [HyperFrames](https://hyperframes.heygen.com) |

Soạn bài mới: đọc `AUTHORING.md` trước.

## Video giới thiệu

Video dựng lại màn hình thật của Academy. `scripts/capture.mjs` và `scripts/capture-iso.mjs` chụp giao diện và sân khấu isometric từ bản chạy ở `http://localhost:8766/`, rồi `scripts/assemble.py` sinh các cảnh trong `compositions/`.

```bash
cd intro-video
PPTR=<đường dẫn puppeteer-core> CHROME=<đường dẫn Chrome> node scripts/capture.mjs
PPTR=<...> CHROME=<...> node scripts/capture-iso.mjs
python3 scripts/assemble.py
npx hyperframes@0.10.10 check
npx hyperframes@0.10.10 render -o renders/techcoop-academy-intro.mp4 -q delivery
```

Nhạc nền và hiệu ứng âm thanh không nằm trong repo vì là nội dung có giấy phép riêng. Muốn render bản có tiếng, đặt trước:

- `assets/bgm/intro-bed.mp3`: nhạc nền 64,2 giây. Bản đã dùng là một bản trong kho nhạc HeyGen, nối vòng đúng nhịp (xem `REVIEW.md`).
- `assets/sfx/`: `click-soft.mp3`, `pop.mp3`, `ping.mp3`, `chime.mp3`, `whoosh-short.mp3`, `impact-bass-1.mp3`, lấy từ bộ hiệu ứng đi kèm skill `media-use` của HyperFrames (nguồn Pixabay).

`SPEC.md` ghi kịch bản từng cảnh, `REVIEW.md` ghi những gì đã kiểm.
