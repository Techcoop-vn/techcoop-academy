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
