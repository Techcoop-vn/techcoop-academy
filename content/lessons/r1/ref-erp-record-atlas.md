---
id: ref-erp-record-atlas
title: "Atlas bản ghi ERP: model, trạng thái, nút, người đọc"
level: theory
kind: reference
minutes: 15
roles: [odoo, data, qa, backend]
prereq: [svc-farmnet, svc-farmlink-bank]
recommended: [svc-farmgate]
summary: Bảng tra một dòng cho mỗi model chính của FarmNet, FarmLink, FarmGate - bảng database, field trạng thái, từng key (Nhãn), nút hoặc method, quyền, sự kiện phát ra, ai đọc - kèm các bẫy hay gặp như stage và stage_id hay key tiếng Việt.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Từ tên một bản ghi người dùng nói, tìm ra model, bảng database và key trạng thái cần lọc
  - Nói được nút nào đổi trạng thái đó, ai được bấm, và sự kiện nào bay ra
  - Liệt kê ai đọc một bảng (tc-services, warehouse, FarmHub) trước khi đổi field hay giá trị trạng thái của nó
sources:
  - services/farmnet/src/agreement/models/agreement.py
  - services/farmnet/src/farmnet_sale_order/constants.py
  - services/farmnet/src/farmnet_event_bus/data/event_topic_data.xml
  - services/farmlink/src/farmlink_disbursement/models/disbursement.py
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - dwh:warehouse-v2/dlt_odoo/sources.py
---

## Hiểu

Tra khi ticket nhắc một bản ghi. Ô trống là chưa xác minh, không phải "không có".

```tree
title: Ba ERP, các model chính
ERP của TechCoop | ba database Odoo 16
  FarmNet | farmnet_service, Odoo chuẩn cộng model TechCoop
    Hợp đồng | agreement, agreement.approver, agreement.appendix
    Đơn | sale.order, purchase.order, sale.order.close.request
    Tiền | sale.disbursement (DR), payment.request (PR)
    Giao hàng | account.move.pair
    Chép từ FarmLink | bank.transaction
  FarmLink | core banking tự viết, model farmlink_*
    Tín dụng | credit.credit, customer.customer
    Thực thi | disbursement.disbursement, payment_request.payment_request
    Ngân hàng | disbursement.bank_transaction, disbursement_transaction
  FarmGate | salefarmgate, model farmdigital_*
    Thương vụ | crm.lead, crm.order_approval_request
    Đơn và kho | sales.sales, buy.purchase, stock.move
    Chứng từ | sales.invoice, buy.bill
    Tiền | buy.payment, sales.receipt, sales.bank_transaction
    Sau đóng | commission, outstanding
```

| Cột | Cách đọc |
|---|---|
| Bảng | Dấu chấm thành gạch dưới: `sale.disbursement` → `sale_disbursement` |
| Trạng thái | `key (Nhãn)` khi nhãn khác key |
| Người đọc | Nơi code đọc bảng hay nghe sự kiện; warehouse theo `dwh:warehouse-v2/dlt_odoo/sources.py` |

### FarmNet

| Model, bảng | Field: key (Nhãn) | Nút, method và quyền | Sự kiện | Người đọc |
|---|---|---|---|---|
| `agreement` | `stage`: new, draft (To Check), to_review, to_approval, exception (Exception Approval), reviewed (Approved), active, terminated, cancelled (`services/farmnet/src/agreement/models/agreement.py:737-753`) | `action_to_check` (`services/farmnet/src/agreement/models/agreement.py:883`), `action_to_review` (`:935`), `action_approve` (`:1477`), `action_refuse` (`:1568`), `action_to_active` (`:1051`); APPROVE cho `agreement.approve` (`services/farmnet/src/agreement/views/agreement_views.xml:100`) | order.agreement.created, order.agreement.updated (`services/farmnet/src/farmnet_event_bus/models/agreement.py:109-114`) | FarmHub (`services/farmhub/internal/modules/order/events/agreement_changed.go:7`); tc-services (`services/tc-services/internal/order/infrastructure/repository/order_repository.go`); warehouse (`dwh:warehouse-v2/dlt_odoo/sources.py:129-161`) |
| `agreement.appendix` | new, draft (To Check), to_review, reviewed (Reviewed), active, terminated, cancelled (`services/farmnet/src/farmnet_appendix/models/appendix.py:19-27`) | | | |
| `sale.order` | chuẩn Odoo, thêm refused (`services/farmnet/src/agreement/models/sale_order.py:202`) | Duyệt từ FarmHub là duyệt agreement (`services/farmnet/src/agreement/controllers/sale_order.py:181`) | order.created, order.changed khi `state` đổi (`services/farmnet/src/farmnet_event_bus/models/sale_order.py:36-42`) | tc-services, warehouse (`dwh:warehouse-v2/dlt_odoo/sources.py:182-190`) |
| `sale.disbursement` (DR) | `state`: uncleared, draft, to_review, to_check, confirmed, approve (Approved), disbursed, paid, refused, cancel (`services/farmnet/src/farmnet_sale_order/constants.py:9-20`) | CONFIRM: `farmnet_sale_order.disbursement_approve` hoặc nhóm fast; APPROVE, REFUSE: `farmnet_sale_order.farmlink_disbursement_approve` (`services/farmnet/src/farmnet_sale_order/views/disbursement_views.xml:126-136`); sau confirmed FarmLink ghi | order.disbursement.updated khi confirmed, order.disbursement.disbursed (`services/farmnet/src/farmnet_event_bus/constants.py:173-181`) | FarmLink; tc-services tính quá hạn (`services/tc-services/internal/disbursement/repository/disbursement_repository.go`); warehouse |
| `payment.request` (PR) | `state`: unactive, draft, to_review, to_check, confirmed, approve (Approved), paid, refused, cancelled (`services/farmnet/src/farmnet_payment_request/models/payment_request.py:562-572`) | | order.payment.request.created/updated, từ confirmed, thanh toán từ 2026-06-01 (`services/farmnet/src/farmnet_event_bus/constants.py:330-333`) | FarmLink; tc-services (`services/tc-services/internal/disbursement/repository/payment_request_repository.go`); warehouse |
| `sale.order.close.request` | pending, approved, refused, cancelled (`services/farmnet/src/farmnet_sale_order/constants.py:136-145`) | FarmHub tạo qua REST (`services/farmnet/src/farmnet_sale_order/constants.py:149-151`); OM quyết | order.close_request.decided (`services/farmnet/src/farmnet_event_bus/data/event_topic_data.xml:28-29`) | FarmHub (`services/farmhub/internal/modules/order/close_decision_subscriber.go:15`) |
| `account.move.pair` | `state`: draft, rework (Adjustment/Replacement), dropship (Waiting Dropship), invoice (Waiting Invoice), invoice_process, posted, exception (`services/farmnet/src/farmnet_fulfillment/models/account_move_pair.py:187-199`) | Từ invoice_process, đẩy SO sang NetSuite (`services/farmnet/src/farmnet_netsuite_integration/models/sale_order.py:345`) | | NetSuite |
| `bank.transaction` | new, settled, posted, canceled (`services/farmnet/src/farmnet_bank_transaction/models/bank_transaction.py:103-111`) | Bản chép, không sửa | nhận bank.transaction.updated | |

### FarmLink

| Model, bảng | Field: key (Nhãn) | Nút, method và quyền | Sự kiện | Người đọc |
|---|---|---|---|---|
| `farmlink_credit.credit` | `stage`: new, returned, pending_approval (Check), first_underwriting, second_underwriting, active, rejected (`services/farmlink/src/farmlink_credit/models/credit.py:66-77`) | Confirm, Approve, Reject, Return, Escalate; không gắn group (`services/farmlink/src/farmlink_credit/views/credit.xml:110-114`) | customer.credit.created, customer.credit.updated, customer.credit.active_changed (`services/farmlink/src/azure_integration/constants.py:123-125`) | FarmNet ghi hạn mức; warehouse (`dwh:warehouse-v2/dlt_odoo/sources.py:215-251`) |
| `farmlink_disbursement.disbursement` | `status`: new, pending (Pending approval), active, overdue, canceled, closed (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:126-140`) | Cron `_cron_approve` new → active (`:575-586`); `_update()` đóng khi dư nợ 0 (`:558-567`); overdue đổi tay | order.disbursement.settled (`services/farmlink/src/azure_integration/constants.py:185`), XML-RPC ghi DR | FarmNet; warehouse |
| `farmlink_disbursement.bank_transaction` | `status`: new, settled, posted, canceled (`services/farmlink/src/farmlink_disbursement/models/bank.py:135-140`) | `action_confirm` → settled; payment cần `base.group_erp_manager` hoặc `farmlink_disbursement.group_payment_settle` (`services/farmlink/src/farmlink_disbursement/models/bank.py:678-688`); `action_post` (`:697`) | bank.transaction.updated (`services/farmlink/src/azure_integration/constants.py:210`) | FarmNet; bank-service qua JSON-RPC (`services/bank-service/internal/adapters/farmlink/ledger.go:48`); warehouse |
| `farmlink_payment_request.payment_request` | new, pending (Pending Approval), active, cancel, close (`services/farmlink/src/farmlink_payment_request/constants.py:3-22`) | Đóng theo dư nợ | order.payment.request.* (`services/farmlink/src/azure_integration/constants.py:149-150`) | FarmNet |

### FarmGate

| Model, bảng | Field: key (Nhãn) | Nút, method và quyền | Sự kiện | Người đọc |
|---|---|---|---|---|
| `crm.lead` (OP) | stage theo `crm.stage.key_name`: lead, negotiation, toapproval, contract, won, cancel (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:76-88`, `:6296`); màu `order_lane`: xanh (Green), vang (Yellow), cam (Orange), do (Red) (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:46-51`) | `action_next_stage` (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:6295`), `action_score_order` (`:2935`), `action_submit_for_approval` (`:3618`) | | tc-services, đầu vào rủi ro (`services/tc-services/internal/orderrisk/infrastructure/repository/farmgate_input_repository.go`); warehouse (`dwh:warehouse-v2/dlt_odoo/sources.py:253-337`) |
| `farmdigital_crm.order_approval_request` | `state`: draft, checking, pending, approved, rejected, blocked, returned (Returned to maker), escalated, superseded (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:163-179`) | Ba người kiểm, chuỗi duyệt theo màu (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3225-3231`) | | tc-services |
| `farmdigital_sales.sales` (SO) | `status`: draft, quote (Quotation), done (Sales Order), cancel; `status_receipt`: chuathanhtoan, thanhtoanmotphan, dathanhtoan (Paid), datcoc (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:70-80`, `:320-331`) | `make_confirm` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:1214`) | farmgate.order.changed, topic farmgate-order-events, khi SO, GD, PO đổi (`services/farmgate/docs/farmgate-sync-events.md:8`) | tc-services chỉ lấy SO done (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:278`); warehouse |
| `farmdigital_stock.move` (GD, GR) | `status`: draft, booking, stuffing, handover (In transit), done (Delivered), closed, cancel; `move_type` nhap là GR, xuat là GD (`services/farmgate/salefarmgate/farmdigital_stock/models/move.py:981-1003`) | `action_booking`, `action_stuffing`, `action_handover`, `action_done`, `action_closed`; đóng cần `farmdigital_access.group_delivery_close` (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py:316-323`) | như SO | warehouse |
| `farmdigital_buy.purchase` (PO) | draft, quote, done (Purchase Order), closed, cancel (`services/farmgate/salefarmgate/farmdigital_buy/models/purchase.py:65-76`) | | như SO | tc-services (`services/tc-services/internal/order/infrastructure/repository/farmgate_purchase_repository.go`); warehouse |
| `farmdigital_sales.invoice` | draft, done (Confirm), cancel (`services/farmgate/salefarmgate/farmdigital_sales/models/invoice.py:57-66`) | Tạo draft khi GD sang handover; `make_confirm` (`services/farmgate/salefarmgate/farmdigital_sales/models/invoice.py:801`) | | tc-services, hoá đơn done cho doanh thu (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:56`); warehouse |
| `farmdigital_buy.bill` | draft, done (Confirm), cancel (`services/farmgate/salefarmgate/farmdigital_buy/models/bill.py:37-47`) | | | tc-services (`services/tc-services/internal/order/infrastructure/repository/farmgate_vendor_bill_repository.go`); warehouse |
| `farmdigital_buy.payment` | draft, tocheck (To check), review (To review), toconfirm (To approve), bod_approve, done (Approved), disbursed, paid, reject (Revise), cancel (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:261-272`) | `action_to_check` cần `payment.submit`, `action_to_review` cần `payment.check`, `action_to_confirm` cần `payment.send_approval`, `action_confirm` cần `payment.approve` hoặc `payment.approve_bod`, `action_reject` cần `payment.reject` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:24-31`); `action_paid` chỉ hệ thống (`:3236-3242`) | | warehouse |
| `farmdigital_sales.receipt` | draft (New), pending, done (Paid), cancel (`services/farmgate/salefarmgate/farmdigital_sales/models/receipt.py:54-57`) | `make_settle` (`services/farmgate/salefarmgate/farmdigital_sales/models/receipt.py:1483`), `make_confirm` (`:1746`) | | warehouse |
| `farmdigital_sales.bank_transaction` | draft (New), settle (Settled), done (Posted), cancel (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/bank_transaction/fields_core.py:159-164`) | `make_settle`, `make_confirm`, cần quyền settle (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/bank_transaction/status_workflow.py:171-177`) | | warehouse |
| `farmdigital_extension_stock_sales.commission` | `state`: draft, done, cancel (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/commission/core.py:46`) | Không ai đặt done tay; chỉ nhận GD xuat closed (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/commission/line.py:24`) | | |
| `farmdigital_extension_stock_sales.outstanding` | SQL view, không có trạng thái (`services/farmgate/salefarmgate/farmdigital_stock_sales_reports/models/financial.py:1437`) | | | warehouse chụp dư nợ |

### Bẫy

| Bẫy | Ví dụ | Hệ quả |
|---|---|---|
| agreement có hai field | `stage` là trạng thái hợp đồng (`services/farmnet/src/agreement/models/agreement.py:737-753`); `stage_id` Many2one (`services/farmnet/src/agreement/models/agreement.py:525-532`) | Số lệch màn hình |
| Key tiếng Việt | chuathanhtoan, dathanhtoan, datcoc; nhap, xuat; xanh, vang, cam, do | Lọc nhãn ra 0 dòng |
| Cùng nhãn "Approved" | reviewed, approve, done, approved | Hỏi model trước |
| Cùng key done | Sales Order, Delivered, Approved | Hỏi model nào trước |
| Key không ai ghi | pending của khoản FarmLink (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:575-586`); escalated (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:172`) | Đếm luôn ra 0 |

> [!rule] Đổi key là đổi contract: tc-services viết SQL bằng key, ví dụ `s.status = 'done'` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:278`).

## Kiểm tra

```quiz
? Đếm hợp đồng FarmNet đang chờ kiểm thế nào?
- stage_id trỏ tới stage To Check
+ stage = 'draft'
- stage = 'To Check'
! Key draft mang nhãn To Check (`services/farmnet/src/agreement/models/agreement.py:740`).

? Đổi done của SO FarmGate thành confirmed. Ai vỡ trước?
- FarmHub, qua REST của FarmGate
- FarmLink, chi tiền theo SO
+ tc-services, SQL lọc status = 'done'
! tc-services chỉ lấy SO done (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:278`).

? Phiếu thu FarmGate "Paid". Lọc gì?
- receipt, status = 'paid'
+ receipt, status = 'done'
- sales, status_receipt = 'done'
! Phiếu thu key done nhãn Paid (`services/farmgate/salefarmgate/farmdigital_sales/models/receipt.py:54-57`).

```

## Đọc thêm

- `services/farmnet/src/farmnet_event_bus/data/event_topic_data.xml`: topic FarmNet phát.
