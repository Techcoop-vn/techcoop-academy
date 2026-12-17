---
id: db-layout-ownership
title: "Một Postgres, ba schema, ai được ghi đâu"
level: theory
kind: concept
minutes: 7
roles: [backend, odoo, data, qa]
prereq: [svc-tc-services, data-ownership]
summary: Bảng Odoo của FarmNet, schema dataservice của tc-services và schema farmhub nằm chung một database; search_path nối chúng; FarmGate là database riêng, tc-services đọc qua pool chỉ đọc. Đọc thẳng bảng Odoo nghĩa là tên cột và giá trị trạng thái là contract.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Vẽ lại database chung với ba schema, chủ của từng schema và công cụ migration của nó
  - Giải thích search_path dataservice,farmhub,public quyết một tên bảng không ghi schema đi về đâu
  - Với một thay đổi giá trị trạng thái ở Odoo, chỉ ra ai đọc giá trị đó và vì sao CI không bắt được
sources:
  - services/tc-services/internal/shared/config/config.go
  - services/tc-services/internal/order/infrastructure/repository/order_repository.go
  - services/tc-services/internal/disbursement/repository/disbursement_repository.go
  - services/farmhub/compose-release.yml
---

## Khởi động

```reveal
title: Hệ thống nào được đọc thẳng database hệ thống khác?
tc-services đọc FarmGate chỉ đọc; warehouse đọc để báo cáo (`arch:system-map.md:122-124`).
```

```reveal
title: SQL nguồn FarmNet của ListOrders bắt đầu FROM gì?
`FROM public.sale_order s` (`services/tc-services/internal/order/infrastructure/repository/order_repository.go:208-216`).
```

## Hiểu

Bản đồ chỉ nói tc-services đọc FarmGate, nhưng code đọc cả bảng FarmNet: hai bên chung một database.

```tree
title: Database dùng chung và database FarmGate
Postgres server | một server cho hai database (services/tc-services/.env.example)
  Database của FarmNet | Odoo FarmNet sở hữu (arch:services/farmnet.md)
    public | bảng Odoo: sale_order, sale_disbursement...
    dataservice | tc-services: khách, tín dụng, outbox
    farmhub | FarmHub: chat, vai trò, processed_events
  Database salefarmgate | Odoo FarmGate sở hữu
    public | farmdigital_*, crm_lead; tc-services chỉ đọc
```

```map
focus: db, tc-services, farmnet, farmhub, farmgate
caption: Ba ứng dụng ghi vào cùng một database; tc-services đọc thêm database FarmGate
```

| Schema | Ai ghi | Migration | Bằng chứng |
|---|---|---|---|
| `public` FarmNet | Odoo FarmNet | Upgrade module | `services/farmnet/docs/conventions.md:146` |
| `dataservice` | tc-services | golang-migrate | `services/tc-services/Makefile:19-20` |
| `farmhub` | FarmHub | golang-migrate | `services/farmhub/compose-release.yml:264-269` |
| `public` salefarmgate | Odoo FarmGate | Upgrade module | `services/tc-services/.env.example:22-40` |

### 1. search_path quyết một tên bảng đi về đâu

| Ý | Luật | Bằng chứng |
|---|---|---|
| `search_path` | Mặc định `dataservice,farmhub,public` | `services/tc-services/internal/shared/config/config.go:216` |
| Tên bảng trần | Tìm lần lượt ba schema | `services/tc-services/internal/order/infrastructure/repository/order_repository.go:208-216` |
| Schema chưa có | Postgres bỏ qua | `services/tc-services/internal/shared/config/config.go:416-421` |
| Migrator | Chỉ một schema (`MIGRATE_DB_SCHEMA`) | `services/farmhub/Makefile:164-167` |

### 2. FarmGate là database khác, pool chỉ đọc

| Ý | Luật | Bằng chứng |
|---|---|---|
| `FARMGATE_DB_*` | Pool thứ hai, cùng server | `services/tc-services/.env.example:22-40` |
| Chế độ | `default_transaction_read_only=on`, có timeout | `services/tc-services/internal/shared/config/config.go:397-406` |
| Hỏng lúc khởi động | Chỉ log, đơn chỉ còn FarmNet | `services/tc-services/cmd/server/main.go:294-313` |

### 3. Đọc thẳng bảng thì bảng là contract

| Đọc `public.sale_disbursement` | Lọc `state` viết cứng | Bằng chứng |
|---|---|---|
| tc-services | `ARRAY['confirmed','approve','disbursed','paid']` | `services/tc-services/internal/disbursement/repository/disbursement_repository.go:618-637` |
| Warehouse | y như vậy | `dwh:models/l3_data_mart/business_logic/farmnet/b_farmnet_bill_supplier_disbursement.sql:34` |

> [!rule] Không có proto cho bảng Odoo: trước khi đổi tên cột, key Selection hay nghĩa một key, grep trong `services/tc-services/` và `datawarehouse`, báo chủ như đổi contract.

## Làm

### FarmNet đổi một giá trị sale_disbursement.state; ai vỡ và test nào bắt được?

PR FarmNet đổi key `approve` thành `approved`, có migration dữ liệu cũ (`services/farmnet/src/farmnet_sale_order/constants.py:9-20`).

```reveal
title: 1. Phía FarmNet có xanh không?
Có thể: FarmNet đọc key qua hằng số, không gì báo bên ngoài cũng đọc key này.
```

```reveal
title: 2. tc-services sai ra sao?
Dòng `approved` lặng lẽ rơi khỏi tổng, số nhỏ đi, không lỗi (`services/tc-services/internal/disbursement/repository/disbursement_repository.go:618-658`).
```

```reveal
title: 3. Test nào bắt được?
| Lưới | Vì sao trượt | Bằng chứng |
|---|---|---|
| CI tc-services | Chỉ bật bộ FarmNet | `tc-api:scripts/ci/detect-changes.sh:303-305` |
| Test tc-services | Stub tự chèn `"disbursed"` | `services/tc-services/internal/disbursement/repository/disbursement_repository_test.go:111` |
| Người review | Chốt chặn duy nhất | |
```

```reveal
title: 4. Đổi thế nào cho an toàn?
SQL nhận cả key cũ lẫn mới, triển khai người đọc trước rồi mới đổi dữ liệu ([Đổi contract](#l-adv-contracts)).
```

## Kiểm tra

```quiz
? SQL tc-services viết FROM collection_cases, không schema. Tìm ở đâu?
- Chỉ trong public
+ Lần lượt dataservice, farmhub, public
- Trong salefarmgate, pool thứ hai
! `services/tc-services/internal/shared/config/config.go:216`.

? tc-services chạy UPDATE trên pool FarmGate thì sao?
- Chạy được, user có quyền
+ Postgres từ chối, kết nối chỉ đọc
- Hoãn tới khi FarmGate đồng bộ
! `default_transaction_read_only=on` (`services/tc-services/internal/shared/config/config.go:433-435`).

? Migration tc-services chạy vào schema nào?
+ dataservice
- Cả ba schema search_path
- public của FarmNet
! `MIGRATE_DB_SCHEMA` mặc định `dataservice` (`services/tc-services/Makefile:19-20`).

? FarmNet đổi tên cột contract_effective_date. Chỗ nào báo lỗi trước?
- CI tc-services trong PR FarmNet
- buf breaking của order.v1
+ SQL tc-services lúc chạy thật
! `services/tc-services/internal/order/infrastructure/repository/order_repository.go:276`.
```

## Đọc thêm

- `services/tc-services/internal/shared/config/config.go`: search_path, pool chỉ đọc.
- `services/tc-services/internal/disbursement/repository/disbursement_repository.go`: key trạng thái là contract.
