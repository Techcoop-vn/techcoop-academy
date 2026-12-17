# TechCoop Academy

Lộ trình học theo vai trò cho người mới vào team Tech của TechCoop: 138 bài, 225 thuật ngữ, 589 câu hỏi, 344 bước lab, sơ đồ hệ thống bấm được và các câu chuyện chạy từng bước trên sân khấu isometric.

## Build và xem

Mọi lệnh Python chỉ dùng thư viện chuẩn (Python 3.9+). `make help` liệt kê các target.

| Lệnh | Làm gì |
|---|---|
| `make build` (`python3 build.py`) | Sinh `dist/`: `index.html`, `data/content.json`, `standalone.html` mở được offline qua `file://` |
| `make bundle` (`python3 build.py --bundle`) | Thêm `dist/bundle/` (`bundle.v1.json`, `manifest.v1.json`, `spike-sample.v1.json`, xem `docs/frappe-contract.md`) rồi kiểm hai bundle bằng `schema/validate_bundle.py` |
| `make content-test` (`python3 ci/content_test.py`) | Gate 5: cấu trúc bài, quiz, lab (`bash -n`), dấu việc dở, bí mật, Đọc thêm, CODEOWNERS, schema; kiểm cả `dist/bundle/` nếu đã build |
| `make test` | Unit test Python trong `tests/` (`build.py`, bộ kiểm bundle, script CI) |
| `make check` (`python3 build.py --check --dry --repos ..`) | Kiểm mọi citation và mọi `make <target>` trong bài với các repo clone ở thư mục cha; không ghi `dist/` |
| `make drift` (`python3 ci/nightly_drift.py --dry-run`) | Báo cáo trôi nội dung theo `owner_team` (citation gãy, `review_due`, `valid_until` đã qua) vào `dist/drift/` |
| `make e2e` (`node tests/e2e.mjs`) | Kiểm giao diện end-to-end trong Chrome headless, cần `make build` trước (xem dưới) |
| `make codeowners` (`python3 build.py --codeowners`) | Sinh lại `.github/CODEOWNERS` từ `content/owners.json` và `owner_team` của bài |
| `make serve` | Build rồi phục vụ `dist/` ở `http://localhost:8000` (`PORT=...` để đổi) |
| `make clean` | Xoá `dist/` |

`REPOS=<thư mục>` đổi nơi tìm các repo clone cho `make check` và `make drift` (mặc định `..`).

Mở `dist/standalone.html` bằng trình duyệt, hoặc phục vụ `dist/` bằng một server tĩnh bất kỳ (`make serve`, hay `python3 -m http.server 8766 --directory dist`).

### Kiểm end-to-end

`tests/e2e.mjs` dựng một server tạm phục vụ `dist/` ở `127.0.0.1:8769`, mở thêm `dist/standalone.html` qua `file://`, và chạy 9 nhóm kiểm ở màn 1440×900 và 390×844: trang chủ, đổi vai trò, bài `flow-tc-outbox` (thanh quản lý, sơ đồ tuần tự, lab, quiz đảo đáp án, Báo bài sai), bài scene `flow-am-day-story` (hai lớp, Đoán trước kiểu chọn và kiểu số), sao lưu và nạp tiến độ, trang Mentor, thuật ngữ, bản đồ, tìm kiếm, và không tràn ngang trên điện thoại. Mọi lỗi console, lỗi trang hay request hỏng đều làm FAIL.

```bash
make build
OUT=/tmp/tca-shots node tests/e2e.mjs      # ảnh chụp vào $OUT, phải nằm ngoài repo
```

Cần `playwright-core` (cài trong repo, hoặc trỏ `PLAYWRIGHT=<đường dẫn node_modules/playwright-core>`) và Chrome (`CHROME=<đường dẫn>`, mặc định Chrome trên macOS). `PORT=` đổi cổng. Mã thoát là số nhóm kiểm FAIL. Bốn ảnh chụp: `prod-desktop-home.png`, `prod-desktop-lesson-scene.png`, `prod-desktop-report-mentor.png`, `prod-mobile-390.png`.

## Trang tĩnh làm được gì

Trang chạy không cần server hay đăng nhập; tiến độ lưu trong `localStorage` của trình duyệt.

- **Thanh quản lý trên mỗi bài:** team phụ trách (`owner_team`, tên lấy từ `content/owners.json`), ngày đã kiểm (`verified`), hạn rà lại (`review_due`). Nhãn đỏ khi `review_due` hoặc `valid_until` đã qua, nhãn vàng khi còn dưới 30 ngày; `fact_owner` hiện kèm khi có.
- **Báo bài sai:** hộp thoại điền sẵn `lesson_id`, tên bài, team phụ trách, chỗ sai (mục hoặc bước scene) và mô tả, rồi sinh báo cáo để chép vào kênh Slack của team hoặc ticket Plane nội bộ. Repo này công khai nên trang không tạo link issue GitHub.
- **Bài có scene:** mỗi bước hiện "Người dùng thấy gì" (`user_sees`) và ngăn **Xem code** (`code` cùng citation của bước). Vai Product thấy ngăn này đóng sẵn; các vai kỹ thuật thấy mở và tự đóng mở. Bước có `predict` hiện thẻ **Đoán trước** (chọn đáp án, hoặc nhập số và bấm Kiểm tra, chấp nhận cả `1.140` lẫn `1,14`) trước khi mở lời giải thích; có nút bỏ qua nên không bao giờ kẹt. Đoán sai thì câu đó vào Ôn tập.
- **Quiz:** thứ tự đáp án được đảo cố định theo `question_id` (mọi người thấy cùng một thứ tự, chữ A, B, C, D theo thứ tự hiển thị); tiến độ vẫn lưu chỉ số đáp án gốc nên `localStorage` cũ vẫn dùng được.
- **Sao lưu / Nạp tiến độ** (nút trên thanh trên cùng, trong menu bên và ở trang Mentor): tải file `techcoop-academy-progress-<YYYY-MM-DD>.json` định dạng `tca-progress/1`:

  ```json
  {
    "format": "tca-progress/1",
    "exported_at": "2026-12-17T09:00:00.000Z",
    "content_hash": "<DATA.meta.contentHash>",
    "role": "backend",
    "progress": { "lessons": {}, "steps": {}, "srs": {}, "predict": {} },
    "question_map": { "<legacy_key>": "<question_id>" },
    "learner": "tên tuỳ chọn"
  }
  ```

  Khi nạp, trang kiểm `format`, cảnh báo nếu `content_hash` khác bản đang mở, chuyển mọi khoá câu hỏi cũ sang vị trí mới theo `question_id`, rồi hỏi gộp hay thay thế.
- **Mentor và lộ trình nhóm (`#mentor`):** hiện ngay, không cần claude.ai: 8 lộ trình với số bài chính/tự chọn, giờ và số bài tới từng mốc 7/21/30/60/90 ngày; 11 nhóm phụ trách với số bài quá hạn hoặc sắp tới hạn (link thẳng tới bài); và bảng nạp một hay nhiều file `tca-progress/1` để xem vai trò, % lộ trình, mốc đã qua, tỉ lệ quiz đúng lần đầu, bài tiếp theo và ngày xuất của từng người. Mở trong claude.ai thì có thêm bảng tiến độ đồng bộ của nhóm.

## Thư mục

| Đường dẫn | Là gì |
|---|---|
| `content/` | Bài học (`lessons/`), câu chuyện isometric (`scenes/`), thuật ngữ, lộ trình (`plan.json`), bản đồ hệ thống (`system.json`), nhóm giữ bài (`owners.json`) |
| `src/` | Giao diện web, script thường không cần bundler: `app.js`, `scene.js` (sân khấu isometric), `diagrams.js`, `app.css`, `index.html` |
| `build.py` | Kiểm và đóng gói `content/` + `src/` thành `dist/` |
| `schema/` | JSON Schema của Content Bundle v1 và bộ kiểm chỉ dùng thư viện chuẩn |
| `ci/` | Gate 5, đẩy bundle sang Frappe, báo cáo drift hằng đêm, Jenkinsfile |
| `tests/` | Unit test Python cho build, schema và các script CI; `e2e.mjs` kiểm giao diện trong Chrome |
| `AUTHORING.md`, `SCENES.md` | Cách soạn bài và soạn câu chuyện |
| `templates/` | Mẫu bài cho từng `kind` |
| `docs/frappe-contract.md` | Hợp đồng tích hợp với Frappe (HR Portal) |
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
