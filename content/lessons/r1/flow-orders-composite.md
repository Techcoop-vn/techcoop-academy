---
id: flow-orders-composite
title: Đơn hàng từ hai ERP gặp nhau ở tc-services
level: theory
kind: flow
minutes: 11
roles: [backend, odoo, data, qa]
prereq: [svc-tc-services, db-layout-ownership]
summary: Đi theo một lời gọi ListOrders từ handler qua composite repository tới hai nguồn - bảng sale_order của FarmNet và database FarmGate đọc chỉ đọc - rồi gộp, phân trang và quy đổi về đồng tiền báo cáo.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Kể được các chặng của ListOrders từ handler tới SQL của từng nguồn và chỗ gộp kết quả
  - Đọc và viết đúng ID có nguồn (số trần cho FarmNet, farmgate:<id> cho FarmGate) và biết ID sai đi đâu
  - Tính cal_amount_total của một đơn FarmGate Singapore với đồng tiền báo cáo cho trước
  - Nêu ba trường hợp danh sách đơn thiếu đơn FarmGate mà không có lỗi nào
sources:
  - services/tc-services/internal/order/ports/grpc/handler.go
  - services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go
  - services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go
  - services/tc-services/internal/shared/reportfx/reportfx.go
---

## Khởi động

```reveal
title: tc-services có sở hữu đơn hàng nào không?
Không: chỉ giữ một cái nhìn gộp (`arch:system-map.md:63-71`).
```

```reveal
title: sale_order FarmNet và schema dataservice nằm đâu so với nhau?
Cùng một database; FarmGate là database khác ([Một Postgres, ba schema](#l-db-layout-ownership)).
```

## Hiểu

### Ba hệ thống trên bản đồ

```map
focus: tc-services, farmgate, farmnet
caption: tc-services đọc đơn FarmNet trên database của mình và đọc database FarmGate chỉ đọc, rồi trả một danh sách gộp
```

### Một lời gọi ListOrders

FarmHub chuyển `report_currency` của người dùng sang (`services/farmhub/internal/modules/order/model.go:303-305`).

```seq
title: ListOrders gộp đơn từ FarmNet và FarmGate
actors: bff=FarmHub | h=OrderHandler | svc=OrderService | comp=Composite | fn=FarmNet repo | fg=FarmGate repo
bff -> h: ListOrders(filter, report_currency) @ services/tc-services/proto/order/v1/order.proto:901
h -> h: kiểm filter, chọn tỷ giá @ services/tc-services/internal/order/ports/grpc/handler.go:61-77 :: report_currency rỗng thì VND.
h -> h: chuẩn hoá trang @ services/tc-services/internal/order/ports/grpc/handler.go:79-94 :: limit lớn hơn 100 thành 100.
h -> svc: ListOrdersByFilter @ services/tc-services/internal/order/application/service.go:105-121 :: Phải có order_ids, customer_ids hoặc sources.
svc -> comp: ListOrders(filter) @ services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go:64-80 :: Chia ID theo nguồn.
comp -> fn: SELECT ... FROM public.sale_order @ services/tc-services/internal/order/infrastructure/repository/order_repository.go:222 :: Pool chính, tiền đã là VND.
comp -> fg: SELECT ... FROM farmdigital_sales_sales @ services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:73-90 :: Pool chỉ đọc, chỉ status done.
fg --> comp: đơn, ID dạng farmgate:<id>
fn --> comp: đơn, ID số trần
note comp: Gộp mới nhất trước, cắt trang trong bộ nhớ
comp --> svc: trang đơn + tổng hai nguồn
svc --> h: orders, total
h --> bff: orders + cal_* + report_fx @ services/tc-services/internal/order/ports/grpc/converters.go:129-136 :: cal_amount_total = amount_total_base × hệ số.
```

### Hai nguồn khác nhau ở đâu

| | FarmNet | FarmGate |
|---|---|---|
| Database | Chung, pool chính | Riêng, chỉ đọc (`services/tc-services/internal/shared/config/config.go:398-399`) |
| ID trả về | Số trần, ví dụ `831001` | `farmgate:<id>` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:414`) |
| Đơn nào | Theo lọc của bên gọi | Luôn `status = 'done'` (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:317-324`) |
| Đồng tiền gốc | Luôn `VND` (`services/tc-services/internal/order/infrastructure/repository/farmnet_mapping.go:10-24`) | `farmgatesg` là `USD` (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:14-31`) |
| Số tiền gốc | `amount_total` | Doanh thu hoá đơn, không thì báo giá (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:404-411`) |
| Nguồn hỏng | Lỗi trả bên gọi | Khởi động lỗi: tắt nguồn (`services/tc-services/cmd/server/main.go:294-326`) |

| Khái niệm | Luật | Nguồn |
|---|---|---|
| Composite repository | FarmGate chỉ khi có pool | `services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go:31-42` |
| Không nguồn, một nguồn | Rỗng; hoặc phân trang SQL | `services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go:82-138` |
| Hai nguồn | Mỗi nguồn `offset + limit` dòng, gộp rồi cắt | như trên |
| ID có nguồn | `farmgat:42` bị bỏ, handler phải từ chối | `services/tc-services/internal/order/domain/source_id.go:15-40` |
| Đồng tiền báo cáo | Mặc định `USD = 26000`, `CNY = 3700` | `services/tc-services/internal/shared/reportfx/reportfx.go:33-51` |
| `cal_*` | Chỉ `ListOrders` điền, RPC khác để 0 | `services/tc-services/proto/order/v1/order.proto:479-486` |

```facts
title: Ví dụ với tỷ giá mặc định
50.000 USD :: đơn FarmGate Singapore, báo cáo VND
1.300.000.000 :: cal_amount_total = 50.000 × 26.000
520.000.000 :: VND, đơn FarmNet, báo cáo USD
20.000 :: cal_amount_total = 20.000, hệ số VND 1/26.000
```

| Bẫy | Thực tế | Nguồn |
|---|---|---|
| `farmgate:42` ở `orderrisk.v1` | ID `crm_lead`, đừng nối với đơn bán | `services/tc-services/internal/orderrisk/infrastructure/repository/farmgate_input_repository.go` |
| Thiếu FarmGate: DB không tới lúc khởi động | Tắt tới lần khởi động sau | `services/tc-services/cmd/server/main.go:294-326` |
| Thiếu FarmGate: lọc đơn đã đóng | Chỉ còn FarmNet | `services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go:75-80` |
| Thiếu FarmGate: lọc loại không có `sale` | Trả rỗng | `services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:77-81` |

## Làm

### Nhìn nguồn FarmGate bị tắt trên stack e2e

Stack e2e không đặt `FARMGATE_DB_*` (`integration/e2e/farmhub/docker-compose.yml:60-86`).

```lab
title: Đọc log khởi động của tc-services trong stack e2e
env: Đã xong [Dựng máy (2/3)](#l-lab-setup-e2e), Docker đang chạy, đứng ở gốc bản clone `tc-api`
1. Dựng stack nếu chưa chạy
$ make e2e-up
= Lệnh thoát không lỗi
2. Đọc log tc-services (`tc-api:Makefile:201-203`)
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml -f integration/e2e/farmhub/docker-compose.ci.yml logs tc-services
= Có dòng "FarmGate database not configured; FarmGate source disabled"
? Không thấy: thêm --since 1h (`services/tc-services/cmd/server/main.go:325`).
3. Tắt stack khi xong
$ make e2e-down
= Container dừng
```

```reveal
title: Trên stack này, ListOrders với sources = [farmgate] trả gì?
Rỗng, tổng 0, không lỗi (`services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go:82-87`).
```

### Trace bằng code

```reveal
title: 1. order_ids = ["831001", "farmgate:9001", "farmgat:7"]. Mỗi nguồn nhận gì?
FarmNet `831001`, FarmGate `9001`; `farmgat:7` không tới đâu (`services/tc-services/internal/order/domain/source_id.go:29-40`).
```

```reveal
title: 2. farmgatesg báo giá 60.000 USD, hoá đơn 58.500 USD, báo cáo USD. Hai số?
`amount_total_base` = 58.500, `cal_amount_total` = 58.500 vì hệ số 1 (`services/tc-services/internal/order/ports/grpc/converters.go:129-136`).
```

```reveal
title: 3. FarmGate đổi tên cột revenue_invoice_vnd. ListOrders thì sao?
SQL nguồn FarmGate vỡ, trả lỗi nội bộ; PR phải liệt kê mọi bên đọc (`arch:verification.md:87-92`).
```

## Kiểm tra

```quiz
? Đơn FarmGate trả về với ID nào?
- Số trần như Odoo
- UUID tc-services sinh
+ farmgate:<id> của đơn bán
! `services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:414`.

? Hai nguồn, page 2, limit 20. Mỗi nguồn hỏi mấy dòng?
- 20 dòng, từ 21 tới 40
+ 40 dòng đầu
- Mọi dòng khớp
! `services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go:124-138`.

? farmgatesg có amount_total_base = 10.000, báo cáo VND. cal_amount_total?
- 10.000, cột đã là VND
- 0, tỷ giá chỉ cho FarmNet
+ 260.000.000
! Gốc là USD (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:24-31`).

? DB FarmGate bảo trì lúc tc-services khởi động. AM thấy gì?
- Màn hình báo lỗi
+ Chỉ đơn FarmNet, không lỗi
- Đơn FarmGate từ bộ đệm
! `services/tc-services/cmd/server/main.go:294-326`.
```

## Đọc thêm

- `services/tc-services/internal/order/infrastructure/repository/composite_order_repository.go`: trước khi thêm nguồn thứ ba.
- `services/tc-services/internal/shared/reportfx/reportfx.go`: vì sao số USD khác kế toán.
