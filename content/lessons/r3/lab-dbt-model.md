---
id: lab-dbt-model
title: Thêm một model dbt và đối chiếu số
level: practice
kind: lab
minutes: 45
roles: [data]
prereq: [flow-reporting, data-access-and-handling]
summary: Luồng dev thật của warehouse trên máy bạn - make setup, make dev-pull lấy bản chụp đêm qua, thêm một model l4 doanh thu FarmGate theo pháp nhân, make dev-build, make dev-diff so với production, đối chiếu tổng qua các lớp, thêm một cột vào model có sẵn, rồi make dev-clean. Là tiêu chí ngày 30 của Data.
owner_team: data
verified: 2026-12-02
goals:
  - Dựng warehouse local bằng make setup và make dev-pull, và nói được ba database trong đó dùng để làm gì
  - Thêm một model l4 đúng lớp, đúng tên, có mô tả từng cột và test dbt, build được bằng make dev-build
  - Đọc kết quả make dev-diff cho một model mới và cho một model có sẵn vừa thêm cột
  - Đối chiếu tổng của model mới với bảng l4 dashboard đang đọc và với l3, giải thích mọi chênh lệch bằng một điều kiện lọc
  - Xoá sạch dữ liệu production khỏi máy bằng make dev-clean
sources:
  - dwh:Makefile
  - dwh:dev/README.md
  - dwh:dev/dev.sh
  - dwh:CLAUDE.md
  - dwh:REVIEW.md
  - dwh:warehouse-v2/RELEASE.md
---

> [!rule] Chỉ làm lab sau khi ký nhận luật ở [Dữ liệu warehouse](#l-data-access-and-handling)
> Bản chụp có dữ liệu cá nhân (`dwh:dev/README.md:184-192`).

## Khởi động

```reveal
title: Superset đọc lớp nào, logic mới nằm ở đâu?
Chỉ `l4_data_report`; logic mới là model l4 mới, dataset giữ `SELECT * FROM <bảng l4>` (`dwh:CLAUDE.md:89-93`).
```

```reveal
title: Được chạy dbt vào warehouse production để thử nhanh không?
Không: profile ở `dev/` chỉ có target `dev` (`dwh:CLAUDE.md:19-21`).
```

## Hiểu

Không có dev chung, không preprod: tự kiểm số trên máy mình (`dwh:dev/README.md:96-98`).

```seq
title: Vòng làm việc hằng ngày với một model
actors: you=Bạn | mk=Makefile | blob=Blob bản chụp | snap=warehouse_snapshot | dev=warehouse_dev
you -> mk: make setup @ dwh:Makefile:30-35
you -> mk: make dev-pull @ dwh:Makefile:73-75
mk -> blob: tải latest/, kiểm sha256 @ dwh:dev/README.md:139-143
blob --> snap: restore, kiểm số dòng mọi bảng @ dwh:dev/dev.sh:244-252
snap -> dev: CREATE DATABASE ... TEMPLATE
you -> mk: make dev-build @ dwh:dev/dev.sh:290-306 :: Mặc định state:modified+ so với tag v2-dbt mới nhất.
you -> mk: make dev-diff MODEL=... @ dwh:dev/dev.sh:310-363 :: So warehouse_dev (sau) với warehouse_snapshot (trước).
mk --> you: cột thêm, bớt; số dòng; dòng chỉ có một bên
you -> mk: make dev-reset hoặc make dev-clean @ dwh:Makefile:86-116
```

| Luật đặt model | Bằng chứng |
|---|---|
| Dashboard dùng l4, l4 chỉ đọc l3 | `dwh:CLAUDE.md:80-81` |
| Dưới 63 ký tự, Postgres cắt mà không báo | `dwh:CLAUDE.md:84-85` |
| Đọc bằng `ref()`, không `FROM tên_bảng` trơn | `dwh:CLAUDE.md:72-79` |
| Mọi cột mới có mô tả trong `schema.yml` | `dwh:REVIEW.md:26-31` |

## Làm

### Phần A: một model mới

| Model mới | Giá trị |
|---|---|
| File | `models/l4_data_report/14_export/mtd/v_sale_farmgate_company_mtd.sql` |
| Bộ lọc | Giống bảng dashboard, tổng phải bằng (`dwh:models/l4_data_report/14_export/mtd/v_sale_farmgate_customer_detail_mtd.sql:13-14`) |

```sql
select
	company_export,
	count(*) as invoice_count,
	sum(total_before_tax_usd) as revenue_usd,
	sum(total_before_tax_vnd) as revenue_vnd
from {{ ref('b_sale_farmgate_sale_invoice_cog') }}
where date_trunc('month', issue_date) >= date_trunc('month', now())
	and total_before_tax_vnd != 0
group by company_export
```

Thêm yaml cuối `mtd/schema.yml` (`dwh:models/l4_data_report/14_export/mtd/schema.yml:65-92`):

```yaml
  - name: v_sale_farmgate_company_mtd
    description: Month-to-date invoices and revenue per company_export; same filter as v_sale_farmgate_customer_detail_mtd.
    columns:
      - name: company_export
        description: Invoicing entity.
        tests: [unique]
      - name: invoice_count
        description: Number of invoices.
        tests: [not_null]
      - name: revenue_usd
        description: "Revenue before tax, USD. Same money as revenue_vnd; never add them."
      - name: revenue_vnd
        description: "Revenue before tax, VND."
```

```lab
title: Dựng warehouse local, thêm model, đối chiếu
env: macOS hoặc Linux, Docker chạy với khoảng 25 GB đĩa trống và 8 GB RAM, có uv, az, python3, đã vào nhóm Entra warehouse-dev, đứng ở gốc clone datawarehouse
1. Lấy tag release
$ git fetch --tags
= Không lỗi; git tag -l 'v2-dbt/v*' in ra ít nhất một tag
2. Cài dbt đúng bản production
$ make setup
= In phiên bản dbt; dbt-core 1.12.5 và dbt-postgres 1.11.0 theo pyproject.toml
? Chưa có uv thì cài trước (`dwh:Makefile:30-35`).
3. Tải bản chụp đêm qua, mở Superset
$ make dev-pull
= Từng bước in thời gian; cuối cùng là "done: snapshot of backup ... Next: make dev-build". Superset ở http://localhost:8088
? Không đọc được MANIFEST.json: chưa vào warehouse-dev hoặc bản chụp đang chép (`dwh:dev/README.md:203-210`).
4. Tạo nhánh, viết file SQL và yaml ở trên
$ git switch -c lab-company-mtd
= Đang ở nhánh mới; git status thấy một file mới và schema.yml đã sửa
5. Biên dịch, chưa cần database
$ make dbt-compile
= Không lỗi; ref tới b_sale_farmgate_sale_invoice_cog được giải
? "depends on a node named ... which was not found": sai tên trong ref().
6. Build phần khác bản production
$ make dev-build
= In "reference: v2-dbt/v..." rồi dbt build; model v_sale_farmgate_company_mtd và hai test PASS; dòng cuối "dbt build took ...s (exit 0)"
? Nhiều model hơn dự kiến: dùng make dev-build SELECT='v_sale_farmgate_company_mtd' (`dwh:Makefile:77-79`).
7. So với production
$ make dev-diff MODEL=v_sale_farmgate_company_mtd
= "this relation does not exist in warehouse_snapshot: it is new in warehouse_dev" và rows_after bằng số pháp nhân có hoá đơn trong tháng
8. Mở psql, chạy câu đối chiếu bên dưới
$ make dev-psql
= Ba cột tong_moi, tong_dashboard, tong_l3 bằng nhau
? Lệch: mở "Nếu ba tổng không bằng nhau".
```

```sql
select
  (select sum(revenue_usd) from public_l4_data_report.v_sale_farmgate_company_mtd) as tong_moi,
  (select sum(revenue_usd) from public_l4_data_report.v_sale_farmgate_customer_detail_mtd) as tong_dashboard,
  (select sum(total_before_tax_usd) from public_l3_data_mart.b_sale_farmgate_sale_invoice_cog
    where date_trunc('month', issue_date) >= date_trunc('month', now())
      and total_before_tax_vnd != 0) as tong_l3;
```

Tên schema: `public` ghép tên lớp (`dwh:dev/README.md:107`).

```reveal
title: Nếu ba tổng không bằng nhau
| Lý do | Dấu hiệu |
|---|---|
| Hai lần build khác tháng (`dwh:docs/glossary.md:1063-1068`) | Ngày 1: bảng dashboard còn tháng trước |
| Thiếu `total_before_tax_vnd != 0` | Thừa hoá đơn có `to_currency_vnd` bằng 0 |

Lệch không giải thích được bằng một điều kiện lọc là lỗi (`arch:system-map.md:72`).
```

### Phần B: thêm một cột vào model có sẵn

| Sửa | Chỗ |
|---|---|
| SQL | `models/l4_data_report/14_export/mtd/v_sale_farmgate_customer_detail_mtd.sql`, sau `sale_channels,` |
| yaml | `schema.yml`, `columns:` của model đó |

```sql
	count(*) as invoice_count,
```

```yaml
      - name: invoice_count
        description: Number of invoices in the group for the current month.
```

```lab
title: Build lại và so model có sẵn
env: Tiếp Phần A, warehouse_dev còn đó
1. Build phần khác production; lần này hai model
$ make dev-build
= v_sale_farmgate_company_mtd và v_sale_farmgate_customer_detail_mtd đều PASS
2. So bảng dashboard với production đêm qua
$ make dev-diff MODEL=v_sale_farmgate_customer_detail_mtd
= added: invoice_count; removed: -; rows_before bằng rows_after; rows_added 0 và rows_removed 0
? rows_added khác 0: đọc đáp án bên dưới.
3. Mở http://localhost:8088, dashboard xuất khẩu vẫn hiện số
4. Trả warehouse_dev về bản chụp nếu muốn làm lại
$ make dev-reset
= warehouse_dev dựng lại từ warehouse_snapshot trong khoảng một phút
5. Xong việc với dữ liệu production
$ make dev-clean
= Database, volume, dump và state đã cache bị xoá; image Docker còn lại
```

```reveal
title: dev-diff phải ra 0 dòng thêm, 0 bớt. Nếu không?
Build khác tháng hoặc main đổi model phía trên sau tag; xem `git log <tag>..HEAD` rồi ghi vào commit (`dwh:CLAUDE.md:126-128`).
```

### Từ PR tới production

```check
title: Trước khi mở PR
- [ ] Mỗi cột mới có description :: Thiếu là must-fix (`dwh:REVIEW.md:26-31`)
- [ ] make dev-build xanh, ghi số pass/error/skip
- [ ] Tóm tắt make dev-diff trong PR, không dòng mẫu
- [ ] Bảng đối chiếu ba tổng có trong PR
- [ ] Đổi định nghĩa con số thì sửa docs/metrics.md
- [ ] Đã chạy make dev-clean nếu không làm tiếp
```

```seq
title: Từ PR tới production
actors: ci=CI | buzz=Buzz | jk=Jenkins | dag=Chu kỳ 30 phút
ci -> ci: dbt parse, bốn script manifest @ dwh:scripts/ci/checks.sh:44-54
note ci, buzz: Merge vào main không deploy gì
buzz -> buzz: deploy dbt patch, xem trước, confirm @ dwh:warehouse-v2/RELEASE.md:3-9
buzz -> jk: tag v2-dbt/vX.Y.Z @ dwh:warehouse-v2/RELEASE.md:136-142
jk -> dag: chu kỳ kế dựng model
```

## Kiểm tra

```quiz
? make dev-build không có SELECT= build những model nào?
- Toàn bộ project
- Chỉ file đã sửa, không gồm phía dưới
+ Khác tag v2-dbt mới nhất, cùng phía dưới
! Mặc định `--select state:modified+` (`dwh:dev/dev.sh:295-298`).

? dev-diff: rows_added 0, rows_removed 0, added: invoice_count. Kết luận?
+ Cột mới đã thêm, cột cũ không đổi dòng nào
- Cột mới giống hệt production đêm qua
- Model không đổi vì số dòng bằng nhau
! Cột mới không được so (`dwh:dev/dev.sh:337-352`).

? PR merge sáng, chiều bảng mới chưa có ở production. Vì sao?
- Chu kỳ chỉ dựng model mới ban đêm
- CI chưa build trên dữ liệu production
+ Merge không deploy; cần deploy dbt trong Buzz
! Phát hành bằng tag Buzz tạo sau `confirm` (`dwh:warehouse-v2/RELEASE.md:3-4`).

? Tắt Docker, để nguyên warehouse local cho tuần sau. Được không?
+ Không, bản trên máy không tự hết hạn
- Được, Blob tự xoá sau 3 ngày
- Được, nếu cổng chỉ mở 127.0.0.1
! Blob hết hạn sau 3 ngày, bản trên máy thì không (`dwh:dev/README.md:188`).
```

## Đọc thêm

- `dwh:dev/README.md:94-210`: vòng dev local và lỗi tải bản chụp.
- `dwh:REVIEW.md:24-39`: reviewer sẽ hỏi gì về model mới.
- `dwh:warehouse-v2/RELEASE.md`: phát hành và rollback theo tag.
