# Soạn bài cho TechCoop Academy

Mỗi bài là một file Markdown trong `content/lessons/<phần>/<id>.md`. `build.py` đọc các file này, kiểm tra, rồi sinh trang web trong `dist/`.

```bash
make build          # python3 build.py: dist/ (index.html + data/content.json, và standalone.html mở được offline)
make check          # python3 build.py --check --dry --repos ..: kiểm mọi đường dẫn code và lệnh make với các repo clone
make content-test   # python3 ci/content_test.py: Gate 5, 17 luật ghi ở đầu file ci/content_test.py
make bundle         # python3 build.py --bundle: thêm dist/bundle/ cho Frappe và kiểm schema
make test           # unit test Python trong tests/
make drift          # python3 ci/nightly_drift.py --dry-run: bài trôi (citation gãy, review_due, valid_until) theo owner_team
make e2e            # node tests/e2e.mjs: kiểm giao diện trong Chrome headless (cần make build trước)
```

Mở `dist/standalone.html` bằng trình duyệt để xem. Lỗi (ERROR) làm build trả về mã 1; cảnh báo (warn) nên sửa. `python3 build.py --only <id>` chỉ in lỗi của một bài; `python3 build.py --words` liệt kê bài vượt ngân sách chữ.

## Nguyên tắc nội dung

1. **Code là nguồn đúng.** Mọi khẳng định về hệ thống phải dẫn về file thật: viết đường dẫn trong dấu backtick, ví dụ `services/tc-services/cmd/server/main.go:120`. Repo khác tc-api thêm tiền tố: `arch:system-map.md`, `infra:docs/cloud-setup.md`, `dwh:models/...`, `frappe:...`, `connect-app:...`, `qc-app:...`, `invoice:...`, `ci-shared:...`, `plugins:...`, `n8n:...`, `glossary:...`. Build biến chúng thành link GitHub và `--check` xác minh file và số dòng tồn tại.
2. **Không bịa.** Không có trong code hay tài liệu thì không viết. Chỗ chưa chắc thì nói thẳng là chưa xác minh và chỉ người hoặc file cần hỏi.
3. **Không có bí mật.** Không mật khẩu, token, chuỗi kết nối, IP nội bộ, allowlist firewall. Tên biến môi trường và hostname công khai thì được.
4. **Không ghi nguồn gốc quyết định** kiểu "(QA chốt 10/11)". Viết luật như một sự thật.
5. **Tiếng Việt, giữ thuật ngữ kỹ thuật tiếng Anh** (model, field, record, handler, migration, PR…). Câu ngắn, chủ động, nói thẳng việc cần làm. Không câu sáo, không emoji, không kết bài bằng lời kêu gọi.
6. **Một khái niệm, một tên.** Dùng đúng từ trong `content/glossary.md`. Nếu cần từ mới, thêm vào glossary.

## Ít chữ, nhiều hình

Người học nhìn để hiểu, không ngồi đọc. Mỗi ý là một hình, một ô số hay một dòng bảng, không phải một đoạn văn.

| Phần | Ngân sách |
|---|---|
| Cả bài, văn xuôi ngoài khối | ≤ 120 chữ (bài `reference` được dài hơn vì là bảng tra) |
| Một đoạn | ≤ 2 câu, mỗi câu ≤ 25 tiếng |
| Hiểu | 1 câu nói bài trả lời câu hỏi gì → hình (`facts`, `calendar`, `seq`, `states`, `tree`, `layers`, cảnh) → bảng ≤ 4 dòng |
| Ô bảng | ≤ 12 tiếng |
| Đáp án `reveal` | ≤ 2 câu |
| Quiz | 3–4 câu; lời giải thích ≤ 1 câu |
| Ghi chú `> [!note]` | ≤ 1 câu |
| Đọc thêm | link + ≤ 10 tiếng nói đọc để làm gì |

Cách đổi văn thành hình:

- Con số đáng nhớ → `facts`.
- Việc theo tháng, theo mùa → `calendar`.
- Ai làm gì theo thứ tự → `seq`. Trạng thái đổi qua lại → `states`. Phân loại → `tree`. Tầng, nhóm → `layers`.
- So sánh hai, ba thứ → bảng.
- Danh sách hệ quả → bảng "Việc gì xảy ra | Ai thấy | Hệ thống phải làm gì".

Giọng văn theo skill `viet-nhu-nguoi` (`.claude/skills/viet-nhu-nguoi`): bỏ câu dựng đà, câu chốt lặp ý, vế đối lập làm dáng. Sau khi rút gọn, so dữ kiện với bản cũ:

```bash
python3 -I ../.claude/skills/viet-nhu-nguoi/scripts/check_facts.py <bản cũ> <bản mới>
python3 build.py --words      # liệt kê bài vượt ngân sách chữ
```

## Đường cong học: mỗi bài một chặng

| level | Tên | Bài ở chặng này làm gì |
|---|---|---|
| `start` | Định hướng | Tuần đầu, công cụ, cách làm việc |
| `foundation` | Nền tảng | Nghiệp vụ TechCoop, ngôn ngữ chung; không cần đọc code |
| `theory` | Hệ thống | Kiến trúc, từng service, các luồng end-to-end qua code |
| `practice` | Thực hành | Lab trên máy local: chạy, trace, sửa, test, mở PR |
| `advanced` | Nâng cao | Thay đổi xuyên service, contract, bảo mật, tiền, sự cố |
| `mastery` | Làm chủ | Kiểm tra mốc và capstone theo vai trò |

`kind`: `story` (kể một tình huống nghiệp vụ trên scene), `concept` (giải thích), `flow` (đi theo một luồng qua nhiều hệ thống), `lab` (làm tay), `reference` (bảng tra), `checkpoint` (bài kiểm tra mốc).

Bắt đầu bài mới từ mẫu trong `templates/` (`lesson-<kind>.md`): đủ front matter và đúng khung bài.

## Front matter

```markdown
---
id: flow-domestic-order
title: Một đơn hàng nội địa đi qua FarmNet
level: theory
kind: flow
minutes: 25
roles: [backend, odoo, qa, pm]
prereq: [domestic-vs-export, system-map]
summary: Hợp đồng khung, SO/PO, duyệt, giao hàng, hoá đơn: từng bước trong code FarmNet.
owner_team: farmnet-farmlink
verified: 2026-11-25
goals:
  - Kể được 5 chặng của một đơn nội địa và trạng thái của từng chặng
  - Chỉ ra file code chuyển trạng thái sale order khi duyệt
sources:
  - services/farmnet/README.md
  - arch:services/farmnet.md
---
```

`roles` là id trong `content/plan.json` (`backend`, `odoo`, `frontend`, `mobile`, `data`, `qa`, `devops`, `pm`) hoặc `all`. `prereq` là id bài khác. `goals` viết thành việc làm được, đo được.

Front matter là nguồn duy nhất của metadata bài. `content/plan.json` chỉ giữ phần, thứ tự và ghi chú kế hoạch (`dossiers`, `brief`, `parallel_from`, `lens`, `role_prereq`, `facts`); `build.py` báo lỗi nếu plan.json lặp lại `title`, `minutes`, `roles`…

| Khoá | Bắt buộc | Ý nghĩa |
|---|---|---|
| `owner_team` | có | id nhóm giữ bài đúng, trong `content/owners.json`. Đổi thì chạy `make codeowners` (`python3 build.py --codeowners`). Trang hiện tên nhóm ở thanh quản lý và trong báo cáo Báo bài sai |
| `verified` | có | ngày đối chiếu bài với code, `YYYY-MM-DD`, không ở tương lai; hiện là "Đã kiểm" |
| `scene` | | id scene trong `content/scenes/` (xem `SCENES.md`); bài có scene bỏ phần Hiểu |
| `recommended` | | id bài nên đọc trước, không khoá |
| `optional`, `audience`, `access` | | `optional: true`; `audience: mentor`; `access: mentor-granted` |
| `fact_owner` | | chủ nghiệp vụ của dữ kiện chính sách có hạn (ví dụ Credit Ops), không phải GitHub handle; hiện là "Chủ dữ kiện" trên thanh quản lý |
| `valid_from`, `valid_until` | | ngày dữ kiện bắt đầu, hết hiệu lực. `valid_until` đã qua thì build và Gate 5 cảnh báo, thanh quản lý gắn nhãn đỏ và trang Mentor liệt kê bài |
| `review_due` | | hạn rà lại khi có hạn thật, không trước `verified`. Không ghi thì build tự tính `verified` + 90 ngày, hoặc `valid_until` nếu sớm hơn. Đã qua thì nhãn đỏ, còn dưới 30 ngày thì nhãn vàng |

Front matter chỉ đọc giá trị phẳng và danh sách; không viết khoá lồng nhau kiểu `facts: {…}`.

## Khung bài cố định

Dùng đúng các heading cấp 2 sau, mỗi heading tối đa một lần, theo thứ tự. Phần nào được bỏ (Gate 5, luật 3):

```markdown
## Khởi động      2–3 câu hỏi nhớ lại bài trước (dùng khối reveal để giấu đáp án)
## Hiểu          lý thuyết: một sơ đồ trước, rồi bảng, rồi văn bản. Không quá 3 khái niệm mới
## Làm           thực hành: lab, trace trong code, bài tập có đáp án ẩn
## Kiểm tra      khối quiz 3–4 câu
## Đọc thêm      1–3 nguồn chính (file trong repo), mỗi nguồn một dòng nói đọc để làm gì
```

| Phần | Khi nào được bỏ |
|---|---|
| Khởi động | Luôn được bỏ |
| Hiểu | Bài có `scene:` (sân khấu thay phần Hiểu) hoặc `kind: checkpoint` |
| Làm | Bài `kind: reference` |
| Kiểm tra, Đọc thêm | Không bao giờ. Kiểm tra có ít nhất một khối quiz và ba câu; Đọc thêm có link `#route`, `https://` hoặc citation kiểm được |

Không dùng `#` (H1); chữ trước heading cấp 2 đầu tiên được phép. Bên trong có thể dùng `###` tự do. Mọi quiz nằm trong Kiểm tra, mọi lab nằm trong Làm.

## Markdown được hỗ trợ

Đoạn văn, `**đậm**`, `*nghiêng*`, `` `code` ``, link `[chữ](https://...)` hoặc link trong học viện `[chữ](#l-<id>)`, `#svc-<id>`, `#g-<thuật-ngữ>`, `#map`, `#flows`; danh sách `-` và `1.` (lồng bằng 2 dấu cách); bảng `| a | b |`; khối code ```` ```bash ````; đường kẻ `---`.

Hộp nhấn mạnh (callout):

```markdown
> [!rule] Chỉ tc-services được đọc database của hệ thống khác
> Mọi service khác đi qua gRPC, HTTP hoặc sự kiện.
```

Loại: `rule` (luật phải theo), `trap` (chỗ hay sai, kèm ví dụ thật), `tip`, `note`, `win` (kết quả đạt được).

## Khối tương tác

Mỗi khối là một code fence có tên. Cú pháp chính xác:

### quiz

```quiz
? Ai được đọc thẳng database của FarmGate?
- FarmHub, vì nó hiển thị doanh thu
+ tc-services, chỉ đọc, làm nguồn đơn hàng
- Mọi service có quyền đọc trên techcoop-db1
! Theo `arch:system-map.md`, chỉ tc-services đọc database hệ thống khác; warehouse đọc để báo cáo.
```

`?` câu hỏi, `+` đáp án đúng (đúng một), `-` đáp án sai (ít nhất 2), `!` giải thích (bắt buộc, ít nhất 8 ký tự chữ). Các đáp án dài xấp xỉ nhau, không để đáp án đúng lộ ra vì dài hơn hay chi tiết hơn; đổi vị trí đáp án đúng giữa các câu. Đáp án sai phải là hiểu lầm có thật, không phải câu đùa.

Mỗi câu có `question_id` cố định `<bài>:quiz<k>:<i>`. Trang web đảo thứ tự đáp án theo `question_id` (cùng một thứ tự cho mọi người, chữ A, B, C, D theo thứ tự hiển thị) nên vị trí đáp án đúng khi soạn không lộ ra; bundle cho Frappe và tiến độ người học vẫn dùng thứ tự gốc. Sửa chữ của một đáp án không làm mất tiến độ, nhưng đổi thứ tự đáp án trong file thì câu trả lời cũ của người học trỏ sang đáp án khác.

### seq (sơ đồ tuần tự, người học bấm từng bước)

```seq
title: AM mở danh sách khách hàng
actors: web=FarmHub web | bff=farmhub | tcs=tc-services | pg=Postgres
web -> bff: GET /api/v2/customers @ services/farmhub/api-specs/api-gateway.v2.yaml :: Loader gọi API client sinh từ OpenAPI.
bff -> tcs: CustomerService.ListCustomers @ services/farmhub/internal/... :: Qua gRPC mTLS, kèm email người dùng.
tcs -> pg: SELECT ... FROM dataservice.customers
pg --> tcs: rows
tcs --> bff: ListCustomersResponse
note bff, tcs: Lọc theo AM đăng nhập ở tc-services, không ở UI
== Sự kiện ==
tcs ->> bus: customer.updated
```

`->` gọi, `-->` trả về, `->>` sự kiện bất đồng bộ. Sau dấu `:` là nhãn ngắn (dưới 40 ký tự), `@ đường-dẫn` là code của bước đó, `:: chi tiết` là giải thích hiện khi người học bấm vào bước. `note a, b: chữ` ghi chú trải trên các actor. `== Nhãn ==` chia giai đoạn. Tối đa 6 actor, tối đa 16 bước.

### states (vòng đời trạng thái)

```states
title: Trạng thái Goods Delivery
flow: draft > booking > stuffing > handover > done > closed
labels: draft=Nháp | booking=Đặt chỗ | stuffing=Đóng hàng | handover=Đang vận chuyển | done=Đã giao | closed=Đã chốt
notes: handover=Cần tờ khai, invoice thương mại, vận đơn. Tạo invoice cho người mua.
side: draft > cancel = huỷ | booking > cancel
```

Trạng thái viết đúng key trong code. `side` là chuyển trạng thái ngoài luồng chính (`từ > đến = nhãn`).

### tree (cây từ trên xuống)

```tree
title: Monorepo tc-api
tc-api | Techcoop-vn/tc-api
  services | mỗi service một thư mục
    tc-services | Go gRPC
    farmhub | Go BFF
  integration | test tích hợp
```

Mỗi cấp thụt 2 dấu cách; `nhãn | chú thích`.

### layers (các tầng)

```layers
title: Các tầng trong một domain của tc-services
Transport :: gRPC handler ~ internal/order/interfaces/grpc
Application :: Use case ~ internal/order/application
Domain :: Entity, luật ~ internal/order/domain
```

`Tầng :: hộp ~ chú thích | hộp ~ chú thích`.

### tour (đi theo luồng trên bản đồ hệ thống)

```tour
title: Một sự kiện đơn hàng đi từ FarmNet tới FarmHub
1. farmnet > service-bus : FarmNet phát order.changed @ services/farmnet/... :: Sau khi SO đổi trạng thái.
2. service-bus > farmhub : FarmHub nhận sự kiện :: Consumer ghi processed event để không xử lý lặp.
```

`from` và `to` là id node trong `content/system.json`.

### map (bản đồ hệ thống, làm nổi bật vài node)

```map
focus: tc-services, farmgate, farmnet
caption: tc-services gom đơn từ hai nguồn
```

### lab (thực hành từng bước)

```lab
title: Chạy FarmHub trên máy
env: macOS, đã clone `tc-api`, có Docker
1. Lấy secret cho FarmHub
$ make secrets TARGET=farmhub
= Có file trong ~/.config/tc-api/
? Lỗi gcloud: chạy gcloud auth login trước.
2. Khởi động stack
$ DEV_SLOT=1 make start TARGET=farmhub
= Web ở http://localhost:3101
```

Bước đánh số `1.`; `$` là lệnh (chép y nguyên từ Makefile/README, kèm citation ở bài), `=` kết quả mong đợi, `?` gợi ý khi kẹt. Chỉ dùng lệnh có thật; `--check` kiểm từng `make <target>`.

### check (checklist người học tự tick)

```check
title: Trước khi mở PR
- [ ] Chạy make fmt và make lint :: Theo tc-api/CLAUDE.md
- [ ] Test chạy xanh
```

### facts (ô số lớn)

```facts
title: Một ngày giao hàng của HTX
8.550 tr :: phải trả thành viên ngay khi cân
300 tr :: HTX đang có
! 8.250 tr :: thiếu, đúng ngày giao
```

`giá trị :: nhãn`, giá trị ≤ 14 ký tự. Dấu `!` đầu dòng tô màu rủi ro, `+` tô màu tốt. `title` không bắt buộc.

### calendar (lịch 12 tháng)

```calendar
title: Mùa thu hoạch
Cà phê :: 10-12 ~ Tây Nguyên
Hồ tiêu :: 12-3
! HTX cần tiền :: 10-1
```

`Tên :: tháng-tháng ~ chú thích`; khoảng được vắt qua năm (`12-3`), nhiều khoảng cách nhau bằng dấu phẩy. Dấu `!` đầu dòng tô màu rủi ro.

### reveal (đáp án ẩn)

```reveal
title: Xem đáp án
Nội dung Markdown bình thường.
```

## Bài có scene: hai lớp và Đoán trước

Bài `scene:` lấy phần chính từ `content/scenes/<id>.json`; cách viết scene ở `SCENES.md`. Scene hệ thống (tầng Systems) viết mỗi bước hai lớp:

| Trường của bước | Trang hiện thế nào |
|---|---|
| `user_sees` | Khung "Người dùng thấy gì": chữ thường, một câu về màn hình người dùng |
| `code` | Ngăn **Xem code** ngay dưới, kèm các `cite` của bước. Vai Product (`lens.pm` trong `plan.json` ghi "ẩn") thấy ngăn đóng sẵn với ghi chú "Ẩn mặc định theo vai Product — bấm để mở"; vai kỹ thuật thấy mở |
| `predict` | Thẻ **Đoán trước** hiện trước lời giải thích của bước (thân bước, ý chính, Xem code chỉ mở sau khi trả lời hoặc bấm bỏ qua) |

`predict` có hai dạng, `build.py` chuẩn hoá thành `kind`:

```json
{ "question": "Lớp nào chặn?", "options": ["Giao diện", "tc-services", "BFF"], "answer": 2, "explain": "BFF so AM phụ trách ..." }
{ "question": "DIO 20 → 12 thì CCC bao nhiêu?", "answer": "57", "explain": "CCC = 12 + 45 − 0 = 57 ngày." }
```

- `kind: "choice"`: có `options` (ít nhất 2), `answer` là chỉ số từ 0.
- `kind: "number"`: không có `options`, `answer` là chuỗi số. Người học gõ số và bấm Kiểm tra; trang chấp nhận dấu `.` hoặc `,` làm phân cách nghìn hay thập phân và dấu trừ `−` (ví dụ `−1.140` khớp `"-1140"`). Ghi rõ đơn vị trong câu hỏi.

Đoán sai thì câu vào Ôn tập (hộp 1, hỏi lại ngay), giống câu quiz sai. `question` và `explain` bắt buộc; mỗi scene hệ thống nên có một bước đoán trước ngay trước bước tình huống.

## Sau khi bài lên trang

- **Báo bài sai:** mỗi bài có nút này trên thanh quản lý. Người học chọn chỗ sai và mô tả, trang sinh báo cáo (kèm `lesson_id`, `owner_team`, `fact_owner`, ngày kiểm, bản nội dung) để dán vào kênh Slack của team phụ trách hoặc ticket Plane nội bộ. Repo học viện công khai nên không mở issue GitHub công khai từ trang. Team phụ trách sửa bài, cập nhật `verified`, và nếu có hạn thì `review_due`.
- **Hạn rà lại:** `make drift` và trang Mentor (`#mentor`) liệt kê bài quá `review_due` hoặc `valid_until` theo từng team.
- **Tiến độ:** người học tải file `tca-progress/1` ở "Sao lưu / Nạp tiến độ" và gửi mentor; mentor nạp file ở trang Mentor để xem cả nhóm.

## Kiểm tra trước khi nộp

1. `make check` và `make content-test` không có ERROR (`python3 ci/content_test.py --only <id>` để xem riêng một bài).
2. `make build`, mở `dist/standalone.html`, đọc lại bài, bấm hết sơ đồ, quiz và (với scene) từng bước, cả thẻ Đoán trước.
3. Mỗi bài có ít nhất một sơ đồ hoặc bảng ở phần Hiểu (hoặc một scene), và một quiz.
4. Đổi giao diện (`src/`) thì chạy thêm `make test` và `make e2e`.
