---
id: adv-data-consumers
title: Dữ liệu đã lưu có người đọc mà bạn không thấy
level: advanced
kind: concept
minutes: 8
roles: [backend, odoo, data, qa]
prereq: [svc-datawarehouse, adv-cross-service-change]
summary: Đổi tên, di chuyển hay đổi nghĩa một cột Odoo làm vỡ những bên đọc thẳng database mà không qua API nào. Ba bước tìm - repository SQL của tc-services, model warehouse, rồi job đồng bộ và client phía sau - trên một ví dụ thật là cột bill_of_lading của farmdigital_stock_move. Vỡ ồn và vỡ lặng, vì sao pgtest vẫn xanh, và vì sao backfill bằng SQL phải đẩy write_date.
owner_team: data
verified: 2026-12-02
goals:
  - Kể ba nhóm người đọc một bảng Odoo ngoài Odoo, và cách mỗi nhóm vỡ khi một cột đổi tên
  - Tìm người đọc một cột bằng ba lượt grep trong tc-api và datawarehouse, và ghi phần chưa tìm được là lỗ hổng
  - Giải thích vì sao pgtest của repository tc-services vẫn xanh khi FarmGate đã đổi tên cột
  - Viết một backfill SQL mà warehouse thấy được, và nói vì sao bản không đẩy write_date bị bỏ qua
sources:
  - arch:verification.md
  - arch:system-map.md
  - services/tc-services/internal/order/infrastructure/repository/farmgate_order_sync_repository.go
  - services/tc-services/internal/order/infrastructure/repository/testdata/farmgate_stubs.sql
  - dwh:warehouse-v2/dlt_odoo/sources.py
  - services/farmgate/CLAUDE.md
---

## Khởi động

```reveal
title: Đổi nghĩa một cột đã lưu. Tìm người đọc ở đâu?
Warehouse, báo cáo, job đồng bộ, client mobile, đối tác; repo chưa tìm được là lỗ hổng (`arch:verification.md:87-92`).
```

## Hiểu

Với bên đọc thẳng database, tên bảng và tên cột chính là contract. Chỉ tc-services và warehouse (chỉ-đọc) được đọc thẳng (`arch:system-map.md:122-124`).

```tour
title: Ai đọc cột bill_of_lading của một lô giao hàng FarmGate
1. farmgate > db : FarmGate lưu lô trong farmdigital_stock_move @ services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/stock_move/logistics_fields.py:263 :: bill_of_lading là số vận đơn.
2. db > tc-services : tc-services đọc cột bằng SQL viết tay @ services/tc-services/internal/order/infrastructure/repository/farmgate_order_sync_repository.go:130-148 :: Cho RPC GetOrderLogistics.
3. tc-services > cerify : Cerify gọi GetOrderLogistics @ services/cerify/internal/modules/farmgatesync/application/orders.go:238 :: Cách bảng hai bước, không chạm SQL.
4. db > dwh : Warehouse chép cả dòng thành JSON mỗi 30 phút @ dwh:warehouse-v2/dlt_odoo/sources.py:253-293 :: stg tách key thành cột.
```

| Người đọc | Cột đổi tên thì | Bằng chứng |
|---|---|---|
| Repository tc-services | Vỡ ồn ở production; pgtest vẫn xanh | `services/tc-services/internal/order/infrastructure/repository/farmgate_order_sync_repository.go:134`, `services/tc-services/internal/order/infrastructure/repository/testdata/farmgate_stubs.sql:1-4` |
| stg warehouse | Vỡ lặng: `->>` trả NULL | `dwh:macros/json_fields.sql:8-12` |
| 7 bảng `ext_*` | Model dbt lỗi, cảnh báo Slack | `dwh:warehouse-v2/dlt_odoo/mirror.py:12-15` |
| Bên đọc tăng dần | Không thấy SQL không đẩy `write_date` | `arch:verification.md:104` |

| Bước tìm | Tìm ở đâu | Bằng chứng |
|---|---|---|
| 1. SQL tc-services | order, orderrisk, `testdata/*.sql` | `services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:43` |
| 2. Model warehouse | `models/`, `archived-models/`, `superset-assets/` | `dwh:CLAUDE.md:66-68` |
| 3. Job, client | Cerify, FarmHub, anchor-server, app mobile | `arch:verification.md:79-85` |

| Luật | Bằng chứng |
|---|---|
| Thêm cột, backfill, chuyển người đọc, phát hành, bỏ cột cũ | `services/farmgate/CLAUDE.md:105-108` |
| Backfill bằng SQL phải đẩy `write_date` | `arch:verification.md:104` |
| Số warehouse lệch số ứng dụng là lỗi | `arch:system-map.md:72` |

## Làm

### Bài 1: Tìm người đọc

Đổi `bill_of_lading` thành `bl_number`. Chạy ở gốc `tc-api`:

```bash
grep -rn "farmdigital_stock_move" services/tc-services
grep -rn "bill_of_lading" services/tc-services
grep -rln "GetOrderLogistics" services --include='*.go' | grep -v '_test.go'
```

Chạy ở gốc `datawarehouse`:

```bash
grep -n "farmdigital_stock_move" warehouse-v2/dlt_odoo/sources.py
grep -rln "bill_of_lading" models archived-models superset-assets
```

Điền bảng: người đọc, file, thấy gì, sửa gì.

```reveal
title: Đáp án
| Người đọc | File | Thấy gì | Sửa gì |
|---|---|---|---|
| Đồng bộ đơn tc-services | `services/tc-services/internal/order/infrastructure/repository/farmgate_order_sync_repository.go:134` | "column does not exist" | Đổi tên cột trong SQL |
| pgtest | `services/tc-services/internal/order/infrastructure/repository/testdata/farmgate_order_stubs.sql:18` | Vẫn xanh | Đổi bảng giả cùng PR |
| Cerify | `services/cerify/internal/infrastructure/tcservices/farmgate_order_logistics.go:28` | Đồng bộ hỏng | Kiểm sau deploy |
| stg, sat | `dwh:models/l1_raw_stage/farmgate/stg_sale_farmgate_stock_move.sql:31` | Cột cũ NULL | Thêm key mới ở stg |
| l3, l4, Superset | không có kết quả | Không đọc | Ghi "đã tìm, không có" |

Lỗ hổng: repo app mobile, repo chưa mở, client ngoài gọi API web.
```

### Bài 2: Backfill

Post-migration chạy `UPDATE farmdigital_stock_move SET bl_number = bill_of_lading WHERE bl_number IS NULL`. Sáng hôm sau warehouse có `bl_number` cho lô cũ không?

```reveal
title: Đáp án bài 2
Không, vì `write_date` không đổi và bảng không có trong kiểm ban đêm; đặt `write_date = now()` cùng câu (`dwh:warehouse-v2/dlt_odoo/sources.py:316-322`, `arch:verification.md:104`).
```

## Kiểm tra

```quiz
? FarmGate đổi tên cột. Vì sao pgtest tc-services vẫn xanh?
- Dùng dump FarmGate cũ ghim trong CI
+ Bảng FarmGate là SQL viết tay, còn cột cũ
- Chỉ kiểm schema dataservice, không kiểm Odoo
! Bảng giả phải tự giữ khớp preprod (`services/tc-services/internal/order/infrastructure/repository/testdata/farmgate_stubs.sql:1-4`).

? Đổi tên bill_of_lading. stg_sale_farmgate_stock_move ra sao?
- Build lỗi vì landing mất cột
- Không đổi vì landing tự đổi tên
+ Build xanh, cột cũ thành NULL
! Key không có thì `->>` trả NULL (`dwh:macros/json_fields.sql:8-12`).

? Backfill 2.000 dòng bằng UPDATE, không đụng write_date. Warehouse?
- Chu kỳ 30 phút kế chép lại hết
+ Giữ bản cũ, lệch với ứng dụng
- Kiểm ban đêm luôn chép lại
! Kiểm ban đêm chỉ chạy cho bảng đã đăng ký (`dwh:warehouse-v2/dlt_odoo/sources.py:312-322`).

? Đổi tên field có người đọc ở tc-services. Thứ tự nào đúng?
- Đổi tên, sửa tc-services, phát hành cùng lúc
- Sửa tc-services đọc cột mới trước, rồi đổi tên
+ Thêm cột, backfill, chuyển người đọc, bỏ cột cũ
! Không đổi tên field trong release ngừng dùng nó (`services/farmgate/CLAUDE.md:105-108`).
```

## Đọc thêm

- `arch:verification.md:79-104`: tìm consumer và luật backfill.
- `services/tc-services/internal/order/infrastructure/repository/testdata/farmgate_stubs.sql`: cột FarmGate mà tc-services phụ thuộc.
- `dwh:warehouse-v2/README.md:222-262`: cách warehouse tìm dòng sửa lặng.
