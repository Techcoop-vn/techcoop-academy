---
id: lab-go-change
title: Sửa một chỗ nhỏ trong Go service, có test
level: practice
kind: lab
minutes: 35
roles: [backend]
prereq: [lab-grpcurl, lab-test-tiers]
summary: Tìm một nhánh logic chưa có test trong application của domain order ở tc-services, viết test ở đúng tầng với mock có đối số cụ thể, làm hỏng code có chủ đích để thấy test đỏ, rồi chạy make fmt, make lint, make test theo TARGET và archlint như trước một PR thật.
owner_team: tc-services
verified: 2026-12-14
goals:
  - Chỉ ra nhánh nào của ListOrdersByFilter chưa có test, bằng cách đọc code và grep file test
  - Viết một unit test ở tầng application dùng lại mock có sẵn, kiểm đúng đối số repository nhận được
  - Chứng minh test có giá trị bằng một thay đổi làm hỏng hành vi khiến nó đỏ
  - Chạy đủ cổng trước PR của tc-services (fmt, lint, test, archlint) và kể được lint gồm những bước nào
sources:
  - tc-api:CLAUDE.md
  - tc-api:REVIEW.md
  - services/tc-services/CLAUDE.md
  - services/tc-services/Makefile
  - services/tc-services/internal/order/application/service.go
  - services/tc-services/internal/order/application/service_test.go
---

## Khởi động

```reveal
title: Filter chỉ có search bị từ chối. Test luật đó ở tầng nào?
Application, nơi có luật (`tc-api:CLAUDE.md:115`); test đã có (`services/tc-services/internal/order/application/service_test.go:263-275`).
```

```reveal
title: Mock nhận mock.Anything, chỉ kiểm hàm được gọi. Sai đâu?
Xanh cả khi truyền sai filter; phải kiểm đối số cụ thể (`tc-api:CLAUDE.md:129`).
```

## Hiểu

```layers
title: Domain order của tc-services: hành vi nằm đâu, test nằm đó
Port gRPC :: handler.go ~ kẹp limit, đổi lỗi | handler_test.go ~ service giả
Application :: service.go ~ phạm vi, trần 100 ID | service_test.go ~ mockOrderRepo
Domain :: source_id.go ~ Go thuần | source_id_test.go ~ bảng test
Repository :: order_repository.go ~ SQL bảng Odoo | pgtest ~ Postgres thật
```

| Luật | Nghĩa trong bài này | Nguồn |
|---|---|---|
| Phụ thuộc đi vào trong | `make archlint` ép trong CI | `services/tc-services/CLAUDE.md:15-17`, `services/tc-services/CLAUDE.md:6-8` |
| Test ở tầng có hành vi | Test ở `service_test.go` | `tc-api:CLAUDE.md:115` |
| Mock có đối số cụ thể | So từng trường filter | `tc-api:CLAUDE.md:116` |
| Dùng lại mock có sẵn | `mockOrderRepo` | `services/tc-services/internal/order/application/service_test.go:14-21` |
| Thứ tự xác định | Sắp slice trước khi so | `tc-api:CLAUDE.md:118` |

### Nhánh chưa có test

`ListOrdersByFilter` có hai nhánh theo `filter.Limit` (`services/tc-services/internal/order/application/service.go:128-152`).

| Nhánh | Hành vi | Có test? |
|---|---|---|
| `Limit > 0`, kẹp page size | Kẹp về 100 | Có (`services/tc-services/internal/order/application/service_test.go:636-650`) |
| `Limit > 0`, hơn 100 ID | *Cho phép* | Chưa thấy |
| Không phân trang, quá 100 ID | Từ chối | Có (`services/tc-services/internal/order/application/service_test.go:277-287`) |

### Cổng trước PR

| Cổng | Ghi chú | Nguồn |
|---|---|---|
| `make fmt`, `make lint`, test xanh | Trước khi tạo PR | `tc-api:CLAUDE.md:86` |
| archlint | Không trong `make lint`, chạy riêng | `services/tc-services/Makefile:73-74` |
| Hook pre-commit | `golangci-lint fmt` trên file Go đã stage | `tc-api:scripts/ci/run-pre-commit.py:202-222` |
| Hành vi mới | Cần test ở tầng nó sống | `tc-api:REVIEW.md:19-25` |
| Test có giá trị | Sai thì đỏ | `plugins:plugins/techcoop-workflow/skills/test-value-audit/SKILL.md:1-4` |

```tree
title: make lint TARGET=tc-services chạy gì
make lint (gốc) | make -C services/tc-services lint
  migrate-check | file migration
  migrate-check-test | tự test công cụ migration
  golangci-lint run | timeout 15 phút
  buf lint | proto, cần buf
  deadcode | code không gọi tới
```

## Làm

Thêm test cho hành vi có sẵn; làm trong worktree, không push.

```lab
title: Một test cho nhánh phân trang của ListOrdersByFilter
env: Đã xong [Ba tầng test](#l-lab-test-tiers), đứng ở gốc worktree `tc-api`, có buf trên máy
1. Chạy test hiện có của ListOrdersByFilter (`services/tc-services/Makefile:42-43`)
$ cd services/tc-services
$ go test -race -v -run TestOrderService_ListOrdersByFilter ./internal/order/application/
= Bảy test PASS: RejectsEmptyFilter, RejectsUnscopedFilter, RejectsOversizedIDs, PassesRichFilter, ClampsLimit, RejectsOversizedCustomerIDs, SourceScope
2. Tìm test gửi hơn 100 order ID kèm Limit
$ grep -n "MaxBatchSize" internal/order/application/service_test.go
= Các dòng make([]string, MaxBatchSize+1) đều đi với filter không có Limit; dòng có Limit chỉ dùng một customer ID
3. Viết test mới cuối internal/order/application/service_test.go (đáp án ở dưới)
4. Chạy test mới
$ go test -race -v -run TestOrderService_ListOrdersByFilterPaginatedScopeMayExceedBatchCap ./internal/order/application/
= --- PASS
5. Trong internal/order/application/service.go, đổi `if filter.Limit > 0 {` thành `if filter.Limit < 0 {`, chạy lại cả nhóm
$ go test -race -v -run TestOrderService_ListOrdersByFilter ./internal/order/application/
= Hai test FAIL: test mới (nhận ErrInvalidBatchSize) và ClampsLimit (Limit 150 không bị kẹp); sáu test còn lại vẫn PASS
6. Trả code về
$ git checkout -- internal/order/application/service.go
= git status chỉ còn service_test.go thay đổi
7. Về gốc, chạy cổng trước PR (`tc-api:Makefile:138-164`)
$ cd ../..
$ make fmt TARGET=tc-services
$ make lint TARGET=tc-services
$ make test TARGET=tc-services
$ (cd services/tc-services && make archlint)
= fmt không đổi gì thêm ngoài file của bạn; lint in "Migration files are valid", không có lỗi golangci, buf, deadcode; test không có FAIL; archlint không báo vi phạm
? buf: command not found: `(cd services/tc-services && make install-tools)` (`services/tc-services/Makefile:168-173`).
8. Xem lại diff
$ git diff --stat
= Một file: services/tc-services/internal/order/application/service_test.go
```

```reveal
title: Đáp án bước 3: một cách viết test
| Phần | Viết |
|---|---|
| Dùng lại | `mockOrderRepo`, `tooManyIDs()` (`services/tc-services/internal/order/application/purchase_service_test.go:60-66`) |
| Mock | `var seen domain.OrderFilter`; `listOrdersFunc` gán `seen = filter` |
| Gọi | `ids := tooManyIDs()`, `svc.ListOrdersByFilter(context.Background(), domain.OrderFilter{OrderIDs: ids, Limit: MaxBatchSize + 10})` |
| Kiểm | `require.NoError(t, err)`, `require.Equal(t, ids, seen.OrderIDs)`, `require.Equal(t, MaxBatchSize, seen.Limit)` |

Chú thích một dòng nói *vì sao* (`tc-api:CLAUDE.md:95`).
```

### Bài tập: đọc như người review

PR mock filter bằng `mock.Anything` và gom ba trường hợp vào một test có `if` theo Limit. Viết hai nhận xét, mỗi cái dẫn một dòng luật.

```reveal
title: Đáp án
| Nhận xét | Luật |
|---|---|
| `mock.Anything` xanh cả khi đổi filter | `tc-api:CLAUDE.md:116` |
| `if` che trường hợp đỏ; tách mỗi hành vi một test | `tc-api:CLAUDE.md:115` |
```

```check
title: Xong lab khi
- [ ] Test mới đỏ khi hỏng, xanh lại
- [ ] fmt, lint, test, archlint sạch
- [ ] git diff chỉ có service_test.go
- [ ] Hỏi mentor có mở PR thật :: [PR đầu tiên](#l-lab-first-pr)
```

## Kiểm tra

```quiz
? Luật "phân trang được quá 100 ID" test ở đâu?
+ service_test.go, mock repository
- handler_test.go, proto thật
- pgtest trên repository
! `services/tc-services/internal/order/application/service.go:128-152`.

? Test mới xanh. Sao biết nó thật sự khoá hành vi?
- Chạy lại -count=10
- Coverage package tăng
+ Sửa hỏng code thấy đỏ
! Coverage chỉ nói dòng đã chạy.

? make lint lỗi dù chỉ sửa file test. Vì sao có thể?
- Lint chỉ chạy file staged
- Bỏ qua khi chỉ sửa _test.go
+ Thiếu buf trên máy
! `services/tc-services/Makefile:57-60`.

? Cần mock ListOrders kiểu khác. Làm gì?
- Viết struct mock mới
- Dùng mock.Mock với mock.Anything
+ Gán listOrdersFunc của mockOrderRepo
! `tc-api:CLAUDE.md:97`.
```

## Đọc thêm

- `tc-api:CLAUDE.md`: Testing, Go conventions.
- `services/tc-services/docs/ARCHITECTURE.md`: luật tầng.
