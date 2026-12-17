---
id: prod-farmgate
title: "FarmGate như một sản phẩm: web app v2 và Odoo"
level: theory
kind: concept
minutes: 9
roles: [pm, qa, frontend]
prereq: [flow-export-money-story]
summary: Bản đồ trang của web app v2 và việc gì còn làm trên Odoo, vai công việc mỗi người giữ đúng một, ba bản ghi trung tâm OP, SO và GD, chuỗi duyệt đơn với người kiểm, người duyệt và người phủ quyết, chuỗi phiếu chi theo vai, cờ PostHog cho pilot, những hành vi người dùng cảm thấy lạ và các câu hỏi sản phẩm còn mở.
owner_team: farmgate
verified: 2026-12-14
goals:
  - Nói được một nhân viên FarmGate làm việc gì trên web app v2 và việc gì vẫn phải mở Odoo
  - Với một đơn theo màu rủi ro, kể ra người kiểm, người duyệt và ai có quyền trả đơn về
  - Gắn từng bước của phiếu chi với vai công việc giữ quyền bước đó
  - Viết tiêu chí phát hành cho một trang mới có cờ page-<page>, có điều kiện môi trường, và nói người dùng thấy gì khi cờ tắt
sources:
  - services/farmgate/frontend/src/routes.ts
  - services/farmgate/frontend/src/lib/feature-flags/flags.ts
  - services/farmgate/frontend/README.md
  - services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml
  - services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py
  - arch:services/farmgate.md
---

## Khởi động

Hai câu từ bài [Tiền xuất khẩu trên FarmGate](#l-flow-export-money-story).

```reveal
title: Một người giữ cả quyền gửi, kiểm, duyệt phiếu chi. Tự đi hết chuỗi được?
Được, nếu cờ `farmdigital_buy.enforce_payment_sod` đang tắt, như mặc định (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2377`).
```

```reveal
title: Ẩn nút APPROVE có đủ để một nhóm không duyệt được?
Không: server kiểm lại quyền trước mỗi lần chuyển trạng thái (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:18-31`).
```

## Hiểu

FarmGate là ERP thương mại xuyên biên giới, chủ đơn xuất nhập khẩu (`arch:services/farmgate.md:3-5`).

```map
focus: am, ops, farmgate-web, odoo-ui, farmgate, tc-services
caption: Web app v2 và Odoo chạm cùng một engine Odoo; điểm rủi ro của đơn đến từ tc-services.
```

| Mặt (`arch:services/farmgate.md:6-12`) | Ai dùng |
|---|---|
| Web app v2 `/v2` | AM, vận hành; luật ở Odoo, gọi API theo người dùng (`services/farmgate/salefarmgate/farmdigital_farmgate_api/__manifest__.py:1-7`) |
| Odoo `/web` | Quản trị, màn chưa có trên v2 |

### Bản đồ trang v2

```tree
title: Web app FarmGate v2 (/v2)
FarmGate v2 | mỗi trang một quyền
  Việc của bạn | cờ page-your-work
  Opportunities | cơ hội bán (OP)
  Sales | đơn bán (SO)
  Purchases | đơn mua (PO), cờ page-purchase-orders
  Receipts | phiếu thu
  Deliveries | phiếu giao hàng (GD)
  Payments | phiếu chi: xem, gửi, trả lại; cờ page-payments
  Bills | hoá đơn mua, cờ page-bills
  Bank transactions | giao dịch ngân hàng, cờ page-payments
  Contracts | hợp đồng, ủy quyền ký
  Parties | công ty, liên hệ
  KYP configuration | xếp hạng đối tác
  Products | cờ page-products
  Reference data | dữ liệu tham chiếu
  Admin | người dùng, vai, mẫu hợp đồng
  System | mọi nhân viên mở được
```

| Luật trang | Nguồn |
|---|---|
| Thiếu quyền: trang bị chặn; thiếu cờ: không có trên thanh bên | `services/farmgate/frontend/src/routes.ts:6-14`, `services/farmgate/frontend/src/lib/feature-flags/flags.ts:7-14` |
| Lập phiếu chi, giấy báo, đóng lô vẫn trên `/web` | `services/farmgate/frontend/src/routes.ts:18-73` |
| Dữ liệu gốc trước, rồi luồng giao dịch | `services/farmgate/PRODUCT.md:11-17` |

### Vai công việc

| Vai (`services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml:10-51`) | Làm gì |
|---|---|
| Luật chung (`services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml:3-8`) | Mỗi người một vai; quyền vượt vai cấp riêng |
| BizOps | Liên hệ, đơn, kho, OP; lập và gửi phiếu chi |
| Digital Ops | Đọc tất cả, thêm giấy báo |
| FinOps | Báo cáo, phân bổ, kiểm phiếu chi, tỷ giá |
| Account Manager | Làm OP; duyệt nếu có ghế |
| Executive | Duyệt đơn theo thang, hạn mức bảo lãnh |
| Accountant | Kế toán, gửi duyệt phiếu chi |
| Treasury | Chi tiền, giấy báo ngân hàng |
| Risk & Compliance (`services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml:52-57`) | KYP, hạn mức, nhật ký, ghế Credit Ops |
| IT administrator (`services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml:58-61`) | BizOps, quản lý người dùng, toàn quyền Odoo |
| Staff viewer, IT viewer (`services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml:98-107`) | Chỉ đọc |

### Ba bản ghi trung tâm

| Bản ghi | Là gì |
|---|---|
| OP (opportunity) | AM thương lượng giá, lề, điều khoản |
| SO và PO | Tạo từ OP lúc Won (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:6340-6410`) |
| GD (phiếu giao hàng) | Một lô đi, Draft tới Closed (`services/farmgate/salefarmgate/farmdigital_stock/models/move.py:1000-1008`) |

```states
title: Giai đoạn của OP (services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:76-90)
flow: lead > negotiation > toapproval > contract > won
labels: lead=Lead | negotiation=Negotiation | toapproval=To Approval | contract=Contract | won=Won | cancel=Cancel
notes: negotiation=AM gửi duyệt; hệ thống lấy màu rủi ro. | toapproval=Nằm đây suốt chuyến duyệt; ngày thanh toán dự kiến bị khoá. | contract=Đơn đã được duyệt đủ. | won=Tạo SO và PO.
side: toapproval > negotiation = trả về hoặc từ chối | negotiation > cancel = huỷ
```

### Chuỗi duyệt đơn

| Màu (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3228-3240`) | Người duyệt, sau ba người kiểm Biz Ops, Fin Ops, Credit Ops |
|---|---|
| Xanh, Vàng | Head of Exim |
| Cam | Head of Exim, Head of Global Trade |
| Đỏ | Head of Exim, Head of Global Trade, CEO |

| Vai trong chuỗi (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:373-428`) | Luật |
|---|---|
| Người kiểm và Head of Exim | Làm cùng lúc, cùng là cổng đầu |
| Nấc trên | Mở lần lượt; một người từ chối là đơn bị từ chối |
| Credit Ops phủ quyết | Trả người lập, OP về Negotiation |
| Vượt chuỗi | Chỉ quản trị hệ thống (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:35-42`) |

### Chuỗi phiếu chi theo vai

```states
title: Phiếu chi (services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:119-129)
flow: tocheck > review > toconfirm > done > disbursed > paid
labels: tocheck=To check | review=To review | toconfirm=To approve | done=Approved | bod_approve=BOD approving | disbursed=Disbursed | paid=Paid
notes: tocheck=BizOps gửi. | review=FinOps kiểm. | toconfirm=Accountant gửi duyệt. | done=Người được cấp riêng duyệt. | disbursed=Treasury chi tiền. | paid=Chỉ hệ thống, khi giấy báo khớp.
side: toconfirm > bod_approve = vượt hạn mức | bod_approve > done
```

### Cờ phát hành và pilot

| Cờ, luật | Hành vi |
|---|---|
| `app-v2` (`services/farmgate/frontend/README.md:388-391`) | Tắt, lỗi, quá 3 giây: "FarmGate v2 is under construction", link "Open Odoo" |
| Pilot `app-v2` (`services/farmgate/frontend/README.md:392-395`) | Account Manager, Risk & Compliance, IT administrator |
| `page-<page>` (`services/farmgate/frontend/README.md:358-364`) | Tắt: biến khỏi thanh bên, "Page not available" |
| `fg_env` (`services/farmgate/frontend/README.md:380-383`) | Bắt buộc; chỉ một người bật cờ production |
| Xem như người khác (`services/farmgate/frontend/README.md:436-438`) | Sự kiện kèm `view_as=true`; cờ theo vai đang xem |

### Người dùng cảm thấy gì

| Người dùng thấy | Vì sao |
|---|---|
| Phiếu thành Paid, không ai bấm | "Đã trả" từ giấy báo người nhập (`arch:system-map.md:170-172`) |
| "Order risk result unavailable..." | Bật lấy điểm mà tc-services lỗi (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2837-2860`) |
| Môi trường thử ra màu khác | Tắt lấy điểm thì chấm bằng mô phỏng (`arch:system-map.md:167-169`) |

### Câu hỏi sản phẩm còn mở

| Câu hỏi | Vì sao chưa rõ |
|---|---|
| Khi nào phiếu chi, giấy báo lên v2? | Router chưa có trang |
| Khi nào gỡ `app-v2`? | Khi mở cho mọi người (`services/farmgate/frontend/README.md:391`) |
| Khi nào bật tách quyền? | Phải xử lý người giữ cả chuỗi (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2366-2367`) |
| Đặt cọc, điều khoản trả của người mua? | Đang tắt trong mô phỏng (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_simulation.py:42`) |

## Làm

### Bài 1: đơn đỏ đi qua ai

OP dừa sấy màu đỏ: (1) Credit Ops từ chối, (2) Head of Global Trade từ chối, (3) mọi người đồng ý. Mỗi trường hợp ra sao?

```reveal
title: Xem đáp án
(1) trả người lập, OP về Negotiation; (2) rejected, OP về Negotiation; (3) approved, OP sang Contract.
```

### Bài 2: nhìn v2 bằng mắt từng vai

Mentor cấp môi trường đã chạy seed nền; không dùng dữ liệu production.

```check
title: Đi một vòng với các persona
- [ ] Xem như persona BizOps, ghi mục thanh bên :: Seed có một persona mỗi vai (`services/farmgate/frontend/README.md:229-233`)
- [ ] Lặp với FinOps, Account Manager, Accountant
- [ ] Mở một OP, tìm khu vực duyệt
- [ ] Tìm một việc chỉ làm được trên /web
- [ ] Viết ba tiêu chí cho trang sau cờ page-<page>
```

## Kiểm tra

```quiz
? AM ở production mở /v2, chỉ thấy "under construction". Vì sao?
- Vai Account Manager thiếu quyền đọc
+ Cờ app-v2 tắt, lỗi hoặc quá 3 giây
- Odoo bảo trì nên khoá web app
! Odoo vẫn mở qua "Open Odoo" (`services/farmgate/frontend/README.md:388-391`).

? Đơn vàng sang Contract cần ai đồng ý?
- Chỉ Head of Exim
- Người kiểm, Head of Exim, Head of Global Trade
+ Ba người kiểm và Head of Exim
! Vàng chỉ leo tới Head of Exim (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3235-3240`).

? Credit Ops từ chối đơn chờ duyệt. Đơn đi đâu?
+ Về người lập, OP về Negotiation
- Khoá vĩnh viễn, tạo OP mới
- Leo lên CEO quyết thay
! Phủ quyết (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:394-399`).

? Thử ra xanh; production báo "Order risk result unavailable". Vì sao?
- Production chấm chặt hơn
+ Production lấy điểm tc-services, đang lỗi
- Môi trường thử dùng dữ liệu cũ
! Tắt lấy điểm thì chấm bằng mô phỏng (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2803-2860`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `services/farmgate/frontend/README.md` | Cờ phát hành, pilot |
| `services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml` | Mô tả từng vai |
