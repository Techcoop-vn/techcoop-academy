---
id: svc-farmgate
title: "FarmGate: ERP xuất khẩu trên Odoo 16"
level: theory
kind: concept
minutes: 15
roles: [odoo, frontend, data, qa]
prereq: [data-ownership, odoo-records-101]
recommended: [flow-export-money-story]
summary: Ba ERP dùng Odoo theo ba cách; FarmGate là model riêng farmdigital_* quanh một phiếu giao hàng GD, có web app gọi HTTP API hẹp, quyền theo capability kiểm ở server, gọi tc-services và luật migration ngược với FarmNet.
owner_team: farmgate
verified: 2026-11-26
goals:
  - Phân biệt FarmNet, FarmGate, FarmLink theo cách dùng Odoo, và nói vì sao tài liệu sale.order chuẩn không giúp đọc FarmGate
  - Vẽ đồ thị bản ghi quanh một GD (SO, PO, hoá đơn bán, hoá đơn mua, phiếu chi, phiếu thu, giao dịch ngân hàng, hoa hồng) kèm model và key trạng thái chính
  - Lần một thao tác trên web app qua OpenAPI, controller, policy tới ORM, và chỉ ra lớp nào thực sự chặn quyền
  - Nêu luật migration của FarmGate và chỗ nó ngược với FarmNet
sources:
  - arch:services/farmgate.md
  - services/farmgate/CLAUDE.md
  - services/farmgate/salefarmgate/farmdigital_farmgate_api/README.md
  - services/farmgate/frontend/openapi/farmgate-v1.yaml
  - services/farmgate/DESIGN.md
---

## Khởi động

```reveal
title: FarmGate sở hữu gì, ai đọc thẳng database?
Đơn xuất khẩu, database `salefarmgate`; tc-services và warehouse đọc thẳng (`arch:services/farmgate.md:13`).
```

```reveal
title: groups= trên nút có chặn gọi RPC?
Không; FarmGate kiểm quyền ở server từng bước (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:19-31`).
```

## Hiểu

### Thẻ đối chiếu: ba ERP, ba cách dùng Odoo

```layers
title: Cùng Odoo 16, ba cách dựng
FarmNet :: Module chuẩn sale, purchase, stock ~ SO, PO chuẩn | agreement ~ model TechCoop | NetSuite ~ nhận SO, PO
FarmGate :: Model riêng farmdigital_* ~ đơn, kho, tiền tự định nghĩa | crm.lead ~ module chuẩn duy nhất | Web app /v2 ~ cho nghiệp vụ
FarmLink :: Core banking tự viết ~ farmlink_* trên base | mail.thread ~ chatter | Odoo UI ~ người vận hành
```

| Câu hỏi | FarmNet | FarmGate | FarmLink |
|---|---|---|---|
| Đơn bán | `sale.order` | `farmdigital_sales.sales` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:22`) | không có |
| Module chuẩn | sale, purchase, stock (`services/farmnet/src/agreement/__manifest__.py:24-30`) | chỉ crm (`services/farmgate/salefarmgate/farmdigital_crm/__manifest__.py:13-17`) | base, auth_oauth (`services/farmlink/src/farmlink_base/__manifest__.py:17`) |
| Tiền tệ | `res.currency` | `farmdigital_base.currency` riêng (`services/farmgate/salefarmgate/farmdigital_base/models/currency.py:14-24`) | VND |
| Ai chuyển tiền | FarmLink | Tự xử lý (`arch:system-map.md:170-172`) | chính nó |

> [!note] Tài liệu Odoo về `sale.order` hay `stock.move` gần như vô dụng với FarmGate.

### 1. Đồ thị bản ghi quanh một GD

GD là `farmdigital_stock.move` với `move_type = xuat`, GR là `nhap` (`services/farmgate/salefarmgate/farmdigital_stock/models/move.py:975-1003`).

```tree
title: Mọi bản ghi tiền treo vào một GD
GD | draft > booking > stuffing > handover (In transit) > done (Delivered) > closed
  SO | farmdigital_sales.sales; Won tạo SO quote và GD draft
    Cơ hội (OP) | crm.lead; lead > negotiation > toapproval > contract > won
  Hoá đơn bán | farmdigital_sales.invoice; tự tạo khi GD sang handover
    Phiếu thu | farmdigital_sales.receipt; draft (New) > pending > done (Paid)
      Giao dịch báo có | farmdigital_sales.bank_transaction; draft > settle > done (Posted)
  Hàng từ PO | dòng GD cần dòng PO trước handover
    PO | farmdigital_buy.purchase; draft > quote > done > closed
    Hoá đơn mua | farmdigital_buy.bill; draft > done (Confirm)
      Phiếu chi | farmdigital_buy.payment; draft > tocheck > review > toconfirm > done > disbursed > paid
        Giao dịch báo nợ | post xong thì phiếu chi sang paid
  Dòng hoa hồng | chỉ nhận GD xuat đã closed
    Hoa hồng | commission; hệ thống đặt done
  Dư nợ | outstanding, một SQL view
```

| Sự kiện | Tạo gì | Nguồn |
|---|---|---|
| `action_handover` | Hoá đơn bán nếu chưa có | `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py:149-168` |
| Won | SO quote, GD; không tạo PO | `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:6526-6545` |

| Key done trên | Nhãn |
|---|---|
| SO | Sales Order |
| GD | Delivered |
| Phiếu chi | Approved |

> [!trap] SO lưu dathanhtoan, màn hình "Paid": lọc `status_receipt = 'Paid'` ra 0 dòng (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:70-80`).

### 2. Web app, API hẹp và capability

```seq
title: Sửa một sản phẩm từ web app
actors: web=Web app /v2 | api=farmdigital_farmgate_api | pol=policies.py | orm=Odoo ORM | tcs=tc-services
web -> api: PATCH /api/v1/products/{id} @ services/farmgate/frontend/openapi/farmgate-v1.yaml :: Kèm If-Match, X-CSRF-Token, cookie session.
api -> pol: kiểm capability @ services/farmgate/salefarmgate/farmdigital_farmgate_api/README.md :: Feature quyết session được làm gì.
api -> orm: write dưới user đăng nhập :: ACL, record rule vẫn chặn cuối.
orm -> tcs: đẩy thay đổi qua gRPC @ services/farmgate/salefarmgate/farmdigital_product/models/tc_client.py
orm --> api: bản ghi mới
api --> web: JSON và ETag mới
note web, api: Route guard ở web chỉ là lịch sự; API mới quyết
```

| Lớp | Việc | Nguồn |
|---|---|---|
| Luật nghiệp vụ | Trong addon, không ở web | `arch:services/farmgate.md:6-12` |
| Contract | OpenAPI, không mở RPC chung | `services/farmgate/frontend/openapi/farmgate-v1.yaml:1-11` |
| Quyền | Một group `group_<code>` mỗi mã | `services/farmgate/CLAUDE.md:70` |
| Quyền ở server | Mỗi bước phiếu chi một capability | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:24-31` |
| Giao diện | Xanh FarmGate tối đa khoảng mười phần trăm | `services/farmgate/DESIGN.md:141-143` |

### 3. Ra ngoài và thay đổi an toàn

```map
focus: farmgate, farmgate-web, tc-services, dwh, service-bus
caption: FarmGate gọi tc-services bằng gRPC; tc-services và warehouse đọc thẳng salefarmgate.
```

| gRPC tới tc-services | Việc | Nguồn |
|---|---|---|
| Gọi cho | Đối tác, sản phẩm, rủi ro đơn | `services/farmgate/salefarmgate/farmdigital_product/models/tc_client.py:1-12` |
| Cờ pull bật | Lỗi thì chặn, không tự tính | `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2830-2855` |
| Pull tắt | Mô phỏng cục bộ; tới 40.000 USD là xanh | `services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_simulation.py:50-58` |
| Bản đồ kiến trúc | Ghi là known deviation 1 | `arch:system-map.md:167-169` |

> [!rule] FarmGate chỉ tăng version manifest khi thêm migration (`services/farmgate/CLAUDE.md:100`), FarmNet thì mọi thay đổi (`services/farmnet/docs/conventions.md:144`); xem [Migration Odoo đúng luật](#l-lab-odoo-migration).

## Làm

### Lab nhỏ: hợp đồng capability

```lab
title: Kiểm hợp đồng capability của FarmGate
env: Đã clone `tc-api`, có python3; lệnh theo `services/farmgate/salefarmgate/farmdigital_farmgate_api/README.md:95-102`
1. Chạy script so OpenAPI với adapter
$ cd services/farmgate && python3 scripts/check-capability-contract.py
= Hai dòng: capability contract agrees with the adapter (kèm số capability), và payment permission descriptions agree
? Thấy error: OpenAPI lệch features/session/capabilities.py.
2. Tìm enum Capability trong contract
$ grep -n "Capability:" frontend/openapi/farmgate-v1.yaml
= Một dòng trong components.schemas; ngay dưới là danh sách party.read, party.manage...
```

### Bài tập trên đồ thị bản ghi

```reveal
title: 1. GD stuffing sang In transit, thêm bản ghi nào?
Hoá đơn bán draft gắn `delivery_id` nếu chưa có (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py:149-191`).
```

```reveal
title: 2. Script đổi phiếu chi sang paid bằng write()?
Bị từ chối; paid chỉ hệ thống đặt (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2367-2373`).
```

```reveal
title: 3. "Duyệt nhanh phiếu chi dưới 1.000 USD" viết ở đâu?
Trong addon `farmdigital_buy`, capability mới khai cả OpenAPI và adapter (`arch:services/farmgate.md:10-12`).
```

## Kiểm tra

```quiz
? Trạng thái giao hàng đơn xuất khẩu ở bảng nào?
- stock_move của kho chuẩn
- stock_picking của Odoo chuẩn
+ farmdigital_stock_move, xuat
! FarmGate không dùng module kho chuẩn (`services/farmgate/salefarmgate/farmdigital_stock/models/move.py:975-1003`).

? Cơ hội sang Won tạo gì?
+ SO quote và GD draft, không PO
- SO done, PO và GD draft
- SO quote, PO và hoá đơn draft
! Việc mua làm tay (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:6526-6545`).

? Gọi API trực tiếp, lớp nào chặn thật?
- Route guard của web app
- Schema OpenAPI
+ Policy và kiểm quyền trong method
! Route guard chỉ là lịch sự (`services/farmgate/DESIGN.md:299`).

? tc-services không trả lời, cờ pull bật. Kết quả?
- Tính màu bằng mô phỏng cục bộ
+ Báo "Order risk result unavailable", dừng
- Gán đỏ mặc định
! Pull bật thì chỉ lấy từ tc-services (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2830-2855`).
```

## Đọc thêm

- `services/farmgate/CLAUDE.md`: trước PR FarmGate đầu tiên.
- [Atlas bản ghi ERP](#l-ref-erp-record-atlas): bảng tra đầy đủ.
