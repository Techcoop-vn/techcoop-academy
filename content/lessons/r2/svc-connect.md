---
id: svc-connect
title: "TechCoop Connect: app khách hàng và anchor-server"
level: theory
kind: concept
minutes: 12
roles: [mobile, backend, frontend, qa]
prereq: [integration-patterns]
summary: TechCoop Connect là app cho khách hàng của TechCoop. Bài đi qua các mảnh của nó (app Expo, anchor-server với hai process, zalo-admin, hai proxy Zalo), ba mặt API của anchor-server và cách mỗi mặt xác thực, dữ liệu anchor-server giữ và không giữ, đường đi của Zalo, và ràng buộc bản app cũ còn nằm trên máy khách. Lab chạy test của lớp chặn ghi và lớp kiến trúc.
owner_team: connect
verified: 2026-12-14
goals:
  - Vẽ các mảnh của Connect và nói mảnh nào gọi mảnh nào, bằng giao thức gì
  - Với mỗi mặt API của anchor-server, nói ai gọi và request được xác thực bằng gì
  - Phân biệt dữ liệu anchor-server sở hữu với dữ liệu nó chỉ hỏi tc-services
  - Giải thích vì sao một route mới trên /api/v1 bị coi là ghi dữ liệu khách, và chạy test chứng minh điều đó
sources:
  - arch:services/anchor-server.md
  - arch:services/techcoop-connect-app.md
  - services/anchor-server/CLAUDE.md
  - services/anchor-server/docs/ARCHITECTURE.md
  - services/anchor-server/cmd/server/main.go
---

## Khởi động

```reveal
title: Service Bus giao một sự kiện hai lần. Bên nhận làm gì?
Ghi mã tin đã xử lý, bỏ tin lặp; anchor-server dùng `processed_events` (`services/anchor-server/internal/adapters/asb/setup.go:39-47`).
```

## Hiểu

```tour
title: Các mảnh của TechCoop Connect
1. customer > connect-app : Khách mở app @ arch:services/techcoop-connect-app.md:3-8 :: React Native và Expo.
2. connect-app > anchor-server : API công khai bằng JWT @ services/anchor-server/api-specs/anchor-server.yaml
3. zalo-admin > anchor-server : Nhân viên qua admin API @ arch:services/zalo-admin.md:3-11 :: zalo-admin không có dữ liệu.
4. farmhub > anchor-server : Đưa khách mới lên Connect @ services/anchor-server/cmd/server/main.go:269-283 :: Khoá dùng chung, không JWT.
5. anchor-server > tc-services : Hỏi khách, đơn, giải ngân, giấy tờ @ services/anchor-server/internal/adapters/clients/grpc/tcgrpc/client.go:99-104
6. service-bus > anchor-server : Nhận sự kiện @ services/anchor-server/cmd/server/server.go:44-47 :: Bốn subscriber trong process server.
7. anchor-server > vng-proxy : API Zalo cần IP Việt Nam @ services/vng-proxy/main.go:1-3
8. anchor-server > zalo : Nhắn nhóm Zalo của khách @ services/anchor-server/internal/adapters/clients/zalo_client.go:35-40
9. anchor-server > firebase : Push qua FCM @ services/anchor-server/docs/ARCHITECTURE.md:295-299 :: Tắt mặc định cho thông báo giải ngân.
```

| Mảnh | Ở đâu | Ghi chú |
|---|---|---|
| App Connect | `anchor-app-v2/anchor-mobile` | Bản cũ còn chạy |
| `server` | `services/anchor-server/cmd/server` | HTTP, kèm subscriber |
| `event-processor` | `services/anchor-server/cmd/event-processor` | Webhook Zalo, backfill đêm |
| zalo-admin | `services/bizapp_next/apps/zalo-admin` | Đăng nhập Google |
| webhook-proxy | `anchor-app-v2/webhook-proxy` | Không tự kiểm chữ ký |

### 1. Ba mặt API, ba cách xác thực

| Mặt | Đường dẫn | Xác thực |
|---|---|---|
| App | `/api/v1/*` | JWT HS256 sau OTP |
| Admin | `/api/v1/admin/*` | JWT và vai trò `Admin` |
| Nội bộ | `/internal/onboard-customer` | `X-Internal-API-Key` (`services/anchor-server/pkg/middleware/internal_api_key.go:16-34`) |

| Đăng nhập | Code |
|---|---|
| JWT 1440 giờ, không refresh token | `services/anchor-server/cmd/server/main.go:76` |
| Người bị khoá: 401 dù JWT còn hạn | `services/anchor-server/pkg/middleware/jwt_auth.go:141-175` |

> [!rule] `WriteGuard` từ chối mặc định: route `/api/v1` không trong danh sách đọc bị coi là ghi (`services/anchor-server/pkg/middleware/write_guard.go:14-63`).

> [!trap] Nhóm route Echo không thừa hưởng middleware nhóm bên cạnh (`services/anchor-server/cmd/server/main.go:286-291`); review route mới thì kiểm nhóm.

### 2. Dữ liệu: giữ gì, hỏi gì

| anchor-server giữ | Hỏi tc-services |
|---|---|
| `anchor_users` | khách hàng gốc |
| `customer_contact_associations`, `full`/`read_only` | đơn, khoản giải ngân, DPD |
| Redis: OTP, cache đơn 5 phút | giấy tờ khách |

| Luật | Nguồn |
|---|---|
| Không giữ bản danh sách khách riêng | `arch:services/anchor-server.md:12-14` |
| `core` không phụ thuộc ra ngoài | `services/anchor-server/CLAUDE.md:6-10` |
| Tài liệu nói phát sự kiện; code chỉ nhận | `services/anchor-server/cmd/server/server.go:44-47` |

### 3. Zalo và bản app cũ

```seq
title: Zalo hai chiều, mỗi chiều qua một proxy IP Việt Nam
actors: as=anchor-server | vng=vng-proxy | z=Zalo Official Account | wp=webhook-proxy | q=Hàng đợi | ep=event-processor
== Ra ==
as -> vng: chi tiết người dùng, thành viên nhóm @ services/anchor-server/internal/adapters/clients/zalo_client.go:1512
vng -> z: API cần IP Việt Nam
== Vào ==
z -> wp: webhook
wp -> as: POST / @ services/anchor-server/cmd/server/main.go:230
as -> as: kiểm chữ ký, chặn tin cũ hơn 5 phút @ services/anchor-server/internal/adapters/clients/zalo_client.go:743-790
as ->> q: đẩy tin, trả 200 ngay @ services/anchor-server/internal/adapters/http/webhook_handler.go:179-199 :: Đẩy hỏng thì 503 để Zalo gửi lại.
q ->> ep: đọc, xoá sau khi xử lý @ services/anchor-server/internal/container/cloud.go:15-37
```

| Bản app cũ vẫn chạy | Nguồn |
|---|---|
| Thêm, chuyển dần, rồi mới bỏ | `arch:principles.md:32-36` |
| Phiên bản tối thiểu: `APP_MIN_VERSION_IOS` | `services/anchor-server/cmd/server/main.go:61-62` |

## Làm

### Lab: lớp chặn ghi, trạng thái đơn và luật kiến trúc

```lab
title: Chạy test của anchor-server
env: đã clone `tc-api`, có Go 1.25 trở lên; chạy trong `services/anchor-server`, không cần Docker hay secret; cờ `-v` theo `services/anchor-server/Makefile:36-38`, archlint theo `services/anchor-server/Makefile:108-109`
1. Test phân loại route của WriteGuard
$ go test -v -run 'TestWriteGuard_' ./pkg/middleware/
= ok; có TestWriteGuard_EveryProtectedRouteClassified và TestWriteGuard_ReadAllowlistOnlyContainsKnownRoutes
2. Test trạng thái đơn tính từ số tiền
$ go test -v -run TestDeriveSaleOrderStatus ./internal/core/domain/
= ok; các ca quanh ngưỡng 50.000 đồng
3. Kiểm luật kiến trúc lục giác
$ make archlint
= Không có vi phạm; baseline vẫn rỗng
? Lần đầu chạy có thể tải module Go; chờ xong rồi chạy lại.
4. Thêm thử một route đọc không có thật vào danh sách đọc
$ go test -v -run 'TestWriteGuard_' ./pkg/middleware/
= Sau khi tạm thêm một dòng GET "/api/v1/fake" vào readRoutes trong write_guard.go, TestWriteGuard_ReadAllowlistOnlyContainsKnownRoutes đỏ. Hoàn tác rồi chạy lại cho xanh.
```

### Trace trong code

```reveal
title: 1. Vì sao test bước 4 đỏ, và nếu không có test?
Mục đọc phải ứng với route thật; mục thừa làm route ghi sau này bị coi là đọc (`services/anchor-server/pkg/middleware/write_guard_test.go:86-100`).
```

```reveal
title: 2. Khoá dùng chung FarmHub gọi anchor-server là gì?
Sai lệch đã biết, trái nguyên tắc danh tính riêng (`arch:system-map.md:182-184`); đừng chép.
```

```reveal
title: 3. Đổi hình dạng đơn cache trong Redis. Ngoài code, đổi gì?
Số phiên bản trong khoá cache (`v5` hôm nay) (`services/anchor-server/internal/core/services/sale_order_service.go:40-47`).
```

## Kiểm tra

```quiz
? FarmHub tạo nhóm Zalo cho khách mới. Gọi qua đâu?
- Admin API, JWT nhân viên
+ Route nội bộ, X-Internal-API-Key
- Topic Service Bus
! `POST /internal/onboard-customer` (`services/anchor-server/cmd/server/main.go:269-283`).

? anchor-server được giữ gì trong Postgres?
+ Liên kết người dùng app với khách
- Bản sao danh sách khách
- Bản sao đơn bán
! Chỉ dữ liệu riêng của app (`arch:services/anchor-server.md:12-14`).

? GET mới quên khai danh sách đọc. Chuyện gì xảy ra?
- Mở cho mọi người vì GET
+ Bị coi là ghi, read_only bị chặn
- Server không khởi động
! WriteGuard từ chối mặc định (`services/anchor-server/pkg/middleware/write_guard.go:14-25`).

? Đổi tên trường response danh sách đơn. Cách đúng?
- Đổi server và app cùng ngày
+ Thêm trường mới, bỏ cũ sau
- Đổi rồi nâng phiên bản tối thiểu
! Bản app cũ vẫn chạy (`arch:principles.md:32-36`).
```

## Đọc thêm

- `services/anchor-server/docs/ARCHITECTURE.md`: phân lớp, quyền xem đơn, thông báo.
- `services/anchor-server/cmd/server/routes.go`: route và middleware từng nhóm.
