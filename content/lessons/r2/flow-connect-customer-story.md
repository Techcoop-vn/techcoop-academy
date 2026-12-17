---
id: flow-connect-customer-story
title: Khách hàng mở TechCoop Connect xem mình còn nợ bao nhiêu
level: theory
kind: flow
minutes: 10
roles: [mobile, backend, qa, frontend]
prereq: [svc-connect]
scene: connect-customer-system
summary: Đi theo chủ cơ sở sấy sắn mở Connect để xem khoản 627 triệu sắp đến hạn. Đăng nhập OTP chỉ cho số đã liên kết, danh sách đơn kiểm quyền theo khách, Redis giữ 5 phút, tc-services trả đơn, khoản giải ngân và nhóm DPD qua gRPC, trạng thái đơn tính từ số tiền. Tình huống là khách thử mở đơn của người khác và nhận 404 giống không tồn tại; kèm ràng buộc bản app cũ và thông báo Zalo chống gửi lặp.
owner_team: connect
verified: 2026-12-02
goals:
  - Kể các lượt gọi từ lúc khách đăng nhập tới lúc thấy số còn nợ, và hệ thống trả lời mỗi lượt
  - Chỉ ra lớp nào quyết khách được xem đơn nào, và vì sao trang chi tiết từ chối bằng 404
  - Tính trạng thái đơn và nhóm công nợ từ giá trị đơn, phần đã trả, phần còn nợ và ngày đến hạn
  - Chạy test chứng minh người không sở hữu đơn nhận 404, kể cả khi token còn ghi khách đó
sources:
  - services/anchor-server/docs/ARCHITECTURE.md
  - services/anchor-server/internal/adapters/http/sale_order_handler.go
  - services/anchor-server/internal/core/domain/sale_order.go
  - services/anchor-server/internal/adapters/clients/grpc/tcgrpc/mapper.go
  - services/anchor-server/internal/core/services/disbursement_notification_service.go
---

## Làm

### Lab: chứng minh khách không mở được đơn của người khác

Không bước nào cần secret hay dữ liệu thật; chỉ bước 4 cần Docker (testcontainers).

```lab
title: Quyền xem đơn và nhóm công nợ của Connect
env: đã clone `tc-api`, có Go 1.25 trở lên; chạy trong `services/anchor-server`; cờ `-v` theo `services/anchor-server/Makefile:36-38`
1. Trang chi tiết: chủ đơn được xem, người khác nhận 404
$ go test -v -run TestCustomerOwnership_DetailEndpoints ./internal/adapters/http/
= ok; các subtest "owner" trả 200, "non-owner", "no live access", "impersonating foreign" trả 404
2. Danh sách đơn: khách không có trong token nhận 403
$ go test -v -run TestSaleOrderHandler_ListSaleOrdersByCustomer_Forbidden ./internal/adapters/http/
= ok
3. Nhóm công nợ: chỉ khoản đã giải ngân, đúng bốn nhóm
$ go test -v -run 'TestClient_GetCustomerPaymentSummary_RequestsDisbursedOnlyAndFourBuckets|TestProtoCustomerDPDBucketsToPaymentSummary' ./internal/adapters/clients/grpc/tcgrpc/
= ok
4. Gỡ liên kết, token cũ vẫn còn hạn (cần Docker)
$ go test -v -run TestCustomerOwnership_RevokedAssociationWithValidJWT ./internal/adapters/http/
= ok; "live association" 200, "revoked association same token" 404, "admin bypass after revocation" 200
? Lỗi kết nối Docker: bật Docker Desktop; bước 1 tới 3 không cần nó.
```

### Trace và tính tay

```reveal
title: 1. Bước 2 trả 403, bước 1 trả 404. Vì sao?
403 ở trang chi tiết sẽ báo người đoán mã rằng đơn có thật, nên trả 404 (`services/anchor-server/internal/adapters/http/sale_order_handler.go:91-104`).
```

```reveal
title: 2. Bước 4 cho thấy gì mà bước 1 không?
Gỡ liên kết thì chi tiết trả 404 dù JWT còn ghi khách; danh sách theo khách thì chưa, mà JWT sống mặc định 1440 giờ (`services/anchor-server/cmd/server/main.go:76`).
```

```reveal
title: 3. Ngày 32, khách đã trả 400 trong 627 triệu. Trạng thái và nhóm?
Còn nợ 227 nên vẫn đã giải ngân; DPD = 2, nhóm quá hạn DPD ≥ 1 (`services/anchor-server/internal/adapters/clients/grpc/tcgrpc/mapper.go:444-458`).
```

```reveal
title: 4. Trả xong 9 giờ, 9 giờ 2 phút app vẫn thấy nợ. Lỗi?
Có thể không: danh sách đơn cache Redis 5 phút (`services/anchor-server/internal/adapters/cache/redis_cache.go:23-24`).
```

## Kiểm tra

```quiz
? Cache Redis trượt. Danh sách đơn lấy từ đâu?
- Postgres riêng của anchor-server
+ tc-services qua gRPC, rồi ghi Redis
- FarmNet qua XML-RPC
! Trượt cache thì gọi tc-services (`services/anchor-server/internal/core/services/sale_order_service.go:120-150`).

? Đơn 627 triệu, chưa trả gì, đã giải ngân đủ. Trạng thái?
- Đang xử lý
- Hoàn tất
+ Đã giải ngân
! Còn nợ trên 50.000 đồng nên `disbursed` (`services/anchor-server/internal/core/domain/sale_order.go:42-62`).

? Đổi mã đơn sang đơn khách khác, đơn đang trong cache. Trả gì?
+ 404 như không có đơn
- 403 không có quyền
- 200 vì đơn từ cache
! Kiểm chủ đơn cả khi trúng cache (`services/anchor-server/docs/ARCHITECTURE.md:81-87`).

? Đến hạn ngày 30, hôm nay ngày 25. Nhóm nào?
- 11–30 ngày, vì hạn 30 ngày
+ Đến hạn trong 10 ngày
- Quá hạn, đã qua nửa hạn
! DPD = −5 thuộc [−10, 1) (`services/anchor-server/internal/adapters/clients/grpc/tcgrpc/mapper.go:444-458`).
```

## Đọc thêm

- `services/anchor-server/docs/ARCHITECTURE.md`: quyền xem đơn và thông báo.
- `services/anchor-server/internal/adapters/http/customer_ownership_test.go`: mẫu bảng ca quyền.
- `arch:services/techcoop-connect-app.md`: vì sao API giữ cho app cũ.
