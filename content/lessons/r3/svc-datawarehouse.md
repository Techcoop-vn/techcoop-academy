---
id: svc-datawarehouse
title: "Data warehouse: từ database sản phẩm tới báo cáo"
level: theory
kind: concept
minutes: 10
roles: [data, pm, qa, odoo, backend]
prereq: [flow-number-story, data-ownership]
summary: Warehouse-v2 gồm những mảnh nào (dlt, mirror, dbt, Dagster, Superset, Delta export sang Databricks), hợp đồng giữa bốn lớp l1 tới l4, chỗ đặt định nghĩa và khoá chung, cách một thay đổi lên production bằng tag, và hai luật giữ warehouse đúng chỗ.
owner_team: data
verified: 2026-12-02
goals:
  - Kể được mỗi mảnh runtime của warehouse-v2 làm gì và tìm được code của nó trong repo datawarehouse
  - Từ tên một bảng, nói được nó ở lớp nào, được đọc gì và nên dùng làm nền phân tích hay không
  - Nói được định nghĩa chỉ số và khoá khách hàng chung nằm ở đâu, và chỗ nào chưa được thống nhất
  - Kể các bước từ PR đã merge tới con số mới trên dashboard, và việc gì một merge không làm
  - Trước khi đổi tên, đổi nghĩa một cột ở FarmNet, FarmGate hay FarmLink, tìm được model warehouse nào đọc nó
sources:
  - dwh:README.md
  - dwh:CLAUDE.md
  - dwh:warehouse-v2/README.md
  - dwh:warehouse-v2/RELEASE.md
  - dwh:docs/key-conformance.md
  - arch:services/datawarehouse.md
---

## Khởi động

```reveal
title: Lớp nào đặt định nghĩa của một con số?
Mart (l3): "# SALE ORDERS" chỉ đếm `state = 'sale'` ở fact đơn bán (`dwh:models/l3_data_mart/fact_table/fact_farmnet_sale_order.sql:89-90`).
```

```reveal
title: Warehouse được đọc database hệ thống khác không?
Được, chỉ đọc, chỉ để báo cáo; vận hành không được phụ thuộc warehouse (`arch:principles.md:38-40`).
```

## Hiểu

### Các mảnh của warehouse-v2

| Warehouse là gì | Bằng chứng |
|---|---|
| Repo `datawarehouse`: Superset, dbt, dashboard YAML, `warehouse-v2` | `dwh:README.md:3-4` |
| Production: máy ảo Azure `warehouse`; không dev, preprod | `dwh:README.md:9`, `dwh:dev/README.md:96-98` |

```layers
title: Warehouse-v2 từ nguồn tới người đọc
Nguồn :: db1 ~ Odoo, backend FarmHub | NetSuite ~ sổ kế toán | Viettel S-Invoice ~ hoá đơn điện tử | Frappe HRMS, Google Sheets
Nạp :: dlt ~ landing JSON | Mirror ext_* ~ bảy bảng chép nguyên | frozen ~ không ai dựng lại
Biến đổi :: dbt ~ bốn lớp l1 tới l4
Điều phối :: Dagster ~ chu kỳ 30 phút
Phục vụ :: Superset ~ chỉ đọc l4 | Delta export ~ l3 sang Databricks
```

| Mảnh | Làm gì | Code |
|---|---|---|
| dlt | Dòng đã đổi thành JSON trong `public.<tên>` | `dwh:warehouse-v2/README.md:84-100` |
| Mirror `ext_*` | Bảy bảng chép nguyên mỗi chu kỳ | `dwh:warehouse-v2/dlt_odoo/mirror.py:47-53` |
| dbt | Image chạy đúng commit đã phát hành | `dwh:warehouse-v2/README.md:616-619` |
| Dagster | Bỏ 60 model `tag:monthly_report` | `dwh:selectors.yml:9-18` |
| Superset | Dashboard là code trong `superset-assets/` | `dwh:superset-assets/README.md:1-8` |
| Delta export | 220 mart l3 lên catalog `techcoop_v2` | `dwh:warehouse-v2/README.md:1083-1095` |

> [!trap] postgres_fdw là cơ chế cũ, tài liệu còn ghi; v2 nạp bằng dlt (`dwh:warehouse-v2/dlt_odoo/mirror.py:1-15`). Tin code.

### Khái niệm 1: hợp đồng giữa các lớp

| Tiền tố | Lớp | Nền phân tích? |
|---|---|---|
| `stg_` | l1 raw stage | Không, còn mọi phiên bản |
| `hub_`, `link_`, `sat_` | l2 raw vault | Không, phải ghép |
| `dim_`, `fact_`, `b_` | l3 data mart | **Có** |
| `v_` | l4 data report | Không: gộp sẵn, không khai độ hạt |

| Luật lớp | Bằng chứng |
|---|---|
| Mỗi lớp chỉ đọc lớp ngay dưới | `dwh:CLAUDE.md:77-78` |
| Superset chỉ đọc l4, `SELECT * FROM <bảng l4>` | `dwh:CLAUDE.md:86-90` |
| Ghép hai bảng l4 là đếm trùng không báo | `dwh:docs/glossary.md:1607-1615` |
| Đổi tên l4 không `make dev-repoint` là dashboard vỡ | `dwh:CLAUDE.md:64-65` |

### Khái niệm 2: một tên, một nghĩa

| Tài liệu | Giữ gì | Bằng chứng |
|---|---|---|
| `dwh:docs/metrics.md` | Mỗi chỉ số một định nghĩa ([Từ điển chỉ số](#l-ref-metrics-dictionary)) | `dwh:docs/metrics.md:3-4` |
| `dwh:docs/key-conformance.md` | **Chưa có** khoá chung, mới đề xuất | `dwh:docs/key-conformance.md:3-5` |
| CI `revenue_basis` | Nguồn model cùng một cơ sở | `dwh:scripts/check_revenue_basis.py:4-12` |

| Khái niệm | Khoá đề xuất | Đừng dùng | Nguồn |
|---|---|---|---|
| Khách hàng | `tax_id_number` | `customer_name`, `customer_id` | `dwh:docs/key-conformance.md:544` |
| AM | `am_email` | `am_name`: trùng tên | `dwh:docs/key-conformance.md:545` |
| "Vùng" | `level_2_name`, `region`, `bu` | gộp thành một | `dwh:docs/key-conformance.md:546-548` |

### Khái niệm 3: lên production bằng tag

```seq
title: Một sửa đổi model đi tới dashboard
actors: dev=Bạn | gh=GitHub main | buzz=Buzz | ci=Jenkins | vm=VM warehouse
dev -> gh: merge PR @ dwh:warehouse-v2/RELEASE.md:3-4 :: Merge không đổi gì trên VM.
dev -> buzz: deploy dbt patch @ dwh:warehouse-v2/RELEASE.md:141 :: Người phát hành trả lời confirm.
buzz ->> ci: tag v2-dbt/vX.Y.Z :: Chỉ GitHub App của Buzz tạo tag.
ci -> vm: dừng lịch, ghim image, deploy @ dwh:warehouse-v2/README.md:23-28 :: Postgres không bao giờ khởi động lại (`dwh:warehouse-v2/RELEASE.md:65`).
note vm: Chu kỳ 30 phút kế tiếp dựng model mới
```

| Điều cần nhớ | Nguồn |
|---|---|
| Bốn thành phần: dlt, dbt, superset, databricks | `dwh:warehouse-v2/RELEASE.md:5-10` |
| Rollback không gỡ dữ liệu bản lỗi đã ghi | `dwh:warehouse-v2/RELEASE.md:153` |
| Đổi incremental không viết lại dòng cũ | `dwh:warehouse-v2/README.md:927-960` |
| Không chạy dbt vào production từ máy mình | `dwh:CLAUDE.md:40-41` |

### Hai luật giữ warehouse đúng chỗ

| Luật | Bằng chứng |
|---|---|
| Không việc vận hành nào phụ thuộc warehouse | `arch:principles.md:38-40` |
| Số warehouse lệch số ứng dụng là lỗi; PR nêu model nào đọc | `arch:system-map.md:72`, `arch:verification.md:87-92` |

## Làm

```reveal
title: 1. b_sale_farmgate_sale_invoice_cog ở lớp nào? Ghép với bảng v_ được không?
l3, một dòng một hoá đơn; không ghép với l4 vì đếm trùng (`dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_sale_invoice_cog.sql`).
```

```reveal
title: 2. Dataset FARMNET_OPERATION_DASHBOARD_SUMMARY_183 đọc bảng nào?
`v_farmnet_operation_summary` ở `public_l4_data_report` (`dwh:superset-assets/datasets/DB/2025_DBT_FARMNET_OPERATION_DASHBOARD_SUMMARY_183.yaml:8-9`).
```

```reveal
title: 3. PR sửa model l3 merge 10:00 thứ Ba. Lúc nào dashboard đổi?
Chưa lúc nào, tới khi có người `deploy dbt patch` trong Buzz và confirm; chu kỳ kế tiếp sau deploy mới dựng.
```

```reveal
title: 4. Đổi tên cột invoice_value của farmdigital_sales.invoice. Kiểm gì ở warehouse?
`grep -rln invoice_value models/` ra 10 file; đổi tên thì doanh thu tụt về 0 lặng lẽ (`dwh:models/l1_raw_stage/farmgate/stg_sale_farmgate_sale_invoice.sql:31`).
```

```reveal
title: 5. QA sửa tay chart "Total AR" trên report.techcoop.vn. Chuyện gì xảy ra?
Lần `deploy superset patch` kế tiếp ghi đè; đi đường `make dev-export`, PR, deploy (`dwh:superset-assets/README.md:5-8`).
```

## Kiểm tra

```quiz
? FarmNet, FarmGate vào warehouse-v2 bằng cách nào?
- postgres_fdw đọc trực tiếp Odoo
- Sự kiện Service Bus khi đơn đổi
+ dlt chép dòng đổi, cộng bảy bảng ext_*
! postgres_fdw là cơ chế warehouse cũ.

? PR dbt vừa merge vào main. Production đổi gì?
+ Chưa gì, tới khi phát hành tag qua Buzz
- Jenkins tự deploy trong 30 phút
- Dagster đọc code mới từ main
! `deploy dbt patch` rồi confirm tạo tag `v2-dbt/vX.Y.Z`.

? Job nhắc nợ muốn đọc thẳng mart quá hạn. Được không?
- Được, nếu chạy sau mỗi chu kỳ
- Được, vì số phải khớp ứng dụng
+ Không, vận hành không dựa vào warehouse
! Nhắc nợ lấy từ hệ thống sở hữu khoản vay.

? Ghép hai bảng v_ theo customer. Rủi ro chính?
- Superset từ chối SQL dài
+ Đếm trùng, l4 không khai độ hạt
- Lộ tên khách
! l4 đã gộp sẵn; làm trên l3.
```

## Đọc thêm

- `dwh:CLAUDE.md`: luật model và Superset, trước PR đầu.
- `dwh:warehouse-v2/README.md`: production chạy thế nào.
- `dwh:docs/key-conformance.md`: vì sao chưa có khoá chung.
