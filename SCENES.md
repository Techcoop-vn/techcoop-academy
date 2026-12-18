# Bài kể chuyện có sân khấu (scene)

Một scene là phần chính của bài kiểu "story": một sân khấu isometric ở giữa, câu chuyện từng bước ở bên phải, thanh số liệu cộng dồn ở trên, dòng thời gian các bước ở dưới. Người học bấm Tiếp (hoặc phím →) để đi từng bước; mỗi bước thêm đúng một ý lên sân khấu.

Cách dạy lấy cảm hứng từ khoá "Designed to Scale": mở đầu bằng một **vấn đề có thật**, mỗi bước giải quyết một phần của vấn đề bằng một **cách làm** và thêm đúng một thành phần lên sân khấu, chèn một **tình huống** làm hỏng thứ vừa dựng để thấy vì sao cần bước tiếp theo, kết thúc bằng **tổng kết** có bảng số liệu.

## File

Mỗi scene là một file `content/scenes/<id>.json`. Bài dùng scene bằng front matter `scene: <id>`; trang bài sẽ hiện sân khấu ở trên cùng, phần Markdown còn lại (Làm, Kiểm tra, Đọc thêm) ở dưới.

```json
{
  "id": "domestic-order-story",
  "title": "Một đơn cà phê nội địa",
  "subtitle": "Đại lý cần hàng nhưng chưa có tiền. TechCoop đứng giữa thế nào?",
  "metrics": [
    { "id": "advance", "label": "TechCoop đã ứng", "unit": "triệu VND" },
    { "id": "owed", "label": "Khách đang nợ", "unit": "triệu VND" },
    { "id": "day", "label": "Thời gian", "unit": "" }
  ],
  "actors": [
    { "id": "farmer", "label": "Nông hộ", "sub": "trồng cà phê", "icon": "farmer", "x": 0, "y": 1 },
    { "id": "buyer", "label": "Đại lý", "sub": "khách hàng", "icon": "shop", "x": 4, "y": 1 },
    { "id": "tc", "label": "TechCoop", "sub": "đứng giữa", "icon": "company", "x": 2, "y": 0 }
  ],
  "learn": [
    "Vì sao người mua nông sản thiếu vốn lưu động",
    "TechCoop ứng tiền và thu lại thế nào",
    "Phí và rủi ro của khoản ứng"
  ],
  "steps": [
    {
      "tag": "problem",
      "short": "Thiếu vốn",
      "title": "Đại lý cần hàng nhưng chưa có tiền",
      "body": "Một đại lý ở Đắk Lắk cần 20 tấn cà phê để giao cho nhà rang. Nhà rang trả tiền sau 30 ngày, còn nông hộ muốn nhận tiền ngay khi giao.",
      "key": "Khoảng trống giữa lúc phải trả và lúc được nhận tiền gọi là nhu cầu vốn lưu động.",
      "changes": ["Thêm nông hộ và đại lý"],
      "show": ["farmer", "buyer"],
      "flows": [{ "from": "buyer", "to": "farmer", "kind": "request", "label": "cần 20 tấn" }],
      "metrics": { "advance": "0", "owed": "0", "day": "Ngày 0" },
      "learned": [0]
    }
  ]
}
```

Số liệu trong scene là **ví dụ minh hoạ** do người viết đặt ra cho dễ hiểu (đánh dấu rõ trong `subtitle` hoặc bước đầu là "ví dụ"); không dùng số liệu khách hàng thật.

## Trường

| Trường | Bắt buộc | Ý nghĩa |
|---|---|---|
| `id`, `title`, `subtitle` | có | Tên scene, một câu nêu vấn đề |
| `metrics` | không | 2–5 chỉ số hiện ở thanh trên; mỗi bước có thể đặt giá trị mới (chuỗi); giá trị giữ nguyên tới khi bước khác đổi |
| `actors` | có | Các nhân vật hoặc hệ thống trên sân khấu. `x`, `y` là ô trên lưới isometric (số nguyên ≥ 0); hai actor không trùng ô |
| `learn` | có | 3–6 điều người học sẽ nắm, tự tick khi tới bước có `learned` chứa chỉ số đó |
| `steps` | có | 6–14 bước |

Mỗi bước:

| Trường | Ý nghĩa |
|---|---|
| `tag` | `problem` (vấn đề), `concept` (khái niệm), `how` (cách làm), `case` (tình huống, thường là chỗ hỏng), `risk` (rủi ro), `recap` (tổng kết, luôn là bước cuối) |
| `short` | Nhãn trên dòng thời gian, tối đa 14 ký tự |
| `title` | Tiêu đề bước, một câu |
| `body` | 1–3 đoạn ngắn (Markdown inline: `**đậm**`, `` `code` ``, citation) |
| `key` | Ý chính của bước (một câu), hiện trong khung nổi bật |
| `changes` | Danh sách "điều vừa thay đổi" trên sân khấu |
| `show` / `hide` | Actor thêm vào / gỡ khỏi sân khấu từ bước này |
| `focus` | Actor được làm nổi bật ở bước này |
| `alert` | Actor đang có vấn đề (viền đỏ) |
| `flows` | Mũi tên có chấm chạy ở bước này: `from`, `to`, `kind`, `label` (dưới 26 ký tự) |
| `metrics` | Giá trị mới cho các chỉ số |
| `learned` | Chỉ số trong `learn` được tick ở bước này |
| `card` | Thẻ hiện trên sân khấu: `{ "title", "rows": [["nhãn", "giá trị"], ...], "foot" }`, thường ở bước tổng kết |
| `cite` | Đường dẫn code làm chứng cho bước (cùng cú pháp citation như bài học) |

`kind` của flow quyết định màu và kiểu chấm: `money` (tiền), `goods` (hàng), `doc` (chứng từ, hợp đồng), `data` (dữ liệu giữa hệ thống), `request` (yêu cầu, câu hỏi), `event` (sự kiện bất đồng bộ), `risk` (rủi ro, nợ quá hạn).

`icon` của actor: `farmer`, `coop`, `warehouse`, `truck`, `ship`, `factory`, `shop`, `buyer`, `globe`, `company`, `bank`, `money`, `contract`, `customs`, `phone`, `laptop`, `server`, `database`, `queue`, `cloud`, `shield`, `chart`, `person`, `team`, `scale`, `qr`.

## Viết một scene tốt

1. Bước 1 luôn là `problem`: một người cụ thể gặp một khó khăn cụ thể. Không mở bằng định nghĩa.
2. Mỗi bước thêm tối đa một actor hoặc một mũi tên mới. Người học phải nói được "bước này thay đổi gì".
3. Có ít nhất một bước `case` hoặc `risk`: chuyện gì xảy ra khi một mắt xích hỏng (khách trả chậm, hàng sai chuẩn, hệ thống không trả lời). Đó là lý do cho bước tiếp theo.
4. Số liệu trên thanh chỉ số phải cộng trừ đúng qua từng bước; người học dùng chúng để tự kiểm tra hiểu biết.
5. Bước cuối là `recap` với `card` tổng kết và 3–5 câu chốt.
6. Scene nghiệp vụ (tầng móng) không cần code; scene hệ thống gắn `cite` cho các bước chạm code.

## Bố cục sân khấu (build kiểm tra tự động)

- **Khoảng cách giữa hai actor:** với hai ô `(x1, y1)` và `(x2, y2)`, phải có `|dx − dy| ≥ 2` hoặc `|dx + dy| ≥ 3` (với `dx = x1 − x2`, `dy = y1 − y2`). Ô sát nhau làm khối đè lên nhau; build báo ERROR.
- Hai actor cùng hàng ngang trên màn hình: cách nhau 2 ô theo `x` với cùng `y` (ví dụ `(0,0)`, `(2,0)`, `(4,0)`). Một hàng sâu hơn: tăng `y` thêm 3 (ví dụ `(0,3)`, `(2,3)`).
- **Mũi tên không được đi xuyên qua khối khác.** Nếu A và C nằm thẳng hàng với B ở giữa, flow A → C sẽ chui qua B; build cảnh báo. Đổi chỗ B ra khỏi đường thẳng.
- Nhãn flow dưới 26 ký tự; nhãn tên actor ngắn, phần giải thích để ở `sub`.
- Tên actor và nhãn flow được tự đặt vào chỗ trống. Nếu build cảnh báo "cannot find a free spot" hoặc "names ... would overlap", giãn các actor ra xa nhau.
- Thẻ `card` tự chọn góc sân khấu ít che nhất; không còn góc trống thì thẻ chuyển xuống dưới sân khấu.
- Trong trình duyệt có thể kiểm tra toàn bộ một scene: `Scenes.mount(el, scene).audit()` trả về danh sách mọi chỗ chồng lấn ở mọi bước.

## Optional shared-player adapter

Only `techcoop-middle-story` and `flow-disbursement-story` are enabled by the preview host. No authoring JSON changes or per-lesson scene copies are required. `adaptAcademyScene(lesson, scene, {levelLabel})` consumes the **Python-enriched** lesson/scene objects, not raw Markdown JSON.

- Actor coordinates retain the Academy projection `(102(x-y), 59(x+y))` with a uniform `.8` normalization into the shared grid. They never relayout between steps. One fixed lesson frame comes from main's actor/name bounds and expands only where actual shared silhouettes/name/status pills need a 4px margin. Metrics reserve two value lines so changing text does not change screen scale. Icons, labels and full `sub` descriptions remain in actor popovers; people, stores and icon-bearing blocks retain the shared renderer's shapes.
- `show`, `hide`, metrics and learned goals accumulate from the beginning, so direct timeline jumps and backward navigation produce the same state. Missing metrics are supported. Metrics retain source units and strings; the adapter does not reset risk-case values at recap.
- `lesson-player-routing.js` derives geometry from Academy main `scene.js`, not IsoLearn grid lanes: each active flow is one quadratic with the original start/end side, active-step index parity and bend. Actor/name bounds, fixed frame and flow-label candidate order/cost follow the same source. Explicit source `from → to`, flow order and current activity are retained. No per-lesson geometry is hardcoded.
- Historical curves use raw cumulative prior-flow indices **before** first-occurrence deduplication, and appear only while both endpoints remain visible. They keep their kind's color at `.45` opacity, with `3 5` dashes and no marker/packets, as main. Active host strokes use `7 6` dashes after the shared entrance draw; only current flows emit packets.
- Two explicit geometric exceptions: exact reversed active duplicates translate by ±3 source units perpendicular to travel (currently business step 1); hidden terminals are shortened along the same quadratic using a De Casteljau subcurve, with 3 world units of clearance from the new silhouette. No grid detour or interior bend change. If overlapping endpoint silhouettes consume the entire interval, the renderer retains the authored curve/direction rather than reversing it; arbitrary such custom data may still be occluded.
- Labels retain source quadratic parameter/offset placement; the shared renderer maps that parameter into the displayed subcurve. Packets sample that exact SVG path. This follows main's curve trajectory and stops at the new box edge, **not** pixel-identical legacy endpoints or typography. Box-face names and store/people pills remain native to the shared renderer.
- Authored nonempty `focus` remains unioned with current flow IDs, keeping current arrows, labels, packets and endpoints bright. Embedded strokes, marker heads, packets, legends and sequence arrows share Academy `--f-*` colors. Node faces retain the assigned IsoLearn palette and `darkColor` variants; Academy leaves `--lp-node-top/left/right` unset. All styling is host-scoped; default polyline lessons, entrance timing, zoom/pan and other product behavior remain unchanged.
- Generated body/key/card/citation HTML becomes structured rich content through an inert template and a tag allowlist. Scripts, styles, embedded media and event/style attributes are discarded; links allow only HTTPS or simple local hash routes, and external links receive `noopener noreferrer`. The shared renderer escapes text and validates tags/links again. Actor descriptions and changes are plain text/escaped Markdown. This is not a general HTML embedding API.
- Cards become narration tables, with their title, rows and footnote, rather than potentially clipped SVG overlays. Step citations stay with their narration; lesson goals appear at the first step and lesson sources at the last. `user_sees`, `code` and `predict` are left out, because `main` neither renders nor validates them. Original lesson body/quiz/completion remains on `#l-…`. Step 1 also lists every actor with its `sub`, so the descriptions shown under names on `main` stay readable without the pointer-only popover. Step tags, flow names and panel headings ("Điều vừa thay đổi", "Bạn sẽ hiểu", "Trong code") follow `window.Scenes.TAGS`/`FLOW` and `scene.js`. History curves are marked `history: true`, so a node popover lists only the current step's flows under "Ở bước này".
- Preview begins at the first actual step, without the legacy intro gate. Goals show coverage at the current position, not persisted learning. Small screens stack narration and allow diagram zoom/pan; full actor descriptions and cards remain readable outside the diagram. Full mode is in-player presentation, not native browser fullscreen.
