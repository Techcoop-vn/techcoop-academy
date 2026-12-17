---
id: flow-export-money-story
title: "Tiền xuất khẩu trên FarmGate: chi, thu, đóng, chia"
level: theory
kind: flow
minutes: 13
roles: [all]
prereq: [flow-export-op-story, money-controls-story]
scene: export-money-system
summary: Đi theo phiếu chi 1,05 tỷ của lô tiêu qua năm người trên FarmGate, rồi theo GD tới lúc đóng lô và chia lợi nhuận; thấy cổng kiểm quyền luôn chạy, còn tách quyền chỉ chạy khi bật cờ, và giấy báo "đã trả" là bản ghi do người nhập.
owner_team: farmgate
verified: 2026-11-26
goals:
  - Kể được các trạng thái của phiếu chi, ai bấm từng bước, và hai trạng thái chỉ hệ thống đặt được
  - Đọc giá trị cờ farmdigital_buy.enforce_payment_sod và dự đoán đúng một người có tự duyệt được không
  - Liệt kê giấy tờ GD cần để sang In transit và nói lô nào được bỏ qua tờ khai
  - Nói commission chi hay thu khi pool dương, khi pool âm, và bằng loại chứng từ nào
sources:
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py
  - services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py
  - services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/commission/payout.py
---

## Khởi động

```reveal
title: Phiếu trả nốt 1,05 tỷ ở bài lô tiêu cần thêm bậc nào?
BOD, vì hạn mức bảo lãnh chỉ còn 750 triệu; không bị chặn, chỉ thêm một bậc ([Một thương vụ xuất khẩu](#l-export-deal-story)).
```

```reveal
title: Bằng chứng "đã trả" ở xuất khẩu khác nội địa chỗ nào?
Giấy báo do Treasury nhập, sửa được, nên bằng chứng gốc là file cùng lịch sử sửa ([Ổ khoá tiền](#l-money-controls-story)).
```

## Làm

`payment.py` dài hơn 5.000 dòng: tìm theo tên hàm.

```states
title: Trạng thái phiếu chi (farmdigital_buy.payment)
flow: draft > tocheck > review > toconfirm > done > disbursed > paid
labels: draft=Draft | tocheck=To check | review=To review | toconfirm=To approve | done=Approved | disbursed=Disbursed | paid=Paid
notes: tocheck=BO submit; phiếu trả NCC cần bill đã xác nhận | toconfirm=Người duyệt bấm Approve | done=Treasury cập nhật giao dịch | paid=Chỉ hệ thống đặt, khi giấy báo post phủ đủ
side: toconfirm > bod_approve = vượt hạn mức bảo lãnh | bod_approve > done = BOD duyệt | tocheck > reject = Revise | review > reject = Revise
```

| Bước | Hàm trong code |
|---|---|
| Cổng mọi chuyển trạng thái | `_guard_transition` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2426-2429`) |
| Quyền theo bước | `PAYMENT_TRANSITION_CAPABILITIES` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:24-31`) |
| Tách quyền, cờ | `_check_separation_of_duties` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2394`) |
| Vượt hạn mức sang BOD | `action_confirm` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3589-3684`) |
| Paid chỉ bởi hệ thống | `action_paid` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3305-3315`) |
| Giấy báo chuyển Paid | `_auto_settle` (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/payment/bank_transaction_capacity_fx.py:333-358`) |
| Giấy tờ sang In transit | `action_handover` (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py:77-191`) |
| Đóng lô | `action_closed` (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py:316-339`) |
| Chiều tiền commission | `_payout_serves_pool` (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/commission/payout.py:137-138`) |

```reveal
title: 1. "Người gửi tự duyệt phiếu mình." Kiểm gì trước khi mở bug?
Cờ `farmdigital_buy.enforce_payment_sod` (mặc định tắt) và `base.group_system`, vì admin luôn bỏ qua (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2375-2377`, `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2379-2381`).
```

```reveal
title: 2. Phiếu Disbursed ba ngày, Treasury xin nút Paid?
Không nên có: `_auto_settle` đặt Paid khi giấy báo đã Posted phủ đủ 1,05 tỷ (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/payment/bank_transaction_capacity_fx.py:341-354`).
```

```reveal
title: 3. GD FarmGate Singapore sang In transit không có tờ khai. Lỗi?
Không: bỏ kiểm khi `company_export == "farmgatesg"`; vận đơn, packing list, hoá đơn vẫn bắt buộc (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py:64-67`).
```

```reveal
title: 4. Phần chia −1,14 tỷ, BO tạo Payment "trả âm"?
Báo lỗi: pool âm thu bằng Receipt `post_settlement_commission` (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/commission/payout.py:215-216`) hoặc cấn hoá đơn, bill còn mở.
```

## Kiểm tra

```quiz
? Local mới dựng, người gửi có quyền duyệt bấm Approve?
- Bị chặn, tách quyền luôn chạy
+ Đi qua, tách quyền chỉ chạy khi bật cờ
- Bị chặn, trừ khi dưới hạn mức
! Cờ mặc định không đặt (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2377`).

? Cờ tách quyền đặt '0'. Luật thế nào?
+ Tắt, so với danh sách giá trị bật
- Bật, chuỗi '0' khác rỗng
- Tắt, chỉ với nhóm admin
! `test_sod_stays_off_when_flag_is_zero` (`services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:302-307`).

? Phiếu 1,05 tỷ vượt `available` bảo lãnh, bấm Approve?
- Về Revise để giảm số tiền
- Sang Approved, kèm cảnh báo
+ Sang BOD approving, chờ BOD
! Chỉ `payment.approve_bod` duyệt tiếp (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:42-43`).

? Hoá đơn bán của GD xuất tạo lúc nào?
- Lúc lô thắng ở CRM
- Lúc tiền người mua về
+ Lúc sang In transit, ở nháp
! `action_handover` tạo hoá đơn `status: draft` (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/status_workflow.py:149-191`).
```

## Đọc thêm

- `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py`: hành vi đã khoá, mẫu test mới.
- `services/farmgate/README.md`: mục Commission Payout Accounting, trước ticket commission.
- [Khi handbook và code khác nhau](#l-handbook-vs-code): chính sách hai mũ, code giữ bằng cờ.
