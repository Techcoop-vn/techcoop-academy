---
id: lab-setup-tc-api
title: "Dựng máy (3/3): e2e-shell, một lệnh grpcurl, một lần make test"
level: practice
kind: lab
minutes: 25
roles: [backend, odoo, frontend, mobile, qa, devops, data]
prereq: [lab-setup-e2e]
summary: Vào e2e-runner bằng make e2e-shell, liệt kê service của tc-services:50051 bằng grpcurl qua reflection, chạy make test TARGET=tc-services trên máy. Biết khi nào mới dùng stack dev và vì sao không tải dump production về laptop.
owner_team: platform
verified: 2026-11-26
goals:
  - Gọi được tc-services bằng grpcurl từ trong e2e-runner và đọc được danh sách service
  - Chạy make test TARGET=tc-services xanh, và giải thích vì sao test repository cần Docker
  - Nói được điều kiện để chuyển sang stack dev (make secrets, make setup, make start) và luật dữ liệu đi kèm
sources:
  - integration/e2e/README.md
  - services/tc-services/cmd/server/main.go
  - services/tc-services/Makefile
  - services/shared/pgtest/pgtest.go
  - tc-api:README.md
---

## Khởi động

```reveal
title: tc-services ở địa chỉ nào trong e2e? Từ máy?
Trong mạng docker: `tc-services:50051` (`integration/e2e/README.md:46`); từ máy: không có cổng.
```

## Hiểu

Hai đường: gọi service trong stack e2e, hoặc chạy unit test trên máy.

```seq
title: Hai đường kiểm tc-services
actors: me=Máy bạn | run=e2e-runner | tcs=tc-services | test=go test | pgc=Postgres tạm
== Gọi service đang chạy ==
me -> run: make e2e-shell @ tc-api:Makefile:252-253
run -> tcs: grpcurl list @ services/tc-services/cmd/server/main.go:901-902 :: Reflection trả danh sách service, không cần proto.
tcs --> run: danh sách service
== Chạy unit test ==
me -> test: make test TARGET=tc-services @ services/tc-services/Makefile:42-43
test -> pgc: pgtest chạy container @ services/shared/pgtest/pgtest.go:156 :: Postgres thật, migrate một lần làm template.
pgc --> test: mỗi test một DB clone
test --> me: ok hoặc FAIL theo package
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| Test repository | Postgres thật, ưu tiên hơn sqlmock | `tc-api:CLAUDE.md:126` |
| mTLS trong e2e | Tắt, nên dùng `-plaintext` | `integration/e2e/farmhub/docker-compose.yml:70` |
| mTLS môi trường thật | Bật; lọc người gọi cả reflection | `services/tc-services/internal/shared/interceptor/caller_allowlist.go:140-149` |
| Stack dev | `make secrets`, `make setup`, `make start` | `tc-api:README.md:39-46` |
| Stack dev cần | Quyền secret GCP, snapshot mentor cấp | `tc-api:README.md:24` |

> [!rule] Người mới không tải dump production có dữ liệu cá nhân về laptop; mọi lab đến tuần 3 chạy trên stack e2e.

## Làm

```lab
title: Gọi tc-services bằng grpcurl và chạy make test
env: Stack e2e đang chạy và khoẻ (bài [Dựng máy (2/3)](#l-lab-setup-e2e)), đứng ở gốc bản clone `tc-api`
1. Vào container e2e-runner
$ make e2e-shell
= Dấu nhắc bash bên trong container, thư mục hiện tại là /workspace
? "e2e-runner" is not running: chạy make e2e-up trước.
2. Cài grpcurl trong runner
$ GOBIN=/tmp/bin go install github.com/fullstorydev/grpcurl/cmd/grpcurl@v1.9.3
= Có file /tmp/bin/grpcurl
? Cần mạng (`integration/e2e/runner/Dockerfile.e2e-runner:96`).
3. Liệt kê service, rồi xem một service
$ /tmp/bin/grpcurl -plaintext tc-services:50051 list
$ /tmp/bin/grpcurl -plaintext tc-services:50051 describe common.v1.CurrencyService
= list in khoảng ba chục dòng như approval.v1.ApprovalService, common.v1.UserService, customer.v1.CustomerService, order.v1.OrderService, cùng dòng grpc.reflection...ServerReflection; describe in các rpc của CurrencyService
? README ghi CommonService nhưng không có; lấy tên từ list (`services/tc-services/README.md:196`).
4. (Tuỳ chọn) Chạy test E2E tạo user seed
$ cd /workspace/integration && go test -run TestE2E_GetSwitchableUsers_AdminSeesAllSeededUsers ./...
$ exit
= go test in ok; lệnh exit đưa bạn về máy
? Tên test: `integration/user_endpoints_test.go:16`.
5. Trên máy, chạy unit test của tc-services
$ make test TARGET=tc-services
= Mỗi package in ok hoặc báo không có file test; không có dòng FAIL; lệnh thoát mã 0
? Repository không nối được Docker: xem biến testcontainers cho Colima (bài 1/3).
6. Dọn stack nếu không dùng tiếp
$ make e2e-down
= Container dừng, cache còn lại
```

```check
title: Đã dựng xong máy khi
- [ ] Dán output grpcurl list cho mentor
- [ ] make test không có FAIL
- [ ] Nói được khi nào chuyển sang stack dev
```

## Kiểm tra

```quiz
? grpcurl liệt kê service mà không cần .proto. Vì sao?
- grpcurl đọc thư mục proto trong runner
+ tc-services đăng ký gRPC reflection
- Firebase emulator cấp danh sách service
! `services/tc-services/cmd/server/main.go:901-902`.

? make test lỗi mọi package repository. Nghi gì trước?
- Thiếu file tc-services.env
- Stack e2e chưa bật
+ go test không nối được Docker
! `pgtest` dựng Postgres bằng testcontainers (`services/shared/pgtest/pgtest.go:156`).

? Chưa có secret, cần thử API FarmHub?
- Xin đồng nghiệp gửi farmhub.env
+ Gọi farmhub:8080 trong e2e-shell, token seed
- Tải dump production về chạy dev
! `integration/scripts/token.sh` in token user seed (`integration/e2e/README.md:48-59`).

? make test không ghi TARGET thì sao?
- Test service vừa sửa gần nhất
- Bị từ chối vì thiếu TARGET
+ Test mọi service, cả FarmGate
! `TARGET` mặc định là `all` (`tc-api:Makefile:15-16`).
```

## Đọc thêm

- `integration/e2e/README.md`: lấy token user seed.
- `services/shared/pgtest/pgtest.go`: đọc trước khi viết test repository.
- [grpcurl](https://github.com/fullstorydev/grpcurl): cú pháp.
