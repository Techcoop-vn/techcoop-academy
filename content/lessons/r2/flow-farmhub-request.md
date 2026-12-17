---
id: flow-farmhub-request
title: Một trang FarmHub được tải như thế nào
level: theory
kind: flow
minutes: 11
roles: [backend, frontend, qa]
prereq: [svc-farmhub]
summary: Đi theo trang chi tiết khách từ route React Router qua loader SSR, client sinh từ OpenAPI, middleware và handler của BFF, gRPC sang tc-services, câu SQL trên dataservice.farmlink_customer, rồi ngược về; cách loader stream phần chậm và cách một lỗi gRPC thành 403, 404 hay trang lỗi.
owner_team: farmhub
verified: 2026-12-02
goals:
  - Kể theo thứ tự các chặng của GET /api/v2/customers/{id}/detail từ route tới SQL, mỗi chặng chỉ được file
  - Phân biệt lời gọi loader chạy trên máy chủ web với lời gọi trình duyệt tự gửi, và biết tìm mỗi loại ở đâu
  - Đoán đúng lỗi NotFound, PermissionDenied ở tc-services hay token hết hạn hiện ra trên trang thế nào
  - Tự trace một endpoint khác của FarmHub từ route tới RPC của tc-services
sources:
  - services/bizapp_next/apps/farmhub-remix/app/routes/customer-details.tsx
  - services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts
  - services/bizapp_next/apps/farmhub-remix/app/farmhub-core/api-client-factory.ts
  - services/farmhub/internal/modules/customer/handlers/handler.go
  - services/farmhub/internal/modules/customer/service_impl.go
  - services/tc-services/internal/customer/infrastructure/repository/customer_repository.go
---

## Khởi động

```reveal
title: File nào là contract web và BFF, sinh ra gì?
`services/farmhub/api-specs/api-gateway.v2.yaml`, sinh router Go và client `@bizapp/api-client` bằng `make gen-api TARGET=farmhub`.
```

```reveal
title: Lớp nào trong BFF được giữ client gRPC của tc-services?
Service (và usecase); handler thì không (`services/farmhub/docs/ARCHITECTURE.md:149-166`).
```

## Hiểu

Trang mẫu là chi tiết khách `/customers/:slug`, vì nó đọc bằng `loader`.

```seq
title: AM mở /customers/<uuid>: từ route tới SQL rồi quay về
actors: br=Trình duyệt | web=Web server SSR | bff=farmhub BFF | tcs=tc-services | pg=Postgres
== Web server ==
br -> web: GET /customers/<uuid> kèm cookie @ services/bizapp_next/apps/farmhub-remix/app/routes.ts:33
web -> web: withApiClient kiểm cookie @ services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts:23-46 :: Không có firebase_token thì redirect /login.
web -> web: dựng client, gắn header @ services/bizapp_next/apps/farmhub-remix/app/farmhub-core/api-client-factory.ts:214-285 :: Bearer, header xem như hoặc đăng nhập như, X-Correlation-ID.
web -> bff: GET /api/v2/customers/{id}/detail @ services/farmhub/api-specs/api-gateway.v2.yaml:2584-2588
== BFF ==
bff -> bff: middleware chung, rồi authMW @ services/farmhub/internal/api/routes.go:306
bff -> bff: handler GetCustomerDetailByUUID @ services/farmhub/internal/modules/customer/handlers/handler.go:947-973 :: Handler chỉ gọi service, map kết quả, dịch lỗi.
bff -> tcs: CustomerService/GetCustomer @ services/farmhub/internal/modules/customer/service_impl.go:701-718 :: mTLS khi đặt GRPC_CERT_DIR.
== tc-services ==
tcs -> tcs: handler, rồi service @ services/tc-services/internal/customer/ports/grpc/handler.go:71-87 :: customer_id rỗng thì InvalidArgument.
tcs -> pg: SELECT ... FROM farmlink_customer @ services/tc-services/internal/customer/infrastructure/repository/customer_repository.go:182-227
pg --> tcs: một dòng, hoặc không dòng nào
tcs --> bff: Customer, hoặc NotFound @ services/tc-services/internal/customer/ports/grpc/handler.go:32-37
== Về lại ==
bff -> bff: canReadCustomer, map model @ services/farmhub/internal/modules/customer/service_impl.go:720-736 :: Lọc theo người dùng ở đây, sau khi tc-services trả cả hồ sơ.
bff --> web: 200, 403 hoặc 404 @ services/farmhub/internal/modules/customer/handlers/handler.go:59-71
web -> bff: 4 lời gọi chờ, 4 lời gọi stream @ services/bizapp_next/apps/farmhub-remix/app/routes/customer-details.tsx:137-246 :: Lỗi từng lời gọi bị bắt riêng.
web --> br: HTML, phần stream tới sau @ services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts:63-71 :: Component bọc phần stream trong Suspense.
```

### Một lỗi đi lên thành gì

| Chuyện | BFF | Trang |
|---|---|---|
| Không cookie | không được gọi | Redirect `/login` |
| Token hỏng | 401 (`services/farmhub/internal/modules/auth/middleware.go:258-272`) | Làm mới token ở trình duyệt (`services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts:74-90`) |
| Không có khách | 404 | Trang lỗi |
| Khách AM khác | 403 | Trang Forbidden (`services/bizapp_next/apps/farmhub-remix/app/routes/customer-details.tsx:254-270`) |
| tc-services sập | 500 | Trang lỗi |

> [!trap] Lời gọi của loader không hiện trong tab Network; tìm trong log server web (`services/bizapp_next/apps/farmhub-remix/app/farmhub-core/server-log.ts:41-58`).

| Trang | Gọi từ | Trong Network |
|---|---|---|
| Chi tiết khách | loader, máy chủ web | không |
| Danh sách khách | trình duyệt (`services/bizapp_next/apps/farmhub-remix/app/features/customers/components/customers-list.tsx:69-70`) | có |

## Làm

### Tự trace trang chi tiết đơn bán

AM mở `/sale-order/<id>`. Dùng `grep` trong `tc-api`, ghi số dòng cho từng ô.

| Tìm | Gợi ý |
|---|---|
| (a) file route | `services/bizapp_next/apps/farmhub-remix/app/routes.ts` |
| (b) loader hay trình duyệt | đọc file route |
| (c) đường dẫn, `operationId` | tìm theo tên hàm client |
| (d) hàm handler | `operationId` viết hoa chữ đầu |
| (e) chỗ kiểm quyền đọc | hàm handler gọi |
| (f) RPC tc-services | service của module order |

```reveal
title: Đáp án
| | Đáp án | Code |
|---|---|---|
| a | `routes/sale-order-details.tsx` | `services/bizapp_next/apps/farmhub-remix/app/routes.ts:40` |
| b | Trình duyệt, `useCallback` | `services/bizapp_next/apps/farmhub-remix/app/routes/sale-order-details.tsx:215-225` |
| c | `GET /sale-orders/{id}`, `getOrderById` | `services/farmhub/api-specs/api-gateway.v2.yaml:2003-2005` |
| d | `(*Handler).GetOrderById` | `services/farmhub/internal/modules/order/handlers/handler.go:147-166` |
| e | `authorizeOrderRead`, ở BFF | `services/farmhub/internal/modules/order/usecase/query_builder.go:214-226` |
| f | `order.v1.OrderService/ListOrders` | `services/farmhub/internal/modules/order/service_impl.go:127-171` |
```

## Kiểm tra

```quiz
? Loader gọi BFF. Request xuất phát từ đâu?
- Trình duyệt, token trong localStorage
+ Máy chủ web, token từ cookie
- BFF tự gọi lại
! `createServerApiClient` đọc cookie `firebase_token` (`services/bizapp_next/apps/farmhub-remix/app/farmhub-core/api-client-factory.ts:214-285`).

? tc-services trả NotFound. AM thấy gì?
- Trang Forbidden
- Trang trống có tên khách
+ Trang lỗi, loader chỉ bắt 403
! NotFound thành 404 (`services/farmhub/internal/modules/customer/handlers/handler.go:59-71`).

? Thêm lời gọi chậm mà không giữ cả trang?
+ Trả Promise chưa chờ, bọc Suspense
- Chuyển sang useEffect trong component
- Thêm vào Promise.all của loader
! `withApiClient` trả nguyên Promise để stream (`services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts:63-71`).

? Đổi spec mà quên sinh code. Chạy local ra sao?
- BFF đọc spec lúc chạy, vẫn khớp
+ make start dừng, báo client cũ
- Web build được, trường undefined
! "FarmHub API client is out of date" (`Makefile:443-450`).
```

## Đọc thêm

- `services/bizapp_next/apps/farmhub-remix/app/routes/customer-details.tsx`: loader mẫu có chờ, stream, 403.
- `services/farmhub/docs/ARCHITECTURE.md`: ba họ kiểu dữ liệu.
