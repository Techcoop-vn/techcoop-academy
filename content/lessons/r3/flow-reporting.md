---
id: flow-reporting
title: Một con số qua từng lớp Data Vault tới Superset
level: theory
kind: flow
minutes: 11
roles: [data, odoo]
prereq: [svc-datawarehouse]
summary: Bản sâu của bài một con số đi từ Odoo lên dashboard. Đọc SQL từng lớp của một dòng sale order FarmNet tới chart "# SALE ORDERS", rồi một con số FarmGate (doanh thu xuất khẩu theo tháng) với company_export, tỷ giá và phần thay bằng hoá đơn điện tử Viettel. Thêm hàng đợi refresh_queued cho sửa đổi không đẩy write_date, và khoá chung để nối khách hàng, AM.
owner_team: data
verified: 2026-12-02
goals:
  - Đi theo một dòng sale_order FarmNet từ landing tới chart "# SALE ORDERS", nói tên model và điều kiện lọc ở từng lớp
  - Giải thích vì sao một sửa đổi không đẩy write_date vẫn tới được fact của FarmNet sáng hôm sau, còn hoá đơn FarmGate thì không
  - Tính total_before_tax_usd và total_before_tax_vnd của một hoá đơn theo company_export, và nói khi nào số tiền lấy từ Viettel thay vì FarmGate
  - Chọn đúng cột để nối khách hàng (tax_id_number) và AM (email) giữa hai bảng
sources:
  - dwh:warehouse-v2/dagster_wh/definitions.py
  - dwh:warehouse-v2/dlt_odoo/pipeline.py
  - dwh:warehouse-v2/dlt_odoo/sources.py
  - dwh:macros/refresh_queued.sql
  - dwh:models/l1_raw_stage/farmnet/stg_farmnet_sale_order.sql
  - dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_sale_invoice.sql
  - dwh:docs/key-conformance.md
---

## Khởi động

```reveal
title: Superset được đọc lớp nào của warehouse?
Chỉ `l4_data_report`; dataset chỉ nên là `SELECT * FROM <bảng l4>` (`dwh:README.md:40`, `dwh:CLAUDE.md:89-93`).
```

```reveal
title: Production đọc bảng Odoo "live" qua postgres_fdw không?
Không: tài liệu còn ghi vậy, nhưng code v2 chép bằng dlt và giữ 7 bảng `ext_*` thay mới mỗi chu kỳ; code thắng (`dwh:warehouse-v2/dlt_odoo/mirror.py:1-15`).
```

## Hiểu

### Một chu kỳ, từ db1 tới chart

```facts
title: Nhịp của warehouse
30 phút :: một chu kỳ
6 giờ :: landing đọc lùi
23:45 UTC :: landing_verify so hash
! 18:00–22:59 :: UTC, cửa sổ backup, không chạy
```

Nguồn: `dwh:warehouse-v2/dagster_wh/definitions.py:2373-2383`.

```seq
title: Dòng sale_order FarmNet trong một chu kỳ 30 phút
actors: dag=Dagster | db1=db1 farmnet_service | land=landing public | dbt=dbt (4 stage) | mart=l3 và l4 | ss=Superset
== Landing ==
dag -> db1: dlt đọc dòng có write_date mới @ dwh:warehouse-v2/dlt_odoo/pipeline.py:137-167 :: Cả dòng thành `to_jsonb(r)::text as content`.
db1 --> land: một dòng mỗi (id, write_date) @ dwh:warehouse-v2/dlt_odoo/pipeline.py:255-266 :: Con trỏ lùi 6 giờ; đọc lại không tạo bản trùng.
== dbt ==
dag -> dbt: stage raw_stage, rồi ba stage sau @ dwh:warehouse-v2/dagster_wh/definitions.py:1150-1165
dbt -> land: stg đọc theo mốc hoặc hàng đợi @ dwh:models/l1_raw_stage/farmnet/stg_farmnet_sale_order.sql:12-21
dbt -> mart: hub và sat ở l2 @ dwh:models/l2_raw_vault/sat/farmnet/sat_farmnet_sale_order.sql:92-102
dbt -> mart: fact lấy bản mới nhất, state = sale @ dwh:models/l3_data_mart/fact_table/fact_farmnet_sale_order.sql:89-90 :: Báo giá và đơn huỷ rơi khỏi đây.
dbt -> mart: l4 đếm number_order @ dwh:models/l4_data_report/8_farmnet_operation/v_farmnet_operation_summary.sql:29-30
dag -> dbt: gate: xanh thì xoá hàng đợi @ dwh:warehouse-v2/dagster_wh/definitions.py:1271-1278 :: Có node hỏng thì run đỏ ở đây.
== Đọc ==
ss -> mart: SELECT * FROM v_farmnet_operation_summary @ dwh:superset-assets/datasets/DB/2025_DBT_FARMNET_OPERATION_DASHBOARD_SUMMARY_183.yaml:8-9
mart --> ss: SUM(value) với name = number_order @ dwh:superset-assets/charts/2025_DBT_FARMNET_OPERATION_DASHBOARD__SALE_ORDERS_6753558b.yaml:55-67
```

### SQL của từng lớp

```layers
title: Một dòng sale_order qua bốn lớp
Landing (public) :: odoo_farmnet_sale_order ~ id, write_date, content jsonb
l1 raw stage :: stg_farmnet_sale_order ~ tách key JSON thành cột
l2 raw vault :: hub_farmnet_sale_order ~ h_id = md5(id) | sat_farmnet_sale_order ~ mỗi phiên bản một dòng
l3 data mart :: fact_farmnet_sale_order_1 ~ bản mới nhất mỗi h_id | fact_farmnet_sale_order ~ chỉ state = 'sale'
l4 data report :: v_farmnet_operation_summary ~ cặp name, value
```

```sql
where (write_date::timestamp(0) without time zone) >= (
    select coalesce(max(write_date::timestamp(0) without time zone), '2020-01-01'...) from {{ this }})
   or {{ refresh_queued('odoo_farmnet_sale_order', "id") }}

select distinct on (a.h_id) * from {{ref('sat_farmnet_sale_order')}} a
order by a.h_id ASC, a.write_date desc

select 'number_order' as name, count(distinct id) as value from {{ref('fact_farmnet_sale_order')}}
```

| Đoạn | Nguồn |
|---|---|
| l1 | `dwh:models/l1_raw_stage/farmnet/stg_farmnet_sale_order.sql:15-21` |
| l3 | `dwh:models/l3_data_mart/fact_table/fact_farmnet_sale_order_1.sql:15-19` |
| l4 | `dwh:models/l4_data_report/8_farmnet_operation/v_farmnet_operation_summary.sql:29-30` |

### Hai khái niệm mới

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| Hàng đợi `refresh_queued` | Dòng lệch hash vào `public.landing_refresh_queue`, chu kỳ sau lấy | `dwh:macros/refresh_queued.sql:1-30` |
| Khoá chung | Chưa khai báo; khách nối `tax_id_number`, AM nối email | `dwh:docs/key-conformance.md:5` |

| Bảng được `refresh_queued` cứu? | Bằng chứng |
|---|---|
| FarmNet `sale_order`: có, đã đăng ký `verify` | `dwh:warehouse-v2/dlt_odoo/sources.py:181-190` |
| FarmGate: `verify` không có hoá đơn | `dwh:warehouse-v2/dlt_odoo/sources.py:316-322` |
| stg hoá đơn FarmGate không có `refresh_queued` | `dwh:models/l1_raw_stage/farmgate/stg_sale_farmgate_sale_invoice.sql:12-21` |
| Bẫy: dòng muộn dưới mốc stg bị sót ở l1 | `dwh:warehouse-v2/README.md:102-109` |

### Một con số FarmGate: doanh thu xuất khẩu tháng này

| Lớp | Model | Làm gì |
|---|---|---|
| Odoo | `farmdigital_sales.invoice` | `services/farmgate/salefarmgate/farmdigital_sales/models/invoice.py:23` |
| l1 | `stg_sale_farmgate_sale_invoice` | Tách `invoice_value`, `to_currency_vnd`, `company_export` |
| l3 dim | `dim_sale_farmgate_sale_invoice` | Chỉ `status = 'done'`, bỏ FARMGATE PTE (`dwh:models/l3_data_mart/dim_table/farmgate/dim_sale_farmgate_sale_invoice.sql:76`) |
| l3 b_ | `b_sale_farmgate_sale_invoice` | Quy VND, USD; từ 2025-01-01 ưu tiên số Viettel (`dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_sale_invoice.sql:121-129`) |
| l3 b_ | `b_sale_farmgate_sale_invoice_cog` | Thêm giá vốn, gắn AM theo email (`dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_sale_invoice_cog.sql:11-22`) |
| l4 | `v_sale_farmgate_customer_detail_mtd` | Tháng của `now()` lúc build, cộng theo khách (`dwh:models/l4_data_report/14_export/mtd/v_sale_farmgate_customer_detail_mtd.sql:7-31`) |

| `company_export` | `to_currency_vnd` nghĩa là | Bằng chứng |
|---|---|---|
| `farmgatevn`, `farmnetvn` | Tỷ giá sang VND | `services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:397-404` |
| `farmgatesg` (ghi sổ USD) | Tỷ giá sang USD, dù tên nói VND | `services/farmgate/salefarmgate/farmdigital_sales/models/invoice.py:218-225` |

```sql
case when a.company_export = 'farmgatesg'
     then a.invoice_value * a.to_currency_vnd * d.exchange_rate_default
     else a.invoice_value * a.to_currency_vnd end as total_before_tax_vnd,
case when a.company_export = 'farmgatesg' then a.invoice_value * a.to_currency_vnd
     when a.company_export != 'farmgatesg' and a.currency_code in ('USD') then invoice_value
     else (a.invoice_value * a.to_currency_vnd) / d.exchange_rate_default end as total_before_tax_usd
```

| Luật doanh thu | Bằng chứng |
|---|---|
| `d.exchange_rate_default`: tỷ giá mặc định năm hoá đơn | `dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_sale_invoice.sql:76` |
| Không trộn ERP, Viettel, NetSuite; CI báo lỗi | `dwh:scripts/check_revenue_basis.py:1-39` |
| Doanh thu kế hoạch so thực tế là số CFO | `dwh:docs/metrics.md:523-527` |

## Làm

### Bài 1: Từ chart xuống source

Mở chart SALE ORDERS ở `superset-assets/charts/`, theo `ref()` tới `source()`. Ghi năm model và điều kiện lọc.

```reveal
title: Đáp án bài 1
Dataset 183 → `v_farmnet_operation_summary` → `fact_farmnet_sale_order` → `fact_farmnet_sale_order_1` → `sat_farmnet_sale_order` → `stg_farmnet_sale_order`, lọc `WHERE state = 'sale'` (`dwh:models/l3_data_mart/fact_table/fact_farmnet_sale_order.sql:90`).
```

### Bài 2: Sửa không đẩy write_date

15:00 thứ Hai, Odoo đổi `account_manager_id` một sale order FarmNet; ai đó sửa `invoice_value` hoá đơn FarmGate bằng SQL. Không đổi `write_date`; khi nào tới l3?

```reveal
title: Đáp án bài 2
| Thay đổi | Tới l3 | Vì sao |
|---|---|---|
| Sale order FarmNet | Khoảng 07:10 sáng thứ Ba | `landing_verify` 06:45, chu kỳ 07:00 (`dwh:warehouse-v2/dagster_wh/definitions.py:2399-2410`) |
| Hoá đơn FarmGate | Không bao giờ tự tới | Không trong `verify` (`dwh:warehouse-v2/dlt_odoo/sources.py:316-322`) |

Sửa bằng SQL phải đẩy `write_date` (`arch:verification.md:104`).
```

### Bài 3: Ba hoá đơn, hai đồng tiền

Số minh hoạ, tỷ giá năm giả sử 25.000. Tính `total_before_tax_usd` và `total_before_tax_vnd`:

| Hoá đơn | company_export | currency_code | invoice_value | to_currency_vnd |
|---|---|---|---|---|
| A | farmgatesg | USD | 100.000 | 1 |
| B | farmgatevn | USD | 100.000 | 25.400 |
| C | farmgatevn | VND | 2.500.000.000 | 1 |

```reveal
title: Đáp án bài 3
| Hoá đơn | total_before_tax_usd | total_before_tax_vnd |
|---|---|---|
| A | 100.000 × 1 = 100.000 | 100.000 × 1 × 25.000 = 2.500.000.000 |
| B | 100.000 (USD giữ nguyên) | 100.000 × 25.400 = 2.540.000.000 |
| C | 2.500.000.000 / 25.000 = 100.000 | 2.500.000.000 × 1 = 2.500.000.000 |

`_usd` và `_vnd` là cùng một khoản, không bao giờ cộng hai cột (`dwh:docs/metrics.md:516-519`).
```

### Bài 4: Nối hai bảng

Ghép doanh thu xuất khẩu với số đơn nội địa. Nối khách và AM bằng cột nào?

```reveal
title: Đáp án bài 4
| Nối | Cột | Bằng chứng |
|---|---|---|
| Khách FarmGate | `buyer_tax_code` = `tax_id_number`; `'0'` là trống | `dwh:models/l3_data_mart/schema.yml:1566-1568` |
| AM | `am_email`; tên AM từng trùng | `dwh:docs/key-conformance.md:17` |

Không nối hai bảng l4 đã cộng sẵn; dựa trên l3 (`dwh:docs/metrics.md:22-25`).
```

## Kiểm tra

```quiz
? Đơn FarmNet rời trạng thái "sale". "# SALE ORDERS" chu kỳ sau?
- Không đổi, hub không xoá id
+ Giảm một, fact lọc bản mới nhất
- Giảm một, sau landing_verify đêm
! Fact chọn bản mới nhất rồi lọc (`dwh:models/l3_data_mart/fact_table/fact_farmnet_sale_order.sql:89-90`).

? Hoá đơn farmgatesg: invoice_value 50.000, to_currency_vnd 1. USD?
+ 50.000, pháp nhân SG ghi sổ USD
- 2, chia 50.000 cho tỷ giá năm
- 50.000 chia tỷ giá năm
! Với `farmgatesg`, `to_currency_vnd` là tỷ giá sang USD (`dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_sale_invoice.sql:30-31`).

? Đếm số khách xuất khẩu tháng này theo cột nào?
- customer_name, l4 đã viết hoa
- am_email, mỗi khách một AM
+ buyer_tax_code, tức tax_id_number
! Đếm `tax_id_number`, không bao giờ đếm tên (`dwh:docs/metrics.md:416-431`).

? Chart _mtd trống trơn sáng ngày 1. Lỗi ở đâu?
- Superset cache kết quả tháng trước
+ Không lỗi; lọc theo tháng của now()
- Đang trong cửa sổ backup
! `_mtd` lấy từ đầu tháng của `now()` khi build (`dwh:models/l4_data_report/14_export/mtd/v_sale_farmgate_customer_detail_mtd.sql:14`).
```

## Đọc thêm

- `dwh:warehouse-v2/README.md:222-262`: `landing_verify` và hàng đợi.
- `dwh:docs/metrics.md:505-541`: doanh thu xuất khẩu và doanh thu CFO.
- `dwh:docs/key-conformance.md`: khoá khách, vùng, AM.
