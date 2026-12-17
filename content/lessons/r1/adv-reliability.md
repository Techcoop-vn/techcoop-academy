---
id: adv-reliability
title: Không xử lý lặp, có timeout, biết phục hồi
level: advanced
kind: concept
minutes: 11
roles: [backend, odoo, devops]
prereq: [flow-events]
recommended: [flow-tc-outbox]
summary: Nguyên tắc 29, 32, 33 trên code thật - khoá chống lặp (requestId, envelope id, processed_events), outbox của FarmGate với ngân sách 5 lần thử, timeout không chứng minh ghi thất bại, job định kỳ và cách chúng chạy chồng, cách hoàn tác - và thói quen đọc cờ quyết định cổng (order_approval_display_only, order_risk_pull_enabled) trước khi kết luận là lỗi.
owner_team: farmgate
verified: 2026-12-14
goals:
  - Với một lời gọi ghi dữ liệu, chỉ ra khoá nào làm lần gọi lại an toàn và bên nào kiểm khoá đó
  - Nói được ngân sách thử lại của outbox FarmGate và tc-services, và điều gì xảy ra khi hết ngân sách
  - Giải thích vì sao một timeout không cho phép kết luận "chưa ghi", bằng ví dụ close request FarmHub sang FarmNet
  - Trả lời năm câu của hàng "Hooks, scheduled jobs" trong verification.md cho một job có sẵn
  - Đọc hai cờ cổng duyệt của FarmGate trước khi báo một đơn "không vào duyệt" là lỗi
sources:
  - arch:principles.md
  - arch:verification.md
  - services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py
  - services/farmhub/internal/modules/order/usecase/close_request_usecase.go
  - services/shared/queue/subscriber.go
  - services/farmgate/salefarmgate/farmdigital_crm/models/crm.py
---

## Khởi động

```reveal
title: 1. Service Bus giao một tin bao nhiêu lần?
Ít nhất một lần ([Sự kiện bất đồng bộ](#l-flow-events), `services/farmhub/migrations/000003_processed_events.up.sql:1-6`).
```

```reveal
title: 2. Vì sao ghi outbox cùng transaction, không gửi sau commit?
Sập giữa commit và lúc gửi làm mất sự kiện; cùng transaction thì cùng còn hoặc cùng mất.
```

## Hiểu

### Timeout không chứng minh ghi thất bại

```seq
title: AM gửi yêu cầu đóng đơn, mạng chậm
actors: web=FarmHub web | fh=farmhub | fn=FarmNet
web -> web: sinh requestId một lần @ services/bizapp_next/apps/farmhub-remix/app/features/sale-order-details/components/close-request-action.tsx:62 :: UUID sinh khi mở hộp thoại.
web -> fh: POST close request (requestId) @ services/bizapp_next/apps/farmhub-remix/app/features/sale-order-details/components/close-request-action.tsx:106
fh -> fn: POST /sale_orders/{id}/close_requests @ services/farmhub/internal/modules/farmnet/close_request.go:26-32 :: Timeout mặc định 30 giây.
fn -> fn: tạo request, request_uuid UNIQUE @ services/farmnet/src/farmnet_sale_order/models/sale_order_close_request.py:200
fn --> fh: (trả lời tới muộn hơn timeout)
fh --> web: lỗi :: FarmHub không biết FarmNet đã ghi chưa.
== AM bấm lại ==
web -> fh: POST close request (cùng requestId) @ services/farmhub/internal/modules/order/usecase/close_request_usecase.go:122-125
fh -> fn: POST lần hai, cùng request_uuid @ services/farmnet/src/farmnet_sale_order/controllers/close_request.py:111-113 :: Trả lại bản cũ, không tạo bản thứ hai.
note fh, fn: Hai lần ghi song song: UNIQUE chặn bản thứ hai
```

Nguyên tắc 33: timeout không chứng minh ghi thất bại; thử lại phải chống lặp hoặc đối chiếu (`arch:principles.md:111-114`).

### Ba khái niệm

| Khái niệm | Ví dụ trong code | Nguồn |
|---|---|---|
| Không lặp hiệu ứng (32) | Bên nhận tra `(subscription, envelope_id)` | `services/shared/queue/subscriber.go:276-300` |
| | FarmGate giữ `message_id = event_id` | `services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:273-281` |
| Thử lại có ngân sách (33) | Outbox FarmGate: 5 lần, 60 giây nhân đôi | `services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:154-180` |
| | Relay tc-services: 5 lần rồi `FAILED` | `services/tc-services/internal/outbox/relay.go:16-27` |
| | Kéo chấm màu: timeout 3 giây | `services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:113` |
| Hoàn tác được (29) | Reset dư nợ tay, bỏ cờ là quay lại | `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/sales/outstanding_settlement.py:67-70` |

| Dễ bỏ sót | Hệ quả | Nguồn |
|---|---|---|
| Chống lặp không cùng transaction handler | Sập giữa chừng: handler chạy lại | `services/shared/queue/subscriber.go:281-294` |
| Outbox gộp tin, tăng `sequence` | Mất tin giữa không sai dữ liệu | `services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:78-126` |
| Job hằng ngày đưa lại đơn mở | Phục hồi tin hết ngân sách | `services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:128-131` |

### Job định kỳ và hook dùng chung

Năm câu cho mỗi job, hook mới (`arch:verification.md:105`):

| Câu hỏi | Ví dụ từ code |
|---|---|
| Bao lâu một lần? | Outbox FarmGate mỗi phút (`services/farmgate/salefarmgate/farmdigital_product/data/event_outbox_cron.xml:4-11`); DLQ FarmHub 15 phút (`services/farmhub/cmd/scheduler/registration.go:128-141`) |
| Tốn gì, tăng thế nào? | Tối đa 100 dòng một lượt (`services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:23`) |
| Bên khác có bị đổi? | Hook `write` chạy mọi lần ghi (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/farmgate_event_outbox.py:66-89`) |
| Một item lỗi thì sao? | Savepoint, tin sau vẫn chạy (`services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:262-291`) |
| Chạy chồng thì sao? | Outbox `FOR UPDATE SKIP LOCKED` (`services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:228-238`); DLQ bỏ lượt chồng (`services/farmhub/internal/infra/scheduler/scheduler.go:88-90`) |

### Cờ quyết định cổng: đọc trước khi kết luận

| Cờ | Bật thì | Nguồn |
|---|---|---|
| `farmdigital_crm.order_risk_pull_enabled` | tc-services chấm màu, lỗi thì chặn | `services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:19-23` |
| `farmdigital_crm.order_approval_display_only` | Chỉ hiện màu, thắng cờ trên | `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3246-3259` |
| Cổng bật khi | Cờ một bật, cờ hai tắt | `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3252-3259` |

> [!rule] Hành vi khác đồng nghiệp, CI hay production: đọc `farmdigital_crm.*` và `TC_SERVICES_*` trên đúng database trước khi debug.

## Làm

Mỗi tình huống: nguyên tắc nào, code làm gì, PR cần bằng chứng gì?

| # | Tình huống |
|---|---|
| 1 | FarmHub web sinh `requestId` mới mỗi lần AM bấm "Gửi", thay vì một lần khi mở hộp thoại |
| 2 | Service Bus của FarmGate hỏng 20 phút; một đơn được sửa ba lần trong lúc đó |
| 3 | Handler mới của FarmHub cộng một dòng vào bảng đếm mỗi khi nhận `order.disbursement.updated` |
| 4 | PR thêm hook `write` trên `farmdigital_sales.sales` gọi RPC tc-services đồng bộ, timeout 10 giây |
| 5 | Local: đơn ở đàm phán bấm Next sang luôn Contract, không yêu cầu duyệt; máy đồng nghiệp thì có |

```reveal
title: Đáp án
| # | Nguyên tắc | Theo code | Bằng chứng nên đòi |
|---|---|---|---|
| 1 | 32, 33 | UUID mới, FarmNet không nhận ra (`services/farmhub/internal/modules/order/usecase/close_request_usecase.go:122-128`) | Test gửi hai lần cùng `requestId` |
| 2 | 32, 33 | Gộp một dòng, thử lại tới 5 lần (`services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:113-125`) | Log `farmgate outbox stalled` (`services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:221-226`) |
| 3 | 32 | Sập giữa handler thì cộng lặp (`services/shared/queue/subscriber.go:276-284`) | Upsert theo id sự kiện |
| 4 | 29, 32, 33 | Mỗi lần ghi đơn chờ tới 10 giây | Năm câu hàng Hooks; cân nhắc outbox |
| 5 | Cấu hình | Khả năng cao cờ khác trên DB local | Giá trị hai cờ, ghi vào ticket |
```

## Kiểm tra

```quiz
? Gọi FarmNet tạo close request bị timeout. Kết luận?
- Chưa ghi, gửi lại UUID mới
- Đã ghi chắc, báo thành công
+ Chưa biết; gửi lại cùng requestId
! FarmNet trả bản cũ theo `request_uuid` (`services/farmnet/src/farmnet_sale_order/controllers/close_request.py:111-113`).

? Tin outbox FarmGate lỗi lần thứ năm thì sao?
- Bị xoá, chờ đồng bộ tay
- Cron thử tiếp mỗi phút
+ Dừng ở failed; job ngày đưa lại
! Cron chỉ chọn `attempt_count < 5` (`services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py:228-238`).

? DLQ FarmHub có SkipOverlapping, lượt trước chưa xong?
- Lượt mới xếp hàng
+ Lượt mới bị bỏ qua
- Lượt trước bị huỷ
! `services/farmhub/internal/infra/scheduler/scheduler.go:88-90`.

? Bật cả hai cờ order_risk_pull và display_only. Cổng bật?
- Có, cờ kéo chấm màu bật
- Có, nhưng chỉ gửi Slack
+ Không, display-only tắt cổng
! `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3252-3259`.
```

## Đọc thêm

- [Outbox của tc-services](#l-flow-tc-outbox): outbox Go.
- `arch:principles.md`: nguyên tắc 29–33.
- `services/farmgate/salefarmgate/farmdigital_product/models/event_outbox.py`: outbox Odoo mẫu.
