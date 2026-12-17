---
id: flow-events
title: "Sự kiện bất đồng bộ: outbox, Service Bus, idempotency"
level: theory
kind: flow
minutes: 10
roles: [backend, odoo, qa, devops]
prereq: [flow-disbursement-story]
summary: Từ khoản giải ngân ở S2 ra quy luật chung phía FarmNet và FarmHub - sự kiện sinh ở precommit, dòng event.message pending, gửi sau commit hoặc bằng cron, topic order-events, bên nhận FarmHub bỏ loại không đăng ký, chống xử lý lặp bằng processed_events, giao lại, DLQ và phát lại.
owner_team: farmnet-farmlink
verified: 2026-12-14
goals:
  - Đặt đúng chỗ precommit, commit, postcommit và cron trong đường đi của một sự kiện FarmNet
  - Kể được bốn kết cục của một tin ở bên nhận FarmHub (xong, bỏ vì trùng, giao lại, dead-letter) và điều kiện của từng kết cục
  - Chạy test giao lại của tc-api trên stack e2e và giải thích vì sao một ca cho hiệu ứng hai lần
  - Viết khung test kiểm payload một sự kiện FarmNet đã phát bằng cách patch event.message.publish
sources:
  - services/farmnet/src/farmnet_event_bus/models/event_message.py
  - services/shared/queue/subscriber.go
  - services/farmhub/migrations/000003_processed_events.up.sql
  - integration/queue_redelivery_test.go
---

## Khởi động

```reveal
title: Vì sao FarmNet chèn event.message thay vì gửi thẳng trong write()?
Gửi thẳng mà rollback thì tin đã đi còn dữ liệu không đổi ([Một khoản giải ngân](#l-flow-disbursement-story)).
```

```reveal
title: Outbox bắt bên nhận chịu gì?
Tin tới hai lần hoặc tới trễ mà không lặp hiệu ứng (`arch:principles.md:108-110`).
```

## Hiểu

### Đường đi trên bản đồ

```tour
title: Một sự kiện giải ngân từ FarmNet tới FarmHub
1. farmnet > db : write() đổi DR, chèn event.message pending @ services/farmnet/src/farmnet_event_bus/models/event_message.py:147-190 :: Một dòng mỗi publisher, cùng giao dịch với DR.
2. farmnet > service-bus : Sau commit, gửi lên topic order-events @ services/farmnet/src/farmnet_event_bus/models/event_message.py:192-265 :: Lỗi gửi thì dòng vẫn pending cho cron.
3. service-bus > farmlink : FarmLink nhận order.disbursement.updated :: Mỗi hệ thống một subscription, nhận đủ mọi tin.
4. service-bus > farmhub : FarmHub nhận trên subscription farmhub-sub @ services/farmhub/internal/api/routes.go:453-460 :: Chỉ đăng ký ba loại.
5. farmhub > db : Ghi envelope id vào processed_events @ services/farmhub/migrations/000003_processed_events.up.sql:10-15 :: Ghi sau khi handler thành công.
```

### Vòng đời một giao dịch Odoo và dòng event.message

| Thời điểm | Trong giao dịch? | FarmNet dùng để |
|---|---|---|
| precommit | Có | Gom nhiều lần ghi ra một sự kiện (`services/farmnet/src/farmnet_event_bus/models/agreement.py:94-108`) |
| commit | Ranh giới | Thay đổi và event.message cùng lưu |
| postcommit | Không | Hybrid gửi; async đánh thức cron |
| cron `[Event Bus] Dispatch Pending Outbound` | Không | Mỗi phút gửi dòng pending (`services/farmnet/src/farmnet_event_bus/data/ir_cron_data.xml:14-22`) |

| Cấu hình | Giá trị | Nguồn |
|---|---|---|
| Publisher `order_events` | `async`, gắn `order.*` | `services/farmnet/src/farmnet_event_bus/data/event_demo_publisher.xml:4-19` |
| Topic | `EVENT_BUS_TOPIC_ORDER_EVENTS` | `services/farmnet/.env.example:72` |

```states
title: Trạng thái một dòng event.message gửi đi
flow: pending > processing > done
labels: pending=Pending | processing=Processing | done=Done | failed=Failed
notes: pending=Khoá dòng bằng FOR UPDATE SKIP LOCKED, không gửi trùng. | failed=Lỗi lần thứ 5 (MAX_RETRY_COUNT); nút Retry gửi lại.
side: processing > pending = lỗi, còn lượt | processing > failed = lỗi lần thứ 5 | failed > processing = gửi lại bằng tay
```

| Nguồn trạng thái | Nguồn `MAX_RETRY_COUNT` |
|---|---|
| `services/farmnet/src/farmnet_event_bus/models/event_message.py:286-326` | `services/farmnet/src/farmnet_event_bus/constants.py:81` |

### Bên nhận: bốn kết cục của một tin

| Tình huống (`services/shared/queue/subscriber.go:199-352`) | Kết cục | Quay lại? |
|---|---|---|
| Envelope hỏng, thiếu `id` | Dead-letter ngay | Không |
| Loại không có handler | Complete, không chạy | Không |
| `id` đã xử lý | Complete, không chạy lại | Không |
| Handler nil hoặc tin cũ | Ghi `id`, complete | Không |
| Handler trả `ErrDeadLetter` | Dead-letter | Không |
| Lỗi khác | Abandon | Có, tới `max_delivery_count` |

```facts
title: Subscription farmhub-sub trên production
10 :: max_delivery_count
1 phút :: khoá tin
7 ngày :: tin sống
```

| Khái niệm | Điều phải nhớ | Nguồn |
|---|---|---|
| At-least-once | Mất ack, hết khoá: tin quay lại | `services/shared/queue/dedup.go:8-16`, `infra:terraform/environments/azure-prod/servicebus.tf:195-205` |
| `farmhub.processed_events` | Khoá `(subscription, envelope_id)` | `services/farmhub/migrations/000003_processed_events.up.sql:1-15` |
| DLQ FarmHub | Phát lại mỗi 15 phút, khi bật cờ | `services/farmhub/cmd/scheduler/registration.go:119-150` |
| DLQ FarmNet | Gom mỗi 30 phút, nút phát lại | `services/farmnet/src/farmnet_event_bus/models/event_dead_letter.py:352-356` |
| Bẫy: mốc chống trùng | Ghi sau handler, khác giao dịch | `services/shared/queue/subscriber.go:346-353` |
| Bẫy: có topic là có tin | Chỉ khi publisher bật gắn topic | `services/farmnet/src/farmnet_event_bus/models/event_message.py:147-153` |
| Bẫy: `order.changed` | `order_events` không gắn | `services/farmnet/src/farmnet_event_bus/data/event_demo_publisher.xml:9-17` |
| Khi nào phát sự kiện | Báo việc đã xảy ra cho nhiều bên | `arch:principles.md:45-49` |

## Làm

### Lab: test giao lại có thật trên Service Bus emulator

`integration/queue_redelivery_test.go:52-65` dừng bên nhận thứ nhất giữa chừng, rồi giao lại cho bên thứ hai.

| Ca | Dừng ở | Mong đợi |
|---|---|---|
| after_effect_before_mark | Sau hiệu ứng, trước mốc | 2 hiệu ứng |
| after_mark_before_ack | Sau mốc, trước ack | 1 hiệu ứng |

```lab
title: Chạy TestQueueDurableRedelivery trong runner e2e
env: Đã xong [Dựng máy (2/3)](#l-lab-setup-e2e), Docker đang chạy, đứng ở gốc bản clone `tc-api`
1. Dựng stack
$ make e2e-up
= Lệnh thoát không lỗi
2. Vào runner
$ make e2e-shell
= Dấu nhắc bash trong container e2e-runner
3. Chạy đúng một test (`integration/e2e/README.md:14-17`)
$ cd /workspace/integration && go test -run TestQueueDurableRedelivery ./...
= ok cho package integration; hai subtest after_effect_before_mark và after_mark_before_ack đều PASS
? Treo rồi timeout: kiểm servicebus-emulator đang Up, chạy lại.
4. Thoát runner và tắt stack
$ make e2e-down
= Container dừng
```

```reveal
title: Vì sao after_effect_before_mark ra hai hiệu ứng?
Dừng trước khi ghi `envelope_id`, nên bên thứ hai chạy handler lần nữa: chống trùng không bao khoảng giữa hiệu ứng và mốc.
```

### Thẻ: test một payload FarmNet đã phát

| Cách | Chứng minh đã gửi? | Nguồn |
|---|---|---|
| Patch `_publish_event`, gọi `_get_event_payload()` | Không | `services/farmnet/REVIEW.md:23-29` |
| Patch `event.message.publish`, chạy precommit | Có | `services/farmnet/src/farmnet_event_bus/tests/test_agreement_approval_event.py:67-114` |

| Bài tập | |
|---|---|
| Viết | Confirm một DR phát đúng một `order.disbursement.updated` có `id` là DR đó |
| Chạy | `make test-fresh MODULE=farmnet_event_bus` (`services/farmnet/Makefile:1040`) |
| Ở đâu | Môi trường mentor cấp ([lab worktree FarmNet](#l-lab-farmnet-worktree)) |

```reveal
title: Khung test gợi ý
| Bước | Viết |
|---|---|
| Patch | `with mock.patch.object(type(self.env["event.message"]), "publish", autospec=True) as publish:` |
| Hành động | Chuyển sang `confirmed`, rồi `self.env.flush_all()` và `self.env.cr.precommit.run()` |
| Kiểm | `call.args[1] == TOPIC_DISBURSEMENT_UPDATED`, đúng một lời gọi, `call.args[2]["id"] == disbursement.id` |
| Ca âm | Ghi field ngoài payload: không lời gọi nào (`services/farmnet/src/farmnet_event_bus/models/disbursement.py:172-245`) |
```

## Kiểm tra

```quiz
? Ghi người duyệt ba lần trong một giao dịch. Mấy order.agreement.updated?
- Ba, mỗi lần ghi một
+ Một, gom ở precommit
- Không, chờ cron
! `services/farmnet/src/farmnet_event_bus/models/agreement.py:94-108`.

? Chèn event.message rồi rollback. Tin thì sao?
+ Không tin nào đi, dòng cũng mất
- Tin đã đi, chỉ dòng mất
- Dòng ở lại failed
! Chỉ gửi sau commit (`services/farmnet/src/farmnet_event_bus/models/event_message.py:222-265`).

? farmhub-sub nhận order.created không đăng ký. Kết cục?
- Abandon, chờ có handler
- Dead-letter vì lạ
+ Complete, không chạy gì
! `services/shared/queue/subscriber.go:218-233`.

? Handler lỗi vì tc-services tạm không trả lời. Tin đi đâu?
- Vào DLQ ngay, chờ job phát lại
+ Abandon, giao lại tối đa 10 lần
- Bị bỏ, vì đã ghi mốc xử lý
! `services/shared/queue/subscriber.go:334-343`.
```

## Đọc thêm

- `services/shared/queue/subscriber.go`, hàm `dispatch`: complete, abandon, dead-letter.
- `services/farmnet/REVIEW.md`: luật review test sự kiện.
