---
id: svc-tc-services
title: "tc-services (1): cấu trúc và luật review"
level: theory
kind: concept
minutes: 12
roles: [backend, odoo, data, qa, devops]
prereq: [integration-patterns, monorepo-tour]
summary: Các domain trong proto, bốn lớp của một domain và archlint chặn ở CI, bọc lỗi svcerr ở biên gRPC, điều phối xuyên domain nằm ở bên gọi và RPC batch. Làm - trace một RPC từ proto tới SQL.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Kể được bốn lớp của một domain, lớp nào được import gì, và vì sao PR không tự miễn được lỗi archlint
  - Chọn đúng mã lỗi gRPC cho một lỗi trong handler, và biết lỗi Internal trả gì cho client, ghi gì vào log
  - Trace ListOrders từ proto qua handler, service, repository tới câu SQL, và chỉ ra mọi chỗ trả InvalidArgument
sources:
  - services/tc-services/CLAUDE.md
  - services/tc-services/docs/ARCHITECTURE.md
  - services/tc-services/internal/order/ports/grpc/handler.go
  - services/tc-services/cmd/server/main.go
---

## Khởi động

```reveal
title: tc-services có sở hữu đơn hàng không?
Không: đơn thuộc FarmNet (nội địa) và FarmGate (xuyên biên giới), tc-services chỉ giữ view (`arch:system-map.md:66`).
```

```reveal
title: Contract với bên gọi viết ở đâu?
File `.proto` trong `services/tc-services/proto/<domain>/v1/`; code Go sinh ở `pkg/client/`, không sửa tay (`services/tc-services/CLAUDE.md:19-22`).
```

## Hiểu

tc-services là service Go gRPC giữ dữ liệu và luật của từng domain (`services/tc-services/CLAUDE.md:3-4`). Mọi domain dựng cùng bốn lớp:

```layers
title: Bốn lớp của một domain, ví dụ order
ports/grpc :: Handler ~ internal/order/ports/grpc/handler.go | Proto sang domain, chọn mã lỗi ~ chỉ lớp này import pkg/client
application :: Service ~ internal/order/application/service.go | Sở hữu interface OrderRepository ~ không import ports, repository cụ thể
domain :: Model và luật ~ internal/order/domain/source_id.go | Chỉ thư viện chuẩn Go
infrastructure :: Repository ~ internal/order/infrastructure/repository | SQL vào FarmNet, FarmGate
```

| Chỗ | Luật | Code |
|---|---|---|
| `cmd/server/main.go` | Nơi duy nhất lắp repo, service, handler | `services/tc-services/cmd/server/main.go:504-522` |
| Handler | Giữ service, không giữ repository | `services/tc-services/docs/ARCHITECTURE.md:25-27` |

| Nhóm | Package proto (`services/tc-services/cmd/server/main.go:851-899`) |
|---|---|
| Danh mục chủ | `customer.v1`, `product.v1`, `common.v1` |
| Đơn và rủi ro | `order.v1`, `orderrisk.v1`, `approval.v1`, `scoring.v1` |
| Tiền ([tc-services (3)](#l-svc-tc-services-money)) | `disbursement.v1`, `collectioncase.v1` |
| Tài liệu | `document.v1`, `fkyc.v1`, `aigateway.v1` |
| Không phải domain | `ai.v1`, `shared.v1` |

### 1. Lớp và archlint

| `make archlint` (`services/tc-services/docs/ARCHITECTURE.md:66-72`) | Luật |
|---|---|
| T1 | `domain` chỉ import thư viện chuẩn |
| T2 | Chỉ `ports/grpc` import type proto |
| T3 | `application` không phụ thuộc lớp ngoài |
| T4 | Handler không gọi thẳng repository |
| T5 | Import giữa domain theo đồ thị, không vòng |

| Baseline | Code |
|---|---|
| Đồ thị T5: `customer -> common`, `orderrisk -> order`, `orderrisk -> disbursement` | `services/tc-services/cmd/archlint/policy.go:7-13` |
| `archlint.baseline.json`, `archlint.cycles.json` giữ `[]` | `services/tc-services/docs/ARCHITECTURE.md:74-76` |
| Jenkins lấy hai file từ nhánh đích | `tc-api:Jenkinsfile:2763-2773` |

> [!rule] Sửa vi phạm archlint, không xin miễn.

### 2. Lỗi ở biên gRPC

| Lỗi | Handler trả | Client nhận |
|---|---|---|
| Gửi sai | `InvalidArgument` | mã và lý do |
| Không thấy | `NotFound` | mã và lý do |
| Không lường trước | `svcerr.WrapInternal` | "internal server error" |
| `errors.New`, `fmt.Errorf` trần | cấm (`services/tc-services/CLAUDE.md:34-36`) | |

Nguyên nhân chỉ vào log, kèm method, CN bên gọi, trace_id (`services/tc-services/internal/shared/svcerr/internal.go:42-44`, `services/tc-services/internal/shared/interceptor/critical_error.go:51-89`).

### 3. Điều phối ở bên gọi, đọc theo batch

| Luật | Code |
|---|---|
| Ghép domain là việc bên gọi | `services/tc-services/CLAUDE.md:11-13` |
| `ListOrderIDsByCustomerIDs` thay N+1 | `services/tc-services/proto/order/v1/order.proto:918-926` |
| `MaxBatchSize = 100` | `services/tc-services/internal/order/application/service.go:15` |

## Làm

### Trace ListOrders từ proto tới SQL

```seq
title: ListOrders đi qua bốn lớp
actors: c=Bên gọi | h=OrderHandler | s=OrderService | r=Composite repo | pg=Postgres
c -> h: ListOrders(filter, report_currency) @ services/tc-services/proto/order/v1/order.proto:482-492
h -> h: kiểm filter, tiền tệ, phân trang @ services/tc-services/internal/order/ports/grpc/handler.go:136-169
h -> s: ListOrdersByFilter @ services/tc-services/internal/order/application/service.go:105-147
s -> r: ListOrders @ services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go:88-104 :: Chọn nguồn FarmNet, FarmGate theo filter.
r -> pg: SELECT FROM public.sale_order @ services/tc-services/internal/order/infrastructure/repository/order_repository.go:208-216
pg --> r: rows
r --> s: orders, total
s --> h: orders, total
h --> c: orders, meta, report_fx @ services/tc-services/internal/order/ports/grpc/handler.go:190-202
```

```reveal
title: 1. Mọi chỗ trên đường đi trả InvalidArgument?
| Chỗ | Code |
|---|---|
| Thiếu `filter` | `handler.go:136-138` |
| Nguồn đơn lạ | `handler.go:140-143` |
| Tiền tệ không có tỷ giá | `handler.go:145-152` |
| `ErrMissingParameter` | `services/tc-services/internal/order/application/service.go:109-145` |
| `ErrInvalidBatchSize` (quá 100 id) | `services/tc-services/internal/order/ports/grpc/handler.go:171-175` |
```

```reveal
title: 2. Gửi limit = 500. Nhận bao nhiêu dòng?
Tối đa 100; handler kẹp về `application.MaxBatchSize` và ghi số đó vào `meta` (`services/tc-services/internal/order/ports/grpc/handler.go:154-169`).
```

```reveal
title: 3. PR thêm RPC GetCustomerWithOrders. Review thế nào?
Từ chối: ghép domain là việc bên gọi, và `customer -> order` không có trong đồ thị T5.
```

## Kiểm tra

```quiz
? Thêm vi phạm vào archlint.baseline.json trong PR. CI thế nào?
+ Vẫn đỏ, baseline lấy từ nhánh đích
- Xanh, baseline ghi vi phạm đã chấp nhận
- Xanh nếu reviewer approve
! Jenkins đọc baseline nhánh đích (`tc-api:Jenkinsfile:2763-2773`).

? Repository lỗi kết nối DB. Client nhận gì?
- Unavailable kèm lỗi gốc của driver
- Internal kèm "failed to list orders"
+ Internal với "internal server error"
! Nguyên nhân chỉ vào log (`services/tc-services/internal/shared/svcerr/internal.go:42-44`).

? Cần 50 khách kèm số đơn. Cách nào đúng?
- Gọi ListOrderIDsByCustomer 50 lần
+ Gọi ListOrderIDsByCustomerIDs một lần
- Xin RPC ghép khách và đơn sẵn
! Batch tránh N+1 (`services/tc-services/proto/order/v1/order.proto:908-911`).

? orderrisk đã import order. order import orderrisk được không?
- Được, cạnh đã có
- Được, nếu chỉ import interface
+ Không, thành vòng và chưa khai báo
! Đồ thị chỉ có `orderrisk -> order` (`services/tc-services/cmd/archlint/policy.go:7-13`).
```

## Đọc thêm

- `services/tc-services/CLAUDE.md`: bốn luật review, đọc trước PR đầu.
- `services/tc-services/docs/ARCHITECTURE.md`: hợp đồng lớp và mã archlint.
- Lab tiếp: [Gọi tc-services bằng grpcurl](#l-lab-grpcurl).
