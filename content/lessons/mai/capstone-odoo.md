---
id: capstone-odoo
title: "Capstone Odoo: đối chiếu một con số từ UI tới DB tới gRPC"
level: mastery
kind: checkpoint
minutes: 110
roles: [odoo]
prereq: [lab-odoo-migration, adv-odoo-access-approvals, adv-money-correctness, cp-day60]
summary: Capstone là một ticket thật mentor chọn khoảng ngày 60, ship trước ngày 90 - design doc qua design-loop, PR, bằng chứng smoke, ghi chú rollback. Đề dự phòng - với một đơn bán FarmGate trên DB local, trace doanh thu và dư nợ qua form Odoo, cột DB, field compute và ListOrders của tc-services, rồi viết lại thành field map.
owner_team: farmgate
verified: 2026-12-03
goals:
  - Viết field map cho doanh thu và dư nợ của một đơn bán FarmGate, mỗi dòng có nhãn form, cột DB, hàm compute và field gRPC
  - Chỉ ra con số nào tc-services đọc, con số nào không đi qua, và đồng tiền của từng con số
  - Ship một ticket Odoo thật có migration đúng luật, test đổi user, smoke test và ghi chú rollback
sources:
  - services/farmgate/salefarmgate/farmdigital_sales/models/sales.py
  - services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go
  - services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go
  - services/tc-services/proto/order/v1/order.proto
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
---

## Khởi động

```reveal
title: 1. Đơn pháp nhân Singapore có revenue_invoice_vnd = 10.000. Bao nhiêu VND?
Không phải 10.000 VND: với `farmgatesg`, cột "VND" mang USD, `to_currency_vnd` là 1.0 (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:23-31`). Ôn: [đúng về tiền](#l-adv-money-correctness).
```

```reveal
title: 2. Sửa 200 dòng bằng SQL, không đổi write_date. Warehouse thấy gì?
Giá trị cũ: chỉ lùi 6 giờ dưới mốc `write_date` (`dwh:warehouse-v2/README.md:215-219`). Ôn: [migration hai ERP](#l-lab-odoo-migration).
```

```reveal
title: 3. Test quyền gọi sudo() trước khi ghi chứng minh gì?
Không gì: `.sudo()` bỏ qua quyền (`services/farmgate/REVIEW.md:44-51`); dùng `with_user`. Ôn: [quyền và chuỗi duyệt](#l-adv-odoo-access-approvals).
```

## Hiểu

Capstone là một ticket thật tới production. Đề dự phòng luyện việc truy một con số: đến từ đâu, đi tới đâu.

```seq
title: Doanh thu một đơn bán FarmGate đi tới FarmHub
actors: ui=Form Odoo | orm=Field compute | db=Postgres FarmGate | tcs=tc-services | bff=FarmHub
ui -> orm: Xác nhận hoá đơn @ services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:899 :: Hoá đơn done thì revenue_invoice_vnd tính lại.
orm -> db: Ghi cột stored @ services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:136 :: store=True nên đọc được bằng SQL.
bff -> tcs: OrderService.ListOrders
tcs -> db: SELECT chỉ đọc @ services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:99-121 :: tc-services đọc thẳng DB FarmGate, không qua Odoo.
db --> tcs: sum_all, revenue, revenue_invoice_vnd, status_receipt
note tcs: Chọn số gốc, gắn đồng tiền gốc, quy đổi
tcs --> bff: amount_total_base, cal_amount_total @ services/tc-services/proto/order/v1/order.proto:113-140
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| Field map | Một con số qua form, cột DB, compute, gRPC, kèm đồng tiền | Sản phẩm bài này |
| Số gốc và số quy đổi | `*_base` theo đồng tiền pháp nhân; `cal_*` đã quy đổi, chỉ ListOrders điền | `services/tc-services/proto/order/v1/order.proto:108-140` |
| Thứ không đi qua | Có trên form chưa chắc có trong gRPC | Bạn tự tìm |

> [!rule] Chỉ dùng DB local có seed và đơn tự tạo; không nạp dump production có dữ liệu cá nhân vào worktree (`services/farmgate/Makefile:275`).

## Làm

### Đề dự phòng (bài tập)

> [!note] Khi chưa có ticket Odoo phù hợp; kết quả là field map, không phải PR lên `main`.

AM hỏi: "Doanh thu và số còn nợ của đơn này trên FarmHub có giống FarmGate không?"

| Yêu cầu (một đơn, một hoá đơn xác nhận, một khoản trả một phần) | |
|---|---|
| 1. Form | Tổng tiền, doanh thu dự kiến, thực tế, số dư, trạng thái thu |
| 2. SQL | Cùng các số trên bảng đơn bán |
| 3. Compute | Hàm compute, field phụ thuộc |
| 4. tc-services | Cột đọc, field gRPC, quy đổi |
| 5. Nộp | Field map, trả lời AM |

```lab
title: Một đơn bán trên DB local
env: Đã xong lab-odoo-farmgate và lab-odoo-data-checks; worktree FarmGate đang chạy
1. Khởi động FarmGate
$ make run
= Odoo của worktree chạy, đăng nhập được
2. Nạp dữ liệu nền
$ make seed-foundation
= Có khách, sản phẩm và cấu hình để tạo đơn
3. Trên form Odoo tạo đơn bán, xác nhận một hoá đơn, ghi một khoản thu một phần rồi chụp form
= Form có tổng tiền, doanh thu thực tế, số dư hiện tại khác 0
4. Mở psql trong container DB
$ make dbshell
= Dấu nhắc psql của DB FarmGate
5. Đọc các cột của đơn vừa tạo theo sales_id (bảng farmdigital_sales_sales)
= Thấy sum_all, revenue, revenue_invoice, revenue_invoice_vnd, debt_amount, status_receipt, to_currency_vnd, company_export
? Số SQL khác form: kiểm field có store=True không và form hiện theo đồng tiền nào.
```

| Lệnh | Ở đâu |
|---|---|
| `make run`, `make seed-foundation`, `make dbshell` | `services/farmgate/Makefile:275`, `services/farmgate/Makefile:431`, `services/farmgate/Makefile:535`; trong thư mục FarmGate của worktree |
| ListOrders thật | Có tc-services trỏ DB FarmGate thì [lab grpcurl](#l-lab-grpcurl); không thì trace code |

### Sản phẩm phải nộp

```check
title: Nộp cho mentor
- [ ] Field map: mỗi con số một dòng, đủ bốn cột và đồng tiền
- [ ] Ảnh form và output SQL cùng đơn, cùng lúc
- [ ] Trả lời AM: chỗ giống, chỗ khác
- [ ] Ticket thật: design doc, PR migration đúng luật FarmGate, test with_user, smoke test, ghi chú rollback, item Done với bằng chứng deploy-watch
```

```reveal
title: Lời giải mẫu (dành cho mentor)
**Field map** (bảng `farmdigital_sales_sales`, model `farmdigital_sales.sales`):

| Con số | Nhãn form | Cột và compute | Phụ thuộc | tc-services đọc thành | gRPC | Đồng tiền |
|---|---|---|---|---|---|---|
| Tổng tiền | Sum total | `sum_all`, `_compute_sum_all` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:89`, `services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:838`) | dòng hàng, chiết khấu | `amount_total` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:109`) | `amount_total` | Đồng tiền đơn (`currency`) |
| Doanh thu dự kiến | revenue | `revenue`, `_compute_revenue` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:113`, `services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:885-893`) | `pre_discount_amount × to_currency_vnd` | `quoted_base` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:112`) | `amount_total_base` khi chưa có hoá đơn done | Đồng tiền gốc pháp nhân |
| Doanh thu thực tế | Actual amount (VND) | `revenue_invoice_vnd`, `_compute_revenue_invoice` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:136`, `services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:899-910`) | `amount_due` hoá đơn `done` × tỷ giá | `invoiced_base` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:111`) | `amount_total_base` khi có hoá đơn done (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:404-411`) | VND; USD cho `farmgatesg` |
| Số quy đổi | (không có) | (không lưu) | | `base × factor` (`services/tc-services/internal/order/ports/grpc/converters.go:204`) | `cal_amount_total` | Đồng tiền báo cáo `reportfx` |
| Số dư hiện tại | Current balance | `debt_amount`, `_compute_debt_amount` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:320`, `services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:669-686`) | `revenue_invoice − payment_amount`; âm khi trả trước | **Không đọc** | **Không có** | Đồng tiền đơn |
| Trạng thái thu tiền | status_receipt | `status_receipt`, `_compute_status_receipt` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:321`, `services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:700-709`) | `debt_amount` với 0, `revenue_invoice` | `status_receipt` → `farmgatePayment` (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:95-107`) | `payment_state` | (không phải tiền) |

**Trả lời AM.** Doanh thu FarmHub (`amount_total_base`) là thực tế khi có hoá đơn xác nhận, dự kiến khi chưa; Singapore là USD dù nhãn ghi VND (`cal_amount_total` mới cộng được). Số còn nợ không qua ListOrders, chỉ trạng thái thu; muốn số dư là một ticket mở rộng hợp đồng, không phải lỗi hiển thị.

| Điểm tinh ý mentor tìm | |
|---|---|
| Hai cột doanh thu | `revenue_invoice` (đồng tiền đơn) khác `revenue_invoice_vnd`; `debt_amount`, `status_receipt` dùng cột đầu |
| Hoá đơn done nets về 0 | Thực tế giữ 0, không về dự kiến (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:404-407`) |
| ID | `farmgate:<id>`; khách nối qua `res_partner.tc_id` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:104`) |
| Đổi công thức compute stored | Cần migration điền lại theo luật FarmGate (`services/farmgate/CLAUDE.md:99-101`) |
```

```reveal
title: Dành cho mentor: rubric
Chấm chỗ ticket thật chạm tới; đề dự phòng chấm field map và trả lời AM. Qua khi không "chưa đạt" ở phần bắt buộc.

| Tiêu chí | Đạt | Tốt | Chưa đạt |
|---|---|---|---|
| Field map (bắt buộc) | Bốn cột cho doanh thu, trạng thái thu, có citation | Đồng tiền mỗi chỗ; `debt_amount` không qua gRPC | Chỉ nhãn form và cột DB |
| Đồng tiền (bắt buộc) | `farmgatesg` chở USD trong cột "VND" | Phân biệt `revenue_invoice`, `revenue_invoice_vnd`; `cal_*` chỉ ListOrders | Cộng hai pháp nhân không quy đổi |
| Chọn số gốc | Khi nào dự kiến, khi nào thực tế | Hoá đơn done nets về 0 | Cho rằng luôn hiện `sum_all` |
| Trả lời AM | Đúng, ngắn, nói rõ chỗ khác | Đề xuất ticket mở rộng hợp đồng | Đổ lỗi không bằng chứng |
| Dữ liệu | DB local, đơn tự tạo | | Dump production |
| Ticket thật | Migration đúng luật, `with_user`, smoke ghi và đọc lại, ba bằng chứng deploy-watch | Đẩy `write_date`; migration chạy hai lần không đổi | `sudo()` trong test quyền; job SUCCESS là hết |
| Rollback | Migration lùi thế nào, dữ liệu đã điền có cần sửa | | "Revert PR" là hết |

Sau khi chấm: khảo sát ngày 90, ghi tiến độ, báo bài sai cho owner.
```

### Mentor kiểm gì

| Lúc nào | Mentor kiểm |
|---|---|
| Khoảng ngày 60 | Ticket Odoo chạm tiền, quyền hoặc migration |
| Sau design doc | Job, Approach, luật migration |
| Trên PR | Test đổi user, migration idempotent, `write_date` |
| Sau phát hành | Ba bằng chứng deploy-watch, item Done |
| Ngày 90 | Chấm rubric và khảo sát |

## Kiểm tra

```quiz
? Đơn chưa có hoá đơn done. amount_total_base lấy cột nào?
- revenue_invoice_vnd, doanh thu form
+ revenue, doanh thu dự kiến
- sum_all, tổng dòng hàng
! Theo `services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:404-411`.

? AM muốn thấy số còn nợ từng đơn. tc-services trả gì?
- debt_amount, đọc thẳng cột
+ Chỉ payment_state từ status_receipt
- outstanding_amount tính từ hoá đơn
! SELECT không có `debt_amount` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:99-121`); `status_receipt` thành `payment_state` (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:95-107`).

? farmgatesg, amount_total_base = 10.000, tỷ giá mặc định. cal_amount_total theo VND?
- 10.000, cột đã ghi VND
+ 260.000.000, gốc là USD
- 0, chỉ quy đổi đơn FarmNet
! `farmgateBaseCurrency` trả USD (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:23-31`); mặc định 26.000 (`services/tc-services/internal/shared/reportfx/reportfx.go:33-37`).

? So debt_amount với revenue_invoice_vnd để tính phần trăm đã thu?
- Không sai, cả hai đều stored
+ Sai: khác đồng tiền
- debt_amount luôn đọc ra 0
! `_compute_debt_amount` dùng `revenue_invoice` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:669-686`); cột kia nhân tỷ giá (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:899-910`).

? Đổi công thức _compute_revenue_invoice. Ngoài code Odoo cần gì?
- Không gì, Odoo tự tính lại hết
- Chỉ tăng version manifest module
+ Migration điền lại, báo bên đọc
! Field stored không tự tính lại đơn cũ (`services/farmgate/CLAUDE.md:99-101`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go` | SELECT đọc đơn FarmGate |
| `services/tc-services/proto/order/v1/order.proto` | Nghĩa `amount_total_base`, `base_currency`, `cal_amount_total` |
| `services/farmgate/CLAUDE.md` | Luật migration FarmGate |
