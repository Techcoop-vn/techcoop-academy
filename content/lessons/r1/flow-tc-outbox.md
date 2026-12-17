---
id: flow-tc-outbox
title: "Outbox của tc-services: phát sự kiện trong cùng transaction"
level: theory
kind: flow
minutes: 11
roles: [backend, devops, qa, odoo]
prereq: [svc-tc-services, flow-events]
summary: dataservice.outbox_events được chèn bằng InsertTx trong transaction của domain; relay gửi theo thứ tự từng entity với message ID là id của dòng; bảng định tuyến, drift test và kiểm lúc khởi động sinh ra từ sự cố customer.updated bị bỏ im lặng; pruner; và những chỗ phải sửa khi thêm một loại sự kiện.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Đi theo một lần UpdateCustomer từ repository tới topic customer-events và nói mỗi bước nằm ở file nào
  - Giải thích vì sao relay dùng seq và EntityKey, và vì sao message ID là id của dòng outbox
  - Kể lại sự cố customer.updated và ba lớp chặn nó tái diễn
  - Liệt kê những chỗ phải sửa khi thêm một loại sự kiện mới, và làm drift test đỏ rồi xanh trên máy
sources:
  - services/tc-services/internal/outbox/outbox.go
  - services/tc-services/internal/outbox/relay.go
  - services/tc-services/internal/outbox/routing.go
  - services/tc-services/migrations/000023_outbox_events.up.sql
---

## Khởi động

```reveal
title: FarmNet giữ tin ở bảng nào, ai gửi lên Service Bus?
`event.message` pending; callback sau commit hoặc cron gửi ([Sự kiện bất đồng bộ](#l-flow-events)).
```

```reveal
title: Bên nhận dùng gì để không xử lý một tin hai lần?
Envelope `id` (`services/shared/queue/subscriber.go:259-292`); bên phát phải giữ `id` qua mọi lần gửi lại.
```

## Hiểu

### Một lần UpdateCustomer tới customer-events

```seq
title: customer.updated đi qua outbox của tc-services
actors: svc=CustomerService | repo=CustomerRepository | pg=Postgres | relay=Relay | bus=Service Bus
svc -> svc: dựng outbox.Event @ services/tc-services/internal/customer/application/service.go:740-761 :: EntityKey là UUID của khách.
svc -> repo: UpdateCustomer(customer, event) @ services/tc-services/internal/customer/application/service.go:762
repo -> pg: BEGIN; UPDATE farmlink_customer; ghi audit @ services/tc-services/internal/customer/infrastructure/repository/customer_repository.go:1254
repo -> pg: InsertTx: INSERT outbox_events @ services/tc-services/internal/customer/infrastructure/repository/customer_repository.go:1387 :: Dòng mới ở PENDING.
repo -> pg: COMMIT @ services/tc-services/internal/customer/infrastructure/repository/customer_repository.go:1404 :: Cùng lưu, hoặc cùng không.
== Relay, mỗi 10 giây ==
relay -> pg: SELECT PENDING ORDER BY seq FOR UPDATE SKIP LOCKED @ services/tc-services/internal/outbox/relay.go:230-273 :: Tối đa 100 dòng mỗi lượt.
relay ->> bus: PublishWithID(row.id) lên customer-events @ services/tc-services/internal/outbox/relay.go:159-170 :: Message ID giữ nguyên khi gửi lại.
relay -> pg: UPDATE status = SENT @ services/tc-services/internal/outbox/relay.go:275-282
note relay, bus: Lỗi gửi: attempts + 1; lần thứ 5 thì FAILED
```

```states
title: Trạng thái một dòng outbox_events
flow: PENDING > SENT
labels: PENDING=Chờ gửi | SENT=Đã gửi | FAILED=Hỏng hẳn
notes: PENDING=Pruner không bao giờ xoá. | SENT=Pruner xoá sau 30 ngày. | FAILED=Pruner xoá sau 30 ngày.
side: PENDING > FAILED = lỗi lần thứ 5, hoặc không có publisher
```

| Thành phần | Việc | File |
|---|---|---|
| `dataservice.outbox_events` | `id`, `seq`, `entity_key`, `status`, `attempts` | `services/tc-services/migrations/000023_outbox_events.up.sql:38-53` |
| `InsertTx` | Rollback thì dòng mất cùng | `services/tc-services/internal/outbox/outbox.go:80-94` |
| Relay | Gửi theo topic, SENT hoặc tăng attempts | `services/tc-services/internal/outbox/relay.go:103-215` |
| Pruner | Mỗi ngày xoá dòng kết thúc quá 30 ngày | `services/tc-services/internal/outbox/pruner.go:19-26` |
| `ASB_ENABLED` tắt (local) | Dòng nằm PENDING mãi | `services/tc-services/cmd/server/main.go:392-465` |

| Khái niệm | Luật | Nguồn |
|---|---|---|
| Cùng transaction | `Publish()` sau commit thì có thể mất | `services/tc-services/internal/outbox/outbox.go:1-10` |
| `Insert` không transaction | Không có đảm bảo trên | `services/tc-services/internal/outbox/outbox.go:108-124` |
| Đọc theo `seq` | `now()` là giờ bắt đầu transaction | `services/tc-services/migrations/000023_outbox_events.up.sql:27-36` |
| Thứ tự theo entity | Dòng cũ lỗi: dòng trẻ cùng entity chờ | `services/tc-services/internal/outbox/relay.go:183-193` |
| `routeTable` | Danh sách duy nhất, sinh `OutboxEventTypes` | `services/tc-services/internal/outbox/routing.go:26-56` |
| Drift test | Đỏ nếu hằng thiếu publisher | `services/tc-services/internal/outbox/routing_test.go:13-71` |
| `ValidateRouting` | Dừng khởi động nếu publisher nil | `services/tc-services/cmd/server/main.go:438-444` |

### Sự cố thật: customer.updated không đi đâu cả

| Mắt xích | Chuyện gì | Nguồn |
|---|---|---|
| Loại không có publisher | FAILED ngay, một dòng log | `services/tc-services/internal/outbox/relay.go:132-158` |
| Production | Không bên nghe nào nhận, không ai thấy | |
| Nguyên nhân | Hai danh sách tay lệch nhau | `services/tc-services/internal/outbox/routing.go:13-29` |
| Ba lớp chặn | Một danh sách, drift test, kiểm khởi động | |
| Khi điều tra | Đếm FAILED theo `event_type` trước | |

Comment migration nói giữ dòng trẻ khi dòng cũ FAILED; code chỉ giữ khi còn thử được, tin code (`services/tc-services/internal/outbox/relay.go:137-139`).

### Thêm một loại sự kiện mới: sửa những chỗ nào

```check
title: Thêm loại sự kiện outbox cho tc-services
- [ ] Khai `const EventTypeX queue.EventType = "x.y"` trong `internal/<domain>/events` :: `services/tc-services/internal/outbox/routing_test.go:13-15`
- [ ] Thêm vào `routeTable` :: `services/tc-services/internal/outbox/routing.go:30-44`
- [ ] Topic mới: biến config, publisher trong main.go :: `services/tc-services/internal/shared/config/config.go:225-227`
- [ ] Topic mới: Terraform và emulator e2e :: `integration/e2e/farmhub/compose/servicebus-config.json`
- [ ] Chèn bằng `InsertTx`, đặt `EntityKey` :: `services/tc-services/internal/outbox/outbox.go:34-48`
- [ ] Bên nghe đăng ký handler :: `services/shared/queue/subscriber.go:218-233`
- [ ] `make test` xanh :: `services/tc-services/Makefile:41-43`
```

## Làm

### Lab: làm drift test đỏ rồi xanh, và nhìn dòng outbox thật

```lab
title: Drift test và outbox_events trên stack e2e
env: Đã xong [Dựng máy (2/3)](#l-lab-setup-e2e), Docker đang chạy, đứng ở gốc bản clone `tc-api`. Không commit thay đổi nào của lab này
1. Dựng stack; tc-services e2e bật ASB_ENABLED, trỏ vào emulator
$ make e2e-up
= Lệnh thoát không lỗi
2. Vào runner
$ make e2e-shell
= Dấu nhắc bash trong container e2e-runner
3. Chạy test định tuyến outbox (`services/tc-services/Makefile:41-43`)
$ cd /workspace/services/tc-services && go test -v -run 'TestRouter|TestOutboxEventTypes|TestValidateRouting' ./internal/outbox/
= Mọi test PASS
4. Thêm cuối `services/tc-services/internal/customer/events/customer_created.go` dòng `const EventTypeCustomerArchived queue.EventType = "customer.archived"`, chạy lại
$ cd /workspace/services/tc-services && go test -v -run 'TestRouter|TestOutboxEventTypes|TestValidateRouting' ./internal/outbox/
= TestRouter_CoversEveryDeclaredEventType FAIL với thông báo event type "customer.archived" ... has no publisher in NewRouter
? Vẫn xanh: kiểm file không đuôi _test.go.
5. Xoá dòng vừa thêm, chạy lại tới khi xanh
6. Chạy bộ test khách hàng (`integration/customer_suite_test.go:156-180`)
$ cd /workspace/integration && go test -run TestCustomerSuite ./...
= ok cho package integration
7. Xem dòng outbox mới nhất (`integration/e2e/README.md:68-72`)
$ psql -h postgres -U farmhub_owner farmnet_service -c "SELECT event_type, status, attempts FROM dataservice.outbox_events ORDER BY seq DESC LIMIT 5;"
= Có dòng customer.created ở trạng thái SENT, attempts 0
? psql hỏi mật khẩu: lấy FARMNET_DB_PASSWORD trong integration/e2e/farmhub/docker-compose.yml.
8. Thoát runner và tắt stack
$ make e2e-down
= Container dừng
```

```reveal
title: Bước 7: vì sao SENT, attempts 0? Tắt ASB thì sao?
Gửi được lần đầu thì SENT, không tăng attempts (`services/tc-services/internal/outbox/relay.go:275-282`); tắt ASB thì nằm PENDING.
```

### Ba tình huống

```reveal
title: 1. A (khách K, seq 10) lỗi ba lượt; B (K, seq 11), C (L, seq 12) chung lượt?
B chờ vì cùng K, C vẫn đi; A FAILED thì B thôi bị giữ (`services/tc-services/internal/outbox/relay.go:183-193`).
```

```reveal
title: 2. Gửi xong nhưng UPDATE SENT lỗi, lượt sau gửi lại. Áp hai lần?
Không, nếu bên nhận chống trùng: cùng message ID (`services/tc-services/internal/outbox/relay.go:196-209`).
```

```reveal
title: 3. Quên biến topic mới trên preprod. Bản deploy làm gì?
Không khởi động, log fatal ngay lúc deploy (`services/tc-services/cmd/server/main.go:438-444`).
```

## Kiểm tra

```quiz
? InsertTx xong rồi COMMIT lỗi. Kết quả?
- Relay vẫn gửi sự kiện
+ Không thay đổi, không sự kiện
- Dòng outbox ở lại FAILED
! `services/tc-services/internal/outbox/outbox.go:80-94`.

? Vì sao relay đọc theo seq, không theo created_at?
- created_at có thể NULL
- seq có index, created_at không
+ now() là giờ bắt đầu transaction
! `services/tc-services/migrations/000023_outbox_events.up.sql:27-36`.

? event_type không có trong bảng định tuyến. Relay làm gì?
- Thử năm lần rồi FAILED
+ FAILED ngay lượt đầu
- Giữ PENDING chờ publisher
! `services/tc-services/internal/outbox/relay.go:132-158`.

? Local tắt ASB_ENABLED, sửa một khách. Sau một giờ?
- Không có dòng outbox
- Một dòng FAILED
+ Một dòng PENDING, không bị xoá
! `services/tc-services/internal/outbox/outbox.go:133-136`.
```

## Đọc thêm

- `services/tc-services/migrations/000023_outbox_events.up.sql`: vì sao `seq`.
- `services/tc-services/internal/outbox/routing.go`: ba lớp chặn.
