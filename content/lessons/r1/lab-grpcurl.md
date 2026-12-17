---
id: lab-grpcurl
title: Gọi tc-services bằng grpcurl
level: practice
kind: lab
minutes: 25
roles: [backend, data, qa, odoo]
prereq: [svc-tc-services, lab-setup-tc-api]
summary: Trong e2e-runner, gọi order.v1.OrderService/ListOrders của tc-services bằng grpcurl, xem ba chỗ request bị từ chối, đọc response có quy đổi tiền báo cáo, rồi so với SQL trên Postgres của stack e2e. Biết người gọi trong e2e mang danh tính gì và vì sao.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Gọi một RPC đọc của tc-services bằng grpcurl với body JSON và đọc được orders, meta, reportFx trong response
  - Gây ra hai lỗi InvalidArgument khác nhau và chỉ ra dòng code ở handler và ở application trả về mỗi lỗi
  - Viết câu SQL cho ra cùng số dòng với meta của ListOrders trên dữ liệu seed của e2e
  - Nói được danh tính người gọi của grpcurl trong e2e là gì và nó khác môi trường thật ra sao
sources:
  - services/tc-services/proto/order/v1/order.proto
  - services/tc-services/internal/order/ports/grpc/handler.go
  - services/tc-services/internal/order/application/service.go
  - services/tc-services/internal/order/infrastructure/repository/order_repository.go
  - services/tc-services/internal/shared/interceptor/caller_allowlist.go
  - integration/seed/demo_org.go
---
## Khởi động

```reveal
title: Sao grpcurl liệt kê được service mà không cần .proto?
tc-services đăng ký gRPC reflection (`services/tc-services/cmd/server/main.go:901-902`).
```

```reveal
title: Stack e2e: gọi tc-services ở đâu, từ đâu?
`tc-services:50051`, từ container `e2e-runner` (`integration/e2e/farmhub/docker-compose.ci.yml:96`); dev là 50100 cộng số slot (`scripts/dev-slot-env.sh:64-65`).
```

## Hiểu

```seq
title: grpcurl gọi ListOrders trong stack e2e
actors: me=grpcurl (e2e-runner) | h=OrderHandler | app=OrderService | repo=OrderRepository | pg=Postgres e2e
me -> h: ListOrders, body JSON @ services/tc-services/proto/order/v1/order.proto:901 :: JSON thành ListOrdersRequest nhờ reflection.
note me, h: CN chứng chỉ, ở e2e là unknown
h --> me: InvalidArgument nếu thiếu filter @ services/tc-services/internal/order/ports/grpc/handler.go:136-138 :: Từ chối lần một, ở biên gRPC.
h -> app: ListOrdersByFilter @ services/tc-services/internal/order/ports/grpc/handler.go:154-169 :: limit âm thành 0, trên 100 thành 100, page dưới 1 thành 1.
app --> h: lỗi nếu filter không có phạm vi @ services/tc-services/internal/order/application/service.go:111-127 :: Lần hai: cần order_ids, customer_ids hoặc sources.
app -> repo: ListOrders(filter) @ services/tc-services/internal/order/application/service.go:146
repo -> pg: SELECT ... FROM public.sale_order @ services/tc-services/internal/order/infrastructure/repository/order_repository.go:208-216 :: Mặc định state = 'sale' và có contract_effective_date.
pg --> repo: rows
repo --> h: đơn và tổng số
h --> me: orders, meta, reportFx @ services/tc-services/internal/order/ports/grpc/handler.go:184-202 :: Nhân hệ số ra cal_amount_total theo tiền báo cáo.
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| Request JSON | Field như .proto, enum bằng tên | `services/tc-services/proto/order/v1/order.proto:12-16` |
| Response | JSON camelCase: `totalItems` | `services/tc-services/proto/order/v1/order.proto:442-477` |
| Người gọi | Service, nhận bằng CN mTLS; không chứng chỉ là `unknown` | `services/tc-services/internal/shared/interceptor/critical_error.go:92-110` |
| Từ chối ở biên | Input sai trả InvalidArgument, không 500 | `tc-api:CLAUDE.md:106` |

| | E2E | Bản release |
|---|---|---|
| mTLS | Tắt, gọi `-plaintext` | Bật (`services/farmhub/compose-release.yml:76-77`) |
| Allowlist | Không đặt, không chặn | CN có tên bị chặn ngoài danh sách |
| Nguồn | `integration/e2e/farmhub/docker-compose.yml:67-88` | `services/tc-services/internal/shared/interceptor/caller_allowlist.go:140-149` |

> [!trap] Chạy được ở e2e không chứng minh được phép ở production; xem [tc-services (2)](#l-svc-tc-services-identity).

Seed: `TestMain` chạy `SeedDemoOrg` (`integration/suite_test.go:18-29`), teardown không xoá (`integration/testenv/env.go:126-141`). Đơn mẫu: 810001, SO-SEED-1, sale, 50.000.000 VND (`integration/seed/demo_org.go:1216-1219`).

## Làm

```lab
title: Gọi ListOrders, làm nó từ chối, rồi đối chiếu SQL
env: Stack e2e khoẻ ([Dựng máy (2/3)](#l-lab-setup-e2e)), ở gốc clone `tc-api`
1. Vào runner
$ make e2e-shell
= Dấu nhắc bash trong container e2e-runner, thư mục /workspace
2. Cài grpcurl nếu chưa có
$ GOBIN=/tmp/bin go install github.com/fullstorydev/grpcurl/cmd/grpcurl@v1.9.3
= Có file /tmp/bin/grpcurl
3. Tạo seed bằng một test E2E
$ cd /workspace/integration && go test -count=1 -run TestE2E_GetSwitchableUsers_AdminSeesAllSeededUsers ./...
= ok github.com/Techcoop-vn/tc-api/integration
4. Xem chữ ký của RPC và của filter
$ /tmp/bin/grpcurl -plaintext tc-services:50051 describe order.v1.OrderService.ListOrders
$ /tmp/bin/grpcurl -plaintext tc-services:50051 describe order.v1.OrderFilter
= Dòng rpc ListOrders ( .order.v1.ListOrdersRequest ) returns ( .order.v1.ListOrdersResponse ); OrderFilter có order_ids, customer_ids, sources, search
5. Gọi không có filter
$ /tmp/bin/grpcurl -plaintext -d '{"page":1,"limit":5}' tc-services:50051 order.v1.OrderService/ListOrders
= Code: InvalidArgument, Message: filter is required
6. Filter chỉ có search, không phạm vi
$ /tmp/bin/grpcurl -plaintext -d '{"filter":{"search":"SEED"}}' tc-services:50051 order.v1.OrderService/ListOrders
= Code: InvalidArgument, Message bắt đầu bằng "must provide at least one parameter: must provide order_ids, customer_ids, or sources"
7. Gọi đúng: một đơn theo id, tiền báo cáo USD
$ /tmp/bin/grpcurl -plaintext -d '{"filter":{"order_ids":["810001"]},"report_currency":"USD"}' tc-services:50051 order.v1.OrderService/ListOrders
= Một đơn name SO-SEED-1, amountTotal 50000000; reportFx có reportCurrency USD và ratesYear 2026; meta.totalItems 1
? Danh sách rỗng: seed chưa chạy, quay lại bước 3.
8. Theo nguồn, ghi lại meta.totalItems
$ /tmp/bin/grpcurl -plaintext -d '{"page":1,"limit":5,"filter":{"sources":["ORDER_SOURCE_FARMNET"]}}' tc-services:50051 order.v1.OrderService/ListOrders
= Tối đa 5 đơn, xếp contract_effective_date mới nhất trước; meta có page 1, limit 5 và totalItems
9. Đối chiếu trên Postgres của e2e
$ psql "$E2E_DB_URL" -c "SELECT id, name, state, amount_total FROM public.sale_order WHERE id = 810001"
$ psql "$E2E_DB_URL" -c "SELECT count(*) FROM public.sale_order s WHERE s.state = 'sale' AND s.contract_effective_date IS NOT NULL"
= Dòng 810001 khớp bước 7; count bằng totalItems ở bước 8
10. Thoát runner, xem log tc-services
$ exit
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml -f integration/e2e/farmhub/docker-compose.ci.yml logs tc-services
= Có dòng "gRPC response" với grpc.method /order.v1.OrderService/ListOrders, grpc.client unknown và lỗi filter is required
? Gọi thành công ghi mức Debug, lỗi client mức Warn (`services/tc-services/cmd/server/main.go:991-1000`).
```

| Nguồn lệnh | Ghi chú |
|---|---|
| `tc-api:Makefile:248-253` | Chạy trong runner |
| `services/tc-services/README.md:192-199` | Mẫu grpcurl; địa chỉ README đã cũ |
| `integration/e2e/farmhub/docker-compose.ci.yml:94` | `$E2E_DB_URL` là biến runner |

### Bài tập 1: con số trong reportFx

```reveal
title: calAmountTotal của SO-SEED-1, USD 26.000 VND?
`50.000.000 × 1/26.000 ≈ 1.923,08`, tỷ giá kế hoạch cố định theo năm (`services/tc-services/internal/shared/reportfx/reportfx.go:146-156`).
```

### Bài tập 2: vì sao count khớp

```reveal
title: Repository JOIN sáu bảng, sao count bước 9 vẫn khớp?
JOIN đều là LEFT JOIN, đếm `COUNT(DISTINCT s.id)` (`services/tc-services/internal/order/infrastructure/repository/order_repository.go:310-323`); exclude_dead_orders thì chép thêm `deadOrderExclusion` (`services/tc-services/internal/order/infrastructure/repository/order_repository.go:187-201`).
```

```check
title: Xong lab khi
- [ ] Có response bước 7 và hai lỗi bước 5, 6
- [ ] Chỉ ra dòng code trả mỗi lỗi :: handler.go, rồi service.go
- [ ] totalItems bước 8 bằng count bước 9
- [ ] Giải thích grpc.client unknown
```

## Kiểm tra

```quiz
? Filter chỉ có search bị InvalidArgument. Tầng nào từ chối?
- Handler, vì thiếu field bắt buộc
+ Application, vì filter không có phạm vi
- Repository, vì SQL không có WHERE
! `ListOrdersByFilter` đòi một chiều phạm vi (`services/tc-services/internal/order/application/service.go:111-127`).

? Log e2e ghi grpc.client unknown. Vì sao?
- grpcurl không gửi email người dùng
- Allowlist e2e đặt tên mặc định
+ E2E tắt mTLS, không có CN
! E2E đặt `GRPC_MTLS_ENABLED: "false"` (`integration/e2e/farmhub/docker-compose.yml:70`).

? Gửi limit 500, meta ghi limit bao nhiêu?
- 500, trả đúng giá trị gửi
+ 100, handler kẹp về trần
- 0, chuyển sang không phân trang
! Handler kẹp `limit > 100` về 100 (`services/tc-services/internal/order/ports/grpc/handler.go:154-169`).

? totalItems FarmNet là 7, count(*) ra 9. Vì sao?
- JOIN res_partner bỏ đơn không khách
- JOIN sale_order_line đếm trùng
+ Hai đơn không sale hoặc thiếu ngày hiệu lực
! Lọc mặc định `state = 'sale'` và `contract_effective_date IS NOT NULL` (`services/tc-services/internal/order/infrastructure/repository/order_repository.go:208-216`).
```

## Đọc thêm

- `services/tc-services/internal/order/ports/grpc/handler.go`: kiểm input ở biên.
- `services/tc-services/internal/shared/interceptor/caller_allowlist.go`: luật CN.
