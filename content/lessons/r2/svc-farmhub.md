---
id: svc-farmhub
title: "FarmHub: BFF Go và web app của AM"
level: theory
kind: concept
minutes: 14
roles: [backend, frontend, qa, pm]
prereq: [flow-am-day-story]
summary: Hai nửa của FarmHub (BFF Go services/farmhub và web app farmhub-remix trong bizapp_next), các lớp và luật archlint, contract OpenAPI sinh code ở cả hai đầu, bốn cửa vào (HTTP có Firebase, webhook Slack và Groot, sự kiện Service Bus, job định kỳ), và vì sao FarmHub là sản phẩm của đơn nội địa.
owner_team: farmhub
verified: 2026-12-14
goals:
  - Vẽ được hai nửa của FarmHub, nói mỗi nửa chạy ở đâu và gọi ai
  - Đặt đúng một đoạn code mới vào lớp handler, service hay repository, và nêu luật archlint nó phải theo
  - Nói được file nào là contract giữa web và BFF, lệnh nào sinh code từ nó, và vì sao code sinh không nằm trong git
  - Kể bốn cửa vào của FarmHub và cờ hoặc biến môi trường làm mỗi cửa im lặng
sources:
  - services/farmhub/README.md
  - services/farmhub/docs/ARCHITECTURE.md
  - services/farmhub/internal/api/routes.go
  - services/bizapp_next/apps/farmhub-remix/CLAUDE.md
  - arch:services/farmhub.md
---

## Khởi động

```reveal
title: tc-services biết gì về người ngồi trước màn hình?
Chỉ biết service nào gọi; luật "AM chỉ xem khách mình" nằm ở BFF (`services/farmhub/internal/modules/customer/customer_auth.go:50-79`).
```

## Hiểu

FarmHub là web nội bộ cho AM: khách, đơn bán, thu nợ, kế hoạch. BFF không giữ dữ liệu nghiệp vụ, chỉ giữ đăng nhập và phân quyền (`arch:services/farmhub.md:12-14`).

```map
focus: farmhub-web, farmhub, tc-services, farmnet, service-bus, firebase, groot
caption: BFF gọi tc-services bằng gRPC, FarmNet bằng HTTP, nghe Service Bus, xác minh token với Firebase.
```

```tree
title: Hai nửa của FarmHub trong monorepo tc-api
FarmHub | một sản phẩm, hai thư mục
  services/farmhub | BFF Go, /api/v2
    api-specs/api-gateway.v2.yaml | contract OpenAPI
    cmd/server | API, kiêm consumer Service Bus
    cmd/scheduler | job định kỳ
    internal/api | routes.go, middleware
    internal/modules | customer, order, collection...
    migrations | schema farmhub: role, quyền
  services/bizapp_next | workspace Bun
    apps/farmhub-remix | React Router 7 SSR
    packages/api-client | client sinh từ cùng spec
```

### 1. Các lớp của BFF và archlint

```layers
title: Một module của services/farmhub
Transport :: internal/api ~ routes.go, controller sinh từ spec
Handler :: module/handlers ~ đọc request, map sang openapigen
Service :: service_impl.go ~ điều phối, luật màn hình
Biên :: client gRPC tc-services | repository ~ chỉ schema farmhub
```

| Luật (`services/farmhub/docs/ARCHITECTURE.md:149-166`) | Ví dụ sai |
|---|---|
| R2, R4: `openapigen` chỉ ở `internal/api`, `handlers` | Service trả struct response API |
| R3, R1: không proto trong model | Model nhúng `customerv1.Customer` |
| R5: `customer`, `order` không import nhau | Order gọi thẳng service customer |
| R7: handler không giữ client gRPC | Handler tự dựng request proto |
| Trên máy: `make archlint` (`services/farmhub/Makefile:127-128`) | |

### 2. Contract trước, code sinh sau

| Sinh ra | Lệnh |
|---|---|
| Router Go `openapigen` | `make generate-api` (`services/farmhub/Makefile:104-105`) |
| Client TypeScript | `generate:openapi` (`services/bizapp_next/package.json:14`) |
| Cả hai | `make gen-api TARGET=farmhub` (`Makefile:324-338`) |

| Luật | Nguồn |
|---|---|
| Thư mục sinh bị gitignore | `.gitignore:85`, `services/bizapp_next/.gitignore:68` |
| `make start` từ chối khi client cũ | `Makefile:443-450` |
| Đọc trong `loader`, ghi trong `action` | `services/bizapp_next/apps/farmhub-remix/CLAUDE.md:25-34` |

### 3. Bốn cửa vào

| Cửa | Xác thực | Tắt im lặng khi |
|---|---|---|
| `/api/v2/*` | Firebase ID token (`services/farmhub/internal/api/routes.go:301-306`) | Firebase lỗi ngoài production: 503 |
| `/api/v2/webhooks/*` | Chữ ký Slack, JWT Groot | Thiếu khoá Groot: 503 |
| Service Bus | Chuỗi kết nối ASB | `ASB_ENABLED` mặc định false (`services/farmhub/internal/shared/config/config.go:367`) |
| Job định kỳ | Không có | `SCHEDULER_CRON_JOBS_ENABLED` (`services/farmhub/compose-release.yml:14-23`) |

| Topic `order-events` | Cờ |
|---|---|
| `order.agreement.updated` | `FEATURE_AGREEMENT_SLACK_NOTIFICATION` |
| `order.close_request.decided` | `FEATURE_CLOSE_REQUEST_SLACK_NOTIFICATION` |
| `order.disbursement.updated` | luôn bật |
| Hai cờ trên | mặc định false (`services/farmhub/internal/shared/config/config.go:455-457`) |

```facts
title: Job của scheduler (`services/farmhub/cmd/scheduler/main.go:59-170`)
1 phút :: nhịp tim
0 giờ :: lập hồ sơ thu nợ
15 phút :: phát lại DLQ giải ngân
5 phút :: quét quyết định đóng SO
```

> [!note] `make start TARGET=farmhub` không chạy scheduler (`scripts/dev-start.sh:111-160`).

> [!rule] Không ghi nguồn thì FarmHub chỉ đọc đơn FarmNet; FarmGate phải `?source=farmgate` (`services/farmhub/internal/shared/tcgrpc/domestic_order_client.go:13-34`).

## Làm

```reveal
title: 1. Thêm "hạng khách" vào trang chi tiết. Sửa theo thứ tự nào?
| # | Sửa |
|---|---|
| 1 | Spec, rồi `make gen-api TARGET=farmhub` |
| 2 | Map proto sang model trong service |
| 3 | Map model sang `openapigen` trong handler (`services/farmhub/internal/modules/customer/handlers/handler.go:947-973`) |
| 4 | Component đọc `loaderData.customerInfo` |
```

```reveal
title: 2. archlint đỏ R7 ở order/handlers/x.go. Bạn đã làm gì?
Handler import client gRPC tc-services; chuyển lời gọi vào service module order.
```

```reveal
title: 3. Preprod không nhận tin Slack, log không lỗi. Kiểm gì?
`ASB_ENABLED` (`services/farmhub/internal/api/routes.go:425-428`), rồi `FEATURE_AGREEMENT_SLACK_NOTIFICATION`.
```

```reveal
title: 4. "Trang đơn bán thiếu đơn xuất khẩu". Lỗi không?
Không, FarmHub cố ý chỉ đọc FarmNet; hiện đơn FarmGate là yêu cầu mới, Product quyết.
```

## Kiểm tra

```quiz
? Thêm endpoint mới. Sửa file nào đầu tiên?
- Controller trong openapi/generated
+ api-gateway.v2.yaml, rồi make gen-api
- CustomersApi trong api-client/src
! Thư mục sinh bị ghi đè mỗi lần sinh (`Makefile:324-338`).

? Luật "AM chỉ xem khách mình" nằm đâu?
- role-access.ts của web
- SQL ở repository BFF
+ Service module customer trong BFF
! `canReadCustomer` (`services/farmhub/internal/modules/customer/service_impl.go:720-736`).

? Webhook Slack xác thực bằng gì?
+ SlackSignature, router riêng
- authMW với Firebase ID token
- GrootJWT dùng chung khoá
! Router webhook nằm ngoài authMW (`services/farmhub/internal/api/routes.go:311-323`).

? Không có ASB_ENABLED. Sự kiện ra sao?
- API không khởi động
- Dồn bộ nhớ, xử lý sau
+ Không subscriber nào chạy
! Mặc định false (`services/farmhub/internal/shared/config/config.go:367`).
```

## Đọc thêm

- `services/farmhub/docs/ARCHITECTURE.md`: lớp, ba họ kiểu, bảy luật archlint.
- `services/bizapp_next/apps/farmhub-remix/CLAUDE.md`: luật web, đọc trước PR web.
