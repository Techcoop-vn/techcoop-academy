---
id: svc-farmnet
title: "FarmNet: ERP thương mại nội địa"
level: theory
kind: concept
minutes: 12
roles: [odoo, backend, data, qa]
prereq: [data-ownership, flow-domestic-order-story, odoo-records-101]
summary: Các nhóm module và bản ghi chính của FarmNet cùng trạng thái của chúng, điểm DR được bàn giao cho FarmLink, năm cửa FarmNet nói chuyện với bên ngoài, và cách làm một thay đổi trong worktree có test.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Kể tên bản ghi FarmNet cho hợp đồng khung, phụ lục, SO, PO, DR, đề nghị thanh toán, cặp hoá đơn, giao dịch ngân hàng, yêu cầu đóng SO, và key trạng thái chính của mỗi bản ghi
  - Giải thích vì sao sau confirmed FarmNet không còn tự đổi trạng thái DR, và dư nợ trên DR lấy từ đâu
  - Chỉ đúng cửa tích hợp cho một yêu cầu mới (REST cho FarmHub, sự kiện order.*, RPC với FarmLink, NetSuite, file) và nêu file code của cửa đó
  - Viết đúng thứ tự lệnh worktree, upgrade, test cho một thay đổi module FarmNet
sources:
  - arch:services/farmnet.md
  - services/farmnet/README.md
  - services/farmnet/docs/domain/dr.md
  - services/farmnet/src/farmnet_event_bus/constants.py
  - services/farmnet/docs/conventions.md
---

## Khởi động

```reveal
title: Giải ngân đơn nội địa: bản ghi ở đâu, ai chuyển tiền?
Bản ghi ở FarmNet; FarmLink chuyển, bên dưới là bank-service (`arch:system-map.md:67`).
```

```reveal
title: AM duyệt trên FarmHub thì cái gì được duyệt?
Hợp đồng khung gắn với SO, qua REST; trạng thái SO không đổi (`services/farmnet/src/agreement/controllers/sale_order.py:181`).
```

## Hiểu

```facts
title: FarmNet
Odoo 16 :: thương mại nông sản nội địa
khoảng 30 :: module tự viết, trên Odoo core
```

| Phạm vi | Nguồn |
|---|---|
| Đơn nội địa, database `farmnet_service`; bán, mua, kế toán, ngân quỹ, công nợ | `arch:services/farmnet.md:3-6` |
| Odoo core, PostgreSQL, Gotenberg in PDF | `services/farmnet/README.md:3-4` |

```tree
title: FarmNet theo nhóm module
FarmNet | Odoo 16, database farmnet_service
  Hợp đồng | agreement, farmnet_appendix: hợp đồng khung, phụ lục
  Bán và mua | farmnet_sale_order, farmnet_purchase_order: trên sale, purchase chuẩn
  Tiền | farmnet_sale_order (DR), farmnet_payment_request, farmnet_treasury, farmnet_debt, farmnet_advance
  Ngân hàng | farmnet_bank_transaction, farmnet_bank_service: bản chép từ FarmLink
  Giao hàng | farmnet_fulfillment, farmnet_dropship: cặp hoá đơn, hoá đơn điện tử
  Tích hợp | farmnet_event_bus, grpc, farmlink_res_partner, farmnet_netsuite_integration
  Giấy tờ | attachment_vstorage, farmnet_report_py3o, farmnet_template_sync
  Nền | techcoop_auth_oauth: đăng nhập, REST base, cờ tính năng
```

### 1. Bản ghi và trạng thái

| Bản ghi | Model | Trạng thái |
|---|---|---|
| Hợp đồng khung | `agreement` | `stage`: draft (To Check), reviewed (Approved)… (`services/farmnet/src/agreement/models/agreement.py:737-753`) |
| SO, PO | `sale.order`, `purchase.order` | Chuẩn Odoo, thêm refused (`services/farmnet/src/agreement/models/sale_order.py:202`) |
| DR | `sale.disbursement` | Xem sơ đồ dưới (`services/farmnet/src/farmnet_sale_order/constants.py:9-20`) |
| PR | `payment.request` | unactive, draft… approve (Approved), paid (`services/farmnet/src/farmnet_payment_request/models/payment_request.py:562-572`) |
| Yêu cầu đóng SO | `sale.order.close.request` | pending, approved, refused, cancelled (`services/farmnet/src/farmnet_sale_order/constants.py:136-145`) |

| `type` của DR, không model riêng | Module (`services/farmnet/docs/domain/dr.md:9-19`) |
|---|---|
| debt_transfer, debt_offset, factoring | `farmnet_debt` |
| Khoản ứng, vendor_repay, customer_repay | `farmnet_advance` |

> [!trap] Nhãn "Approved" là reviewed trên hợp đồng khung, approve trên DR, PR: hỏi model nào trước khi lọc.

### 2. Điểm bàn giao DR: confirmed

```states
title: sale.disbursement: FarmNet tới confirmed, FarmLink phần sau
flow: draft > to_review > to_check > confirmed > approve > disbursed > paid
labels: approve=Approved
notes: confirmed=Trao cho FarmLink, phát sự kiện một lần. | approve=FarmLink ghi về. | disbursed=FarmLink ghi về. | paid=FarmLink ghi về.
side: confirmed > refused = FarmLink ghi về
```

| Ai ghi gì trên DR | Cách | Nguồn |
|---|---|---|
| FarmNet tới confirmed | Nút TO CHECK, CONFIRM | `services/farmnet/src/farmnet_sale_order/views/disbursement_views.xml:126-128` |
| FarmNet báo FarmLink | `order.disbursement.updated` | `services/farmnet/src/farmnet_event_bus/constants.py:173-181` |
| FarmLink ghi ngược | XML-RPC: state, `farmlink_outstanding` | `services/farmlink/src/farmnet/models/integration.py:385-470` |
| `order.disbursement.settled` | Mẫu prod false, local true | `services/farmnet/.env.prod.example:125` |

> [!rule] Dư nợ trên DR là `farmlink_outstanding` do FarmLink ghi; sửa dư nợ thì sửa ở FarmLink.

### 3. Năm cửa tích hợp

```map
focus: farmnet, farmhub, farmlink, service-bus, netsuite, tc-services
caption: FarmNet nhận REST từ FarmHub, phát sự kiện, nói RPC với FarmLink, gọi gRPC tc-services, đẩy SO, PO sang NetSuite.
```

| Cửa | Hướng | Nguồn |
|---|---|---|
| REST `/api/v1` | Vào từ FarmHub, bearer token | `services/farmnet/src/techcoop_auth_oauth/controllers/base.py:68-77` |
| Sự kiện `order.*` | Ra, outbox qua cron | `services/farmnet/src/farmnet_event_bus/data/event_topic_data.xml:4-56` |
| RPC với FarmLink | Đọc JSON-RPC, bị ghi XML-RPC | `services/farmnet/src/farmlink_res_partner/models/farmlink_integration.py:97-103` |
| NetSuite | Ra: SO, PO | `services/farmnet/src/farmnet_netsuite_integration/models/sale_order.py:345` |
| File | vStorage; mẫu sửa trong OnlyOffice | `services/farmnet/docs/report-templates.md:3-21` |

Ngoài năm cửa: gRPC tới tc-services cho khách, đơn, giải ngân (`arch:services/farmnet.md:10-12`).

## Làm

### Một thay đổi FarmNet đi qua những lệnh nào

Chỉ đọc: môi trường do mentor cấp ở [lab worktree](#l-lab-farmnet-worktree).

| Bước | Lệnh, trong `services/farmnet` | Nguồn |
|---|---|---|
| Worktree | `make worktree BRANCH=feature/example` | `services/farmnet/Makefile:1276` |
| Chạy stack | `make up` | `services/farmnet/Makefile:495` |
| Trình duyệt | `make wt-proxy`, mở `http://<tên>.localhost` | `services/farmnet/Makefile:1343` |
| Nạp code | `make upgrade MODULE=<module>` | `services/farmnet/Makefile:1332` |
| Test | `make test-fresh MODULE=<module>` | `services/farmnet/Makefile:1014` |
| Lint | `make lint`, `make fmt` | `services/farmnet/Makefile:433` |

```reveal
title: 1. Thêm field, không migration: đổi version manifest?
Có, không thì `UndefinedColumn` (`services/farmnet/docs/conventions.md:144`); FarmGate ngược lại ([FarmGate](#l-svc-farmgate)).
```

```reveal
title: 2. DR đã chi đủ mà FarmNet vẫn To check: tìm ở đâu trước?
FarmLink: xem khoản và lỗi write-back (`services/farmlink/src/farmnet/models/integration.py:385-470`).
```

```reveal
title: 3. Team khác muốn biết khi hợp đồng đổi stage?
Nghe `order.agreement.updated`, không đọc thẳng database (`arch:principles.md:38-40`).
```

## Kiểm tra

```quiz
? DR ghi "Approved". Lọc giá trị nào?
- reviewed
+ approve
- approved
! reviewed thuộc hợp đồng khung (`services/farmnet/src/farmnet_sale_order/constants.py:15`).

? Sau confirmed, ai đẩy DR sang disbursed?
- FarmNet, khi Treasury bấm nút
- tc-services, khi nhận sự kiện
+ FarmLink, ghi ngược sau khi chi
! FarmNet chỉ sở hữu tới confirmed (`services/farmnet/src/farmnet_event_bus/constants.py:173-181`).

? FarmHub gọi approve trên SO. SO đổi thế nào?
+ Không đổi, duyệt hợp đồng khung
- Từ draft sang sale
- Sang approve giống DR
! Controller gọi `agreement_id.action_approve()` (`services/farmnet/src/agreement/controllers/sale_order.py:181`).

? Local áp order.disbursement.settled, mẫu prod thì không. Vì sao?
- Prod không bật Service Bus
+ Cờ apply khác nhau ở hai mẫu
- Chỉ FarmLink local phát
! `FARMNET_DISBURSEMENT_APPLY` local true, prod false (`services/farmnet/.env.example:65`).
```

## Đọc thêm

- `services/farmnet/docs/domain/dr.md`: type, kind, state của DR.
- [Atlas bản ghi ERP](#l-ref-erp-record-atlas): bảng tra đầy đủ.
