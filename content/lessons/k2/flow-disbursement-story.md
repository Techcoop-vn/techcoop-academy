---
id: flow-disbursement-story
title: "Một khoản giải ngân: FarmNet ghi, FarmLink chi, ngân hàng chứng minh"
level: theory
kind: flow
minutes: 14
roles: [all]
prereq: [flow-domestic-order-story]
scene: disbursement-system
summary: Đi theo khoản chi 1 tỷ từ đề nghị giải ngân trên FarmNet, qua outbox và Service Bus tới FarmLink, ghi ngược bằng XML-RPC, tới dòng ngân hàng được post và DR sang Disbursed; kèm hai bẫy là confirm không tách quyền và cờ áp sự kiện tắt trên file mẫu prod.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Kể được các trạng thái DR trên FarmNet và FarmLink tới Disbursed, và hệ thống nào sở hữu từng đoạn
  - Giải thích outbox giải quyết vấn đề gì và vì sao bên nghe phải chịu được sự kiện lặp hoặc tới muộn
  - Phân biệt hai đường trạng thái về FarmNet (sự kiện kết quả và ghi ngược XML-RPC) và cờ nào chọn đường
  - Chỉ ra hai kiểm tra mà server không làm khi confirm DR
sources:
  - services/farmnet/docs/domain/dr.md
  - services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1078
  - services/farmlink/src/farmnet/models/integration.py:385-585
---

## Làm

```facts
title: Ai sở hữu đoạn nào
FarmNet :: draft → confirmed
FarmLink :: approve → disbursed → paid
+ Ngân hàng :: dòng chi được post là bằng chứng
```

| Bước | Kiểu tích hợp | File chính |
|---|---|---|
| To Check, Confirm | trong FarmNet | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1151` |
| Outbox, Service Bus | sự kiện, ít nhất một lần | `services/farmnet/src/farmnet_event_bus/models/event_message.py:146-220` |
| FarmLink nhận | sự kiện | `services/farmlink/src/azure_integration/models/disbursement_event_handler.py:25-48` |
| Ghi ngược | XML-RPC, đồng bộ | `services/farmlink/src/farmnet/models/client.py:67-100` |
| Active, Disbursed | sự kiện kết quả | `services/farmlink/src/azure_integration/models/disbursement.py:26-62` |
| Ngân hàng báo | sự kiện từ bank-service | `services/farmlink/docs/modules/bank.md:5-24` |

Mở file, tự trả lời trước.

```reveal
title: 1. Hai cách vượt Confirm mà server vẫn cho qua?
Một user tự TO CHECK rồi CONFIRM, hoặc gọi RPC trên DR `draft`: hàm không kiểm cả hai (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1078`).
```

```reveal
title: 2. Vì sao ghi event.message trước rồi mới gửi?
Outbox chỉ gửi sau commit, đổi lại bên nghe có thể nhận hai lần (`services/farmnet/src/farmnet_event_bus/models/event_message.py:222-260`).
```

```reveal
title: 3. Chi 1 tỷ thành hai lần 500, mới post lần đầu. DR ở đâu?
Vẫn `approve`: chỉ sang `disbursed` khi `disbursed_diff < 1` (`services/farmlink/src/azure_integration/models/disbursement.py:44-60`).
```

## Kiểm tra

```quiz
? Sau Confirmed, ai quyết DR sang approve, disbursed, paid?
- FarmNet, DR là bản ghi của nó
+ FarmLink, rồi báo về FarmNet
- Treasury, bấm DUYỆT LỆNH
! FarmNet chỉ sở hữu tới `confirmed` (`services/farmnet/src/farmnet_event_bus/constants.py:173-181`).

? Sự kiện kết quả cũ tới sau sự kiện mới. Handler làm gì?
- Áp theo thứ tự tới
+ Bỏ nếu occurred_at cũ hơn
- Trả lỗi để giao lại
! `_is_stale()` so `occurred_at` (`services/farmnet/src/farmnet_event_bus/models/disbursement_event_handler.py:136-156`).

? Gì chứng minh khoản 1 tỷ đã rời tài khoản?
- Treasury bấm LẬP LỆNH
- FarmLink chuyển sang active
+ Giao dịch bank-service được post
! `disbursed` là tổng chi đã post (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:503-528`).

? Prod để FARMNET_DISBURSEMENT_APPLY=false. Hệ quả?
+ FarmNet nhận sự kiện kết quả rồi bỏ
- FarmLink không nhận sự kiện
- FarmNet không phát sự kiện
! Chỉ chặn áp `order.disbursement.settled` (`services/farmnet/src/farmnet_event_bus/models/disbursement_event_handler.py:44-60`).
```

## Đọc thêm

- `services/farmnet/docs/domain/dr.md`: tra nhãn lạ trên DR.
- `services/farmlink/docs/modules/disbursement.md:158-171`: đọc trước khi sửa đường đồng bộ.
- Bài tiếp: [Khách trả nợ, quá hạn và thu hồi](#l-flow-repayment-story).
