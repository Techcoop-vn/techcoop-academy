# Soạn bài cho TechCoop Academy

Mỗi bài là một file Markdown trong `content/lessons/<phần>/<id>.md`. `build.py` đọc các file này, kiểm tra, rồi sinh trang web trong `dist/`.

```bash
python3 build.py            # build dist/ (index.html + dữ liệu, và standalone.html mở được offline)
python3 build.py --check    # build, rồi kiểm mọi đường dẫn code và lệnh make với các repo clone ở thư mục cha
```

Mở `dist/standalone.html` bằng trình duyệt để xem. Lỗi (ERROR) làm build trả về mã 1; cảnh báo (warn) nên sửa.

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

`kind`: `concept` (giải thích), `flow` (đi theo một luồng qua nhiều hệ thống), `lab` (làm tay), `reference` (bảng tra), `checkpoint` (bài kiểm tra mốc).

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
verified: 2026-11-25
goals:
  - Kể được 5 chặng của một đơn nội địa và trạng thái của từng chặng
  - Chỉ ra file code chuyển trạng thái sale order khi duyệt
sources:
  - services/farmnet/README.md
  - arch:services/farmnet.md
---
```

`roles` là id trong `content/curriculum.json` (`backend`, `odoo`, `frontend`, `mobile`, `data`, `qa`, `devops`, `pm`) hoặc `all`. `prereq` là id bài khác. `goals` viết thành việc làm được, đo được.

## Khung bài cố định

Dùng đúng các heading cấp 2 sau, theo thứ tự (bỏ phần không hợp với loại bài):

```markdown
## Khởi động      2–3 câu hỏi nhớ lại bài trước (dùng khối reveal để giấu đáp án)
## Hiểu          lý thuyết: một sơ đồ trước, rồi bảng, rồi văn bản. Không quá 3 khái niệm mới
## Làm           thực hành: lab, trace trong code, bài tập có đáp án ẩn
## Kiểm tra      khối quiz 4–6 câu
## Đọc thêm      1–3 nguồn chính (file trong repo), mỗi nguồn một dòng nói đọc để làm gì
```

Bên trong có thể dùng `###` tự do. Bài `reference` có thể bỏ Khởi động và Làm.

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

`?` câu hỏi, `+` đáp án đúng (đúng một), `-` đáp án sai (ít nhất 2), `!` giải thích (bắt buộc). Các đáp án dài xấp xỉ nhau, không để đáp án đúng lộ ra vì dài hơn hay chi tiết hơn; đổi vị trí đáp án đúng giữa các câu. Đáp án sai phải là hiểu lầm có thật, không phải câu đùa.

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

## Kiểm tra trước khi nộp

1. `python3 build.py --check` không có ERROR.
2. Mở `dist/standalone.html`, đọc lại bài, bấm hết sơ đồ và quiz.
3. Mỗi bài có ít nhất một sơ đồ hoặc bảng ở phần Hiểu, và một quiz.
