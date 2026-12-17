---
id: svc-tc-services-identity
title: "tc-services (2): ai được gọi gì"
level: theory
kind: concept
minutes: 10
roles: [backend, devops, qa]
prereq: [svc-tc-services]
summary: Danh tính bên gọi là CN của chứng chỉ mTLS; allowlist RPC theo CN; whitelist field khi ghi khách theo CN; reflection luôn bật. Tình huống - thêm một bên gọi mới mà quên allowlist.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Nói được tc-services lấy danh tính bên gọi từ đâu, và vì sao không tin field updated_by
  - Đọc một cấu hình CALLER_RPC_ALLOWLIST_JSON và đoán đúng một RPC được qua hay bị PermissionDenied
  - Phân biệt lỗi allowlist RPC với lỗi whitelist ghi khách qua mã lỗi và thông điệp ở client
sources:
  - services/tc-services/internal/shared/interceptor/caller_allowlist.go
  - services/tc-services/internal/customer/domain/write_whitelist.go
  - services/tc-services/.env.example
  - arch:system-map.md
---

## Khởi động

```reveal
title: Interceptor nào chạy, theo thứ tự nào?
Unary: bắt lỗi nghiêm trọng, gắn span, allowlist, ghi log; stream chỉ có allowlist (`services/tc-services/cmd/server/main.go:802-810`).
```

## Hiểu

Bên gọi tc-services là service, nhận bằng chứng chỉ client mTLS; đăng nhập người dùng thì mỗi sản phẩm tự lo (`arch:system-map.md:70`).

```seq
title: UpdateCustomer qua ba lớp kiểm danh tính
actors: c=Bên gọi | tls=mTLS | ic=Interceptor | h=Handler | svc=CustomerService
c -> tls: bắt tay, gửi client cert @ services/tc-services/cmd/server/main.go:816-844 :: Kiểm theo ca.crt, TLS 1.2 trở lên.
tls -> ic: CN của cert lá @ services/tc-services/internal/shared/interceptor/critical_error.go:92-110 :: Không cert thì CN là "unknown".
ic -> ic: allowlist RPC theo CN @ services/tc-services/internal/shared/interceptor/caller_allowlist.go:151-166 :: CN có tên, RPC không được phép: PermissionDenied.
ic -> h: UpdateCustomer
h -> svc: gắn CN làm actor @ services/tc-services/internal/customer/ports/grpc/handler.go:47-53
svc -> svc: whitelist field theo CN @ services/tc-services/internal/customer/application/service.go:680-693 :: Không dựa vào updated_by.
svc --> c: InvalidArgument nếu field không được phép
```

| Lớp | Cấu hình | CN không tên | Bị chặn thấy |
|---|---|---|---|
| mTLS | `GRPC_MTLS_ENABLED` (`services/tc-services/internal/shared/config/config.go:222`) | Local tắt, là `"unknown"` | TLS thất bại |
| Allowlist RPC | `CALLER_RPC_ALLOWLIST_JSON` (`services/tc-services/internal/shared/config/config.go:180-182`) | Không giới hạn | `PermissionDenied` |
| Whitelist ghi | `CUSTOMER_WRITE_WHITELIST_JSON` (`services/tc-services/internal/shared/config/config.go:47-65`) | Không giới hạn, trừ DENY_UNLISTED | `InvalidArgument` nêu field |

| | Từ đâu | Nguồn |
|---|---|---|
| CN | Cert lá đã kiểm chuỗi; quyết quyền | `services/tc-services/internal/shared/interceptor/critical_error.go:92-110` |
| `updated_by` | Bên gọi tự khai; chỉ để audit | `services/tc-services/internal/customer/domain/write_whitelist.go:8-13` |

| Allowlist | Kết quả | Nguồn |
|---|---|---|
| Mẫu `/pkg.Service/Method`, `/*`, `/pkg.*` | Dạng khác: server không khởi động | `services/tc-services/internal/shared/interceptor/caller_allowlist.go:34-37` |
| CN có tên, danh sách rỗng | Chặn hết, kể cả reflection | `services/tc-services/internal/shared/interceptor/caller_allowlist.go:16-20` |
| Cert non-prod | Cùng CA nội bộ với production | `arch:system-map.md:190-197` |
| Reflection | Bật ở mọi môi trường | `services/tc-services/cmd/server/main.go:902` |

> [!trap] CN không có tên trong allowlist thì được gọi mọi thứ.

> [!note] Cấu hình thật nằm ngoài repo; bài này không liệt kê CN nào đang có tên.

## Làm

### Tình huống: thêm một bên gọi mới

Service mới có CN `reportsvc-prod`, chỉ cần `ListOrders`; allowlist production chưa có CN này.

```reveal
title: 1. Gọi ListOrders được không, hỏng ở đâu?
Được, và gọi được mọi RPC; thêm `"reportsvc-prod": ["/order.v1.OrderService/ListOrders"]` (`services/tc-services/internal/shared/interceptor/caller_allowlist.go:151-156`).
```

```reveal
title: 2. Sau đó gọi thêm ListCountries cho health check?
`PermissionDenied`, log Warn kèm CN và method (`services/tc-services/internal/shared/interceptor/caller_allowlist.go:157-165`).
```

```reveal
title: 3. Gửi updated_by giả CN khác có lọt?
Không, whitelist dùng CN từ cert (`services/tc-services/internal/customer/application/service.go:680-693`).
```

## Kiểm tra

```quiz
? tc-services biết ai gọi dựa vào đâu?
- Field updated_by trong request
+ CN của client cert
- API key cấp cho mỗi BFF
! `updated_by` là chữ tự khai (`services/tc-services/internal/shared/interceptor/critical_error.go:92-110`).

? Allowlist chỉ có reportsvc-prod. othersvc-prod gọi UpdateCustomer?
- PermissionDenied, method không có
- PermissionDenied, chỉ CN có tên được gọi
+ Được qua, CN không tên không bị giới hạn
! Allowlist chỉ giới hạn CN có tên (`services/tc-services/internal/shared/interceptor/caller_allowlist.go:151-156`).

? reportsvc-dev ghi với danh sách rỗng [] nghĩa là?
+ Mọi RPC bị PermissionDenied
- Chưa cấu hình, không giới hạn
- Server từ chối khởi động
! Cách production từ chối cert non-prod (`services/tc-services/internal/shared/interceptor/caller_allowlist.go:16-20`).

? InvalidArgument "field phone is not writable". Lớp nào chặn?
- Allowlist RPC ở interceptor
+ Whitelist ghi khách theo CN
- Validation của proto
! Allowlist trả PermissionDenied, whitelist trả InvalidArgument (`services/tc-services/internal/customer/domain/write_whitelist.go:61-67`).
```

## Đọc thêm

- `services/tc-services/internal/shared/interceptor/caller_allowlist.go`: comment đầu file.
- `arch:system-map.md`: Known deviations, điểm 8 và 9.
