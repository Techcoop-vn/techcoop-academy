---
id: integration-patterns
title: Các service nói chuyện với nhau thế nào
level: theory
kind: concept
minutes: 10
roles: [all]
prereq: [flow-number-story, flow-am-day-story, handbook-vs-code]
summary: Bảng tổng hợp mọi kiểu tích hợp bạn đã gặp ở bảy luồng S2, mỗi kiểu với luồng đã gặp, contract và cách nó hỏng; khi nào gọi API, khi nào phát sự kiện.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Với mỗi kiểu tích hợp, gọi tên một luồng S2 đã dùng nó và một cách nó hỏng
  - Chọn giữa gọi API và phát sự kiện cho một yêu cầu mới, theo nguyên tắc 13
  - Viết tiêu chí chấp nhận cho một ticket có sự kiện, tính cả sự kiện tới trễ và tới hai lần
sources:
  - arch:system-map.md
  - arch:principles.md
  - arch:services/tc-services.md
---

## Khởi động

```reveal
title: FarmHub lấy khách bằng gì, tc-services biết ai gọi thế nào?
gRPC mutual TLS; tên trong client certificate quyết quyền (`arch:services/tc-services.md:14-20`).
```

```reveal
title: FarmNet confirm giải ngân: FarmLink biết bằng gì, báo về bằng gì?
`order.disbursement.updated` qua outbox lên Service Bus; ghi ngược bằng Odoo XML-RPC (`services/farmlink/src/farmnet/models/integration.py:579`).
```

## Hiểu

```tour
title: Tám kiểu tích hợp đã gặp ở S2
1. farmhub-web > farmhub : HTTP/JSON theo OpenAPI @ services/farmhub/api-specs/api-gateway.v2.yaml :: Client sinh từ file OpenAPI; buổi sáng AM.
2. farmhub > tc-services : gRPC có mutual TLS :: Danh tính là tên trong certificate; buổi sáng AM.
3. farmhub > farmnet : REST vào Odoo @ services/farmhub/internal/modules/farmnet/close_request.go:26-58 :: Duyệt hợp đồng, đóng đơn; đơn nội địa.
4. farmnet > service-bus : Sự kiện qua outbox :: Ghi outbox cùng transaction, cron gửi; giải ngân.
5. farmlink > farmnet : Odoo XML-RPC ghi ngược @ services/farmlink/src/farmnet/models/integration.py:579 :: Ghi trạng thái, dư nợ; giải ngân.
6. banks > bank-service : Webhook từ ngân hàng @ services/bank-service/internal/adapters/banks/vpb/notification.go:83-108 :: Kiểm chữ ký trước khi ghi; trả nợ.
7. tc-services > farmgate : Đọc database chéo, chỉ đọc @ services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:18-20 :: Ngoại lệ duy nhất; warehouse đọc chỉ để báo cáo.
8. tc-services > blob : File qua link SAS ngắn hạn @ services/tc-services/internal/document/domain/content.go:1-35 :: Client tải thẳng lên Blob, kiểm sau; KYC.
```

### Bảng tổng hợp

| Kiểu | Contract ở đâu | Hỏng thế nào |
|---|---|---|
| gRPC mutual TLS | `.proto` trong `services/tc-services/proto/` (`services/tc-services/internal/shared/interceptor/critical_error.go:92-110`) | Method ngoài allowlist: `PermissionDenied` (`services/tc-services/internal/shared/interceptor/caller_allowlist.go:151-166`); không tên: không giới hạn (`arch:system-map.md:190-197`) |
| HTTP/JSON OpenAPI | `services/farmhub/api-specs/api-gateway.v2.yaml`, `services/farmgate/frontend/openapi/farmgate-v1.yaml` | Spec lệch code, client gọi sai |
| REST vào Odoo | `services/farmhub/internal/modules/farmnet/`; không có spec | Quá 30 giây (mặc định): thất bại, không tự thử lại; mã yêu cầu cho bấm lại an toàn (`services/farmhub/internal/modules/order/usecase/close_request_usecase.go:122-125`) |
| Odoo XML-RPC | `services/farmlink/src/farmnet/models/client.py:32-33` | Lỗi thì cron thử lại; FarmNet hiện cũ |
| Sự kiện qua outbox | `services/farmnet/src/farmnet_event_bus/models/event_message.py:147-175`, `services/tc-services/internal/outbox/outbox.go:83-96` | Trễ, hai lần, cờ tắt (`services/farmhub/internal/shared/infra/asbdedup/postgres_processed_store.go`) |
| Webhook | `services/bank-service/internal/adapters/banks/` | Giả, gửi lại: kiểm chữ ký (`arch:principles.md:80-81`) |
| Đọc database chéo | Hình bảng; chỉ tc-services, warehouse (`arch:principles.md:38-40`) | Chủ đổi bảng, bên đọc vỡ (`arch:verification.md:87-92`) |
| File qua Blob, SAS | `arch:system-map.md:90-94` | Link tải lên hết hạn 15 phút (`services/tc-services/internal/shared/config/config.go:232`) |
| GraphQL (chưa gặp) | Cerify (`arch:services/cerify.md:29-30`) | |

### Gọi API hay phát sự kiện

> [!rule] Muốn bên kia **làm** việc và đã có API: gọi API; **báo** việc đã xảy ra: phát sự kiện (`arch:principles.md:45-49`).

| Câu hỏi | Gọi API | Phát sự kiện |
|---|---|---|
| Cần kết quả ngay? | Có: duyệt, đóng đơn | Không |
| Bao nhiêu bên phản ứng? | Một, biết trước | Nhiều, bên phát không cần biết |
| Bên kia tắt? | Lỗi hiện ngay | Tin chờ, tới trễ |
| Phải lo gì? | Timeout, thử lại không lặp (`arch:principles.md:111-114`) | Hai lần, sai thứ tự, cờ tắt |
| Tiêu chí Product | Người dùng chờ kết quả | **Sau bao lâu**; tới **hai lần**; lúc **chưa tới** |

> [!trap] Có sự kiện chưa chắc có người áp: prod để `FARMNET_DISBURSEMENT_APPLY=false` (`services/farmnet/.env.prod.example:124`).

## Làm

Gọi tên kiểu, luồng, chỗ kiểm đầu tiên.

```reveal
title: 1. AM bấm "Gửi yêu cầu đóng đơn" hai lần. FarmNet có hai yêu cầu?
Không: mã yêu cầu sinh ở trình duyệt giữ nguyên, FarmHub trả yêu cầu cũ (`services/farmhub/internal/modules/order/usecase/close_request_usecase.go:122-125`).
```

```reveal
title: 2. FarmLink active, FarmNet vẫn "Confirmed" sau mười phút.
XML-RPC ghi ngược chỉ chạy khi có sự kiện kế hoặc cron thử lại (`services/farmlink/src/farmnet/models/integration.py:556-585`).
```

```reveal
title: 3. Client dev gọi được method ghi của tc-services production.
Ba môi trường chung một CA, bên không tên không bị giới hạn (deviation 8); rủi ro trộn môi trường (nguyên tắc 21).
```

```reveal
title: 4. Request giả lên webhook báo khách trả 2 tỷ.
bank-service kiểm chữ ký RSA trước khi ghi, sai thì từ chối (`services/bank-service/internal/adapters/banks/vpb/notification.go:83-108`).
```

## Kiểm tra

```quiz
? FarmHub đổi AM, cần biết ngay ghi được không. Dùng gì?
+ Gọi gRPC, chờ kết quả
- Phát sự kiện, cập nhật sau
- Ghi thẳng bảng khách tc-services
! Ghi thẳng database khác bị cấm (nguyên tắc 11).

? FarmNet báo "giải ngân vừa confirm" cho mọi bên. Dùng gì?
- Gọi REST lần lượt từng bên
+ Sự kiện Service Bus qua outbox
- Để các bên tự đọc bảng
! Outbox cùng transaction, rollback thì không có sự kiện.

? Vì sao bên nhận ghi mã đã xử lý?
- Báo cáo số sự kiện mỗi ngày
- Trả lời bên phát tin đã tới
+ Sự kiện có thể tới hơn một lần
! Không chống trùng thì hai hiệu ứng (nguyên tắc 32).

? "FarmNet confirm thì FarmHub cập nhật phân bổ." Thiếu tiêu chí nào?
- Màu nút Confirm trên FarmNet
+ Sau bao lâu, nhận hai lần thì sao
- Tên topic FarmNet dùng
! Sự kiện tới sau, có thể hai lần.
```

## Đọc thêm

- `arch:system-map.md:74-126`: danh sách chính thức các kiểu, topic.
- `arch:principles.md:28-49`: nhóm Contracts, nguyên tắc 13.
- [Sự kiện bất đồng bộ: outbox, Service Bus, idempotency](#l-flow-events): bản sâu cho producer, consumer.
