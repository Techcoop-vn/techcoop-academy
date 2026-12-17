---
id: flow-am-day-story
title: "Một buổi sáng của AM trên FarmHub, nhìn từ bên trong"
level: theory
kind: flow
minutes: 14
roles: [all]
prereq: [flow-repayment-story]
scene: am-day-system
summary: Đi theo AM từ lúc đăng nhập tới lúc mở hồ sơ khách: cookie và loader SSR, BFF kiểm token và quyền theo AM, gRPC có mTLS sang tc-services, kết quả KYC về qua sự kiện, và lần AM mở khách của người khác bị từ chối; kèm "xem như" và dấu vết.
owner_team: farmhub
verified: 2026-12-14
goals:
  - Kể bốn lớp một request của FarmHub đi qua và lớp nào quyết AM được xem khách nào
  - Giải thích BFF là gì và vì sao tc-services không biết người dùng nào đang gọi
  - Phân biệt xem như và đăng nhập như theo quyền cần có và việc được ghi
  - Chạy test e2e chứng minh AM không xem được khách của AM khác
sources:
  - services/farmhub/internal/modules/customer/customer_auth.go
  - services/farmhub/internal/modules/auth/middleware.go
  - services/bizapp_next/apps/farmhub-remix/app/farmhub-core/api-client-factory.ts
  - integration/e2e/README.md
---

## Khởi động

```reveal
title: Ai sở hữu số ngày quá hạn (DPD)?
tc-services; tính riêng là cách hai màn hình ra hai con số.
```

```reveal
title: Ai mở hồ sơ thu nợ, lúc nào?
Job FarmHub mỗi sáng, giao AM; AM đọc lúc 8 giờ.
```

## Làm

### Lab: AM không xem được khách của người khác

| Stack e2e | Nguồn |
|---|---|
| Postgres, tc-services, farmhub, Firebase và Service Bus emulator | `integration/e2e/README.md:3` |
| Seed: 4 AM, mỗi AM 3 khách | `integration/e2e/README.md:117-119` |
| Chưa dựng được: làm [Dựng máy (2/3)](#l-lab-setup-e2e) trước | |

```lab
title: AM mở khách của AM khác trên stack e2e
env: macOS hoặc Linux, đã clone `tc-api`, có Docker; chạy ở thư mục gốc tc-api
1. Dựng stack e2e, để chạy
$ make e2e-up
= Mọi container báo healthy; không có cổng nào mở ra máy
? Lỗi build: xem bài Dựng máy (2/3).
2. Vào shell runner
$ make e2e-shell
= Dấu nhắc bash trong container e2e-runner, workspace ở /workspace
3. Chạy test lỗi truy cập trang tổng quan khách
$ cd /workspace/integration && go test -run TestE2E_CustomerOverview_Errors ./...
= ok, gồm subtest "non-owning AM cannot read customer returns 403"
? Thêm -v để thấy từng subtest.
4. Chạy test xem như của quản lý
$ go test -run TestE2E_CollectionHistoryViewAsManagerScope ./...
= ok: quản lý gửi header X-View-As-Email thấy đúng dữ liệu của AM được xem
5. Lấy token người dùng seed, gọi BFF
$ cd /workspace && curl -H "Authorization: Bearer $(./integration/scripts/token.sh admin)" http://farmhub:8080/api/v2/admin/org-units
= JSON danh sách org unit
? Bỏ -H rồi chạy lại: middleware trả 401 "Authentication failed".
6. Thoát shell, dừng stack
$ make e2e-down
= Container dừng; cache Go và pnpm còn lại cho lần sau
```

| Bước | Nguồn |
|---|---|
| Lệnh 1, 2, 4, 6 | `integration/e2e/README.md:14-20` |
| curl | `integration/e2e/README.md:55-56` |
| Test bước 3 | `integration/customer_overview_test.go:233-239` |
| Test bước 4 | `integration/collection_view_as_test.go:60-100` |

```reveal
title: 1. Bước 3 bị từ chối ở lớp nào?
BFF: `canReadCustomer` so `account_manager_id` với người gọi (`services/farmhub/internal/modules/customer/customer_auth.go:50-79`); tc-services không lọc theo người dùng (`services/tc-services/internal/customer/ports/grpc/handler.go:72-88`).
```

```reveal
title: 2. Nguyên tắc 22: kiểm quyền ở chủ dữ liệu. FarmHub ở đâu?
Ở BFF, service gọi, không ở chủ (`arch:principles.md:76-77`); hỏi mentor luật nên ở đâu.
```

```reveal
title: 3. Quản lý đang xem như AM bấm sửa khách?
Bị từ chối: `canWriteCustomer` trả false khi `IsViewingAs` (`services/farmhub/internal/modules/customer/customer_auth.go:92-100`).
```

## Kiểm tra

```quiz
? AM mở hồ sơ khách AM khác. Ai trả 403?
- Giao diện, khách không trong danh sách
- tc-services, lọc theo AM đăng nhập
+ BFF, sau khi đọc AM phụ trách
! `canReadCustomer` ở BFF (`services/farmhub/internal/modules/customer/customer_auth.go:50-79`).

? tc-services biết gì về người gọi `GetCustomer`?
+ Service nào gọi, qua chứng chỉ mTLS
- Email AM, trong token Firebase
- Vai trò AM, từ bảng quyền FarmHub
! `ClientCN` đọc Common Name chứng chỉ (`services/tc-services/internal/shared/interceptor/critical_error.go:92-110`).

? Quản lý cần thấy màn hình AM, không sửa. Dùng gì?
- Đăng nhập như, giữ mọi quyền AM
+ Xem như, chỉ đọc, kiểm phạm vi
- Mượn cookie AM, không cần quyền
! Xem như cần `users:switch_user` (`services/farmhub/internal/modules/auth/middleware.go:170-179`).

? Danh sách thu 8 giờ trống dù có quá hạn. Nghi gì trước?
- Loader Collections lỗi SSR
+ Job thu nợ buổi sáng lỗi, không chạy
- tc-services từ chối AM chưa có quyền
! Job lỗi chỉ log, không retry (`services/farmhub/cmd/scheduler/registration.go:100-116`).
```

## Đọc thêm

- `integration/e2e/README.md`: tự viết test quyền cho endpoint bạn sửa.
- `services/farmhub/internal/modules/customer/customer_auth.go`: luật đọc, ghi một khách.
- `arch:principles.md`: nguyên tắc 20 tới 27, thước đo khi review.
