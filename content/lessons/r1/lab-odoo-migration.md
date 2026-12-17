---
id: lab-odoo-migration
title: Migration Odoo đúng luật
level: practice
kind: lab
minutes: 30
roles: [odoo]
prereq: [lab-odoo-change]
summary: FarmGate (Odoo 16) và FarmNet (Odoo 19) có hai luật migration ngược nhau. Bài đặt hai luật cạnh nhau có nguồn, cho bạn chạy lại một migration FarmGate thật hai lần trên DB test để thấy idempotent và thấy migration không chạy khi version không đổi, rồi review hai PR sai luật.
owner_team: farmgate
verified: 2026-12-14
goals:
  - Với một thay đổi cho trước, nói đúng có tăng version manifest hay không ở FarmGate và ở FarmNet, và vì sao
  - Chạy lại một migration FarmGate trên DB test bằng cách lùi latest_version, và chứng minh lần chạy thứ hai không ghi dòng nào
  - Chỉ ra lỗi trong một PR FarmNet thêm field không tăng version và trong một migration FarmGate dùng ORM
  - Nói được vì sao một backfill có thể không tới được kho dữ liệu, và hỏi đúng người trước khi chạy nó
sources:
  - services/farmgate/CLAUDE.md
  - services/farmnet/docs/conventions.md
  - services/farmnet/scripts/ci/migration-smoke.sh
  - services/farmgate/salefarmgate/farmdigital_sales/migrations/16.0.0.15/post-migration.py
  - arch:verification.md
  - dwh:warehouse-v2/dlt_odoo/pipeline.py
---

## Khởi động

```reveal
title: Odoo chạy migrations/<version>/ khi nào?
Khi `-u` và version thư mục lớn hơn `latest_version`, không lớn hơn manifest (`services/farmgate/README.md:1665-1668`).
```

```reveal
title: Kho dữ liệu lấy bảng Odoo theo cột nào?
`write_date`, lùi 6 giờ dưới mốc lần trước (`dwh:warehouse-v2/dlt_odoo/sources.py:22`).
```

## Hiểu

```seq
title: Lúc deploy, migration có chạy không
actors: ep=Entrypoint image | db=ir_module_module | odoo=Odoo -u | mig=migrations/<v>/
ep -> db: đọc latest_version @ services/farmnet/docker/odoo/scripts/entrypoint.py:1078 :: detect_drift so version manifest với DB.
note ep, db: FarmNet nâng module lệch version; FarmGate nâng cả module đổi checksum
ep -> odoo: -u các module được chọn @ services/farmgate/docker/odoo/scripts/entrypoint.py:932 :: FarmGate thêm get_changed_modules so checksum.
odoo -> mig: chạy thư mục > latest_version, <= manifest :: Thư mục thấp hơn bị bỏ qua, không log.
mig --> odoo: pre-migration, nạp schema, post-migration
odoo -> db: ghi latest_version = version manifest
```

### 1. Hai luật, cạnh nhau

| Việc | FarmGate | FarmNet |
|---|---|---|
| Tăng version | Chỉ khi có migration (`services/farmgate/CLAUDE.md:103`) | Mỗi khi schema, view, ACL, i18n đổi (`services/farmnet/docs/conventions.md:146`) |
| Backfill | SQL thô, idempotent, có guard (`services/farmgate/CLAUDE.md:99-100`) | Kẹp write-metadata (`services/farmnet/docs/conventions.md:150-155`) |
| Cấm | `env[...]`, `search()`, `_compute_*()` | `UPDATE ... CASE`, `records.write()` |
| CI kiểm | Dump 0 dòng, chỉ không ném lỗi (`services/farmgate/README.md:1656-1661`) | Chạy hai lần (`services/farmnet/scripts/ci/migration-smoke.sh:1-18`) |

```seq
title: Kẹp write-metadata của FarmNet
actors: pre=pre-migration | post=post-migration | db=Bảng
pre -> db: chụp id, write_date, write_uid @ services/farmnet/src/farmnet_sale_order/migrations/19.0.1.1.2/pre-migration.py:5-18
post -> db: add_to_compute, flush @ services/farmnet/src/farmnet_sale_order/migrations/19.0.1.1.2/post-migration.py:13-16
post -> db: khôi phục write_date, xoá bảng chụp @ services/farmnet/src/farmnet_sale_order/migrations/19.0.1.1.2/post-migration.py:19-27
```

### 2. write_date: người đọc có thấy backfill?

| Cách | write_date | Nguồn |
|---|---|---|
| Không làm gì | Kho không lấy lại dòng | `dwh:warehouse-v2/README.md:215-219` |
| FarmGate `16.0.1.11.01` | Đẩy khi giá trị khác | `services/farmgate/README.md:325-333` |
| Kẹp FarmNet | Giữ write_date cũ | `services/farmnet/docs/conventions.md:150-154` |
| `landing_verify` | So hash bảng đã đăng ký | `dwh:warehouse-v2/README.md:215-232` |

## Làm

```lab
title: Chạy lại một migration FarmGate thật, hai lần, trên DB test
env: Worktree của [Chạy FarmGate local](#l-lab-odoo-farmgate), đã seed-foundation, ở `services/farmgate`; chỉ chạm DB test
1. Bật stack, tạo DB test
$ make run
$ make test-init
= Test DB ready: <tên DB>_test; ghi lại tên này
2. Đọc migration 16.0.0.15: guard, nguồn sự thật, idempotent. Đáp án A
$ cat salefarmgate/farmdigital_sales/migrations/16.0.0.15/post-migration.py
= Guard bảng và bốn cột; nguồn là invoice_value, to_currency_vnd, company_export của chính hoá đơn; UPDATE có IS DISTINCT FROM
3. Mở psql, sang DB test, xem version
$ make dbshell
= Dấu nhắc psql. Gõ \c <tên DB test ở bước 1>, rồi SELECT latest_version FROM ir_module_module WHERE name = 'farmdigital_sales'; trả 16.0.0.16
4. Lùi version để Odoo chạy lại 0.15 và 0.16
= Gõ UPDATE ir_module_module SET latest_version = '16.0.0.14' WHERE name = 'farmdigital_sales'; psql báo UPDATE 1. Gõ \q
5. Nâng module trên DB test
$ make test-module MOD=farmdigital_sales TAGS=/farmdigital_sales:TestChatterReadAccess
= Log có "Running migration [16.0.0.15>]", dòng "migrate-sales015: recomputed invoice_value_lcy on N farmgatesg invoice(s)" với N bất kỳ, và tổng kết 0 failed, 0 error(s)
? Không thấy "Running migration": \c sai DB, lặp lại bước 3, 4.
6. Lặp lại bước 3, 4, 5
$ make test-module MOD=farmdigital_sales TAGS=/farmdigital_sales:TestChatterReadAccess
= migrate-sales015 báo 0 farmgatesg invoice(s): chạy lại không ghi gì
7. "Quên tăng version": lùi như bước 4, tạm đổi version trong salefarmgate/farmdigital_sales/__manifest__.py từ "0.16" về "0.14"
$ make test-module MOD=farmdigital_sales TAGS=/farmdigital_sales:TestChatterReadAccess
= Test vẫn xanh, log không có "Running migration" của farmdigital_sales: module được nâng, migration bị bỏ qua im lặng
8. Trả manifest về cũ
$ git checkout -- salefarmgate/farmdigital_sales/__manifest__.py
$ git status
= Cây làm việc sạch; DB test có thể xoá bằng make test-init lần sau
```


| Nguồn lệnh | |
|---|---|
| `make test-init`, `make test-module` | `services/farmgate/Makefile:526-531`, `services/farmgate/Makefile:550-552` |
| Log "Running migration" | `services/farmnet/scripts/ci/migration-smoke.sh:24-27` |

```reveal
title: A. Ba thứ trong migration 16.0.0.15
- Guard: thiếu bảng hay cột thì trả về (`services/farmgate/salefarmgate/farmdigital_sales/migrations/16.0.0.15/post-migration.py:26-32`).
- Nguồn: cột đã lưu của hoá đơn, chỉ `farmgatesg` (`services/farmgate/salefarmgate/farmdigital_sales/migrations/16.0.0.15/post-migration.py:12-24`).
- Idempotent: `IS DISTINCT FROM`, lần hai bằng 0 (`services/farmgate/salefarmgate/farmdigital_sales/migrations/16.0.0.15/post-migration.py:49-53`).
```

```reveal
title: B. Bước 7 nói gì?
Module vẫn được `-u` theo checksum nhưng thư mục không chạy; FarmGate trông vào reviewer (`services/farmgate/CLAUDE.md:103`).
```

### Bài review 1: PR FarmNet thêm field

```text
# PR giả định trên FarmNet: CI xanh, không có migrations/ mới
src/farmnet_sale_order/models/disbursement.py
+    collection_note = fields.Char(help="Short note from the collector about the last call.")
src/farmnet_sale_order/views/disbursement_views.xml
+    <field name="collection_note" />
src/farmnet_sale_order/i18n/vi_VN.po
+    msgid "Short note from the collector about the last call."
+    msgstr "Ghi chú ngắn của người thu nợ về cuộc gọi gần nhất."
```

```reveal
title: Đáp án
Thiếu tăng version manifest: cột không có, trang gặp `UndefinedColumn`; v2.19.0 từng hỏng y vậy (`services/farmnet/docs/conventions.md:146`).
```

### Bài review 2: migration FarmGate dùng ORM

```text
salefarmgate/farmdigital_sales/migrations/16.0.0.18/post-migration.py
+from odoo import SUPERUSER_ID, api
+
+def migrate(cr, version):
+    env = api.Environment(cr, SUPERUSER_ID, {})
+    orders = env["farmdigital_sales.sales"].search([("status", "=", "done")])
+    orders._compute_sales_line_count()
```

```reveal
title: Đáp án
Cấm ORM backfill; thiếu guard, log số dòng, và lọc `done` đổi nguồn sự thật (`services/farmgate/CLAUDE.md:99-101`).
```

### Thẻ thảo luận với mentor

```check
title: Trước khi viết backfill
- [ ] Warehouse có đọc bảng này, theo cursor nào :: `dwh:warehouse-v2/dlt_odoo/sources.py`
- [ ] Đẩy write_date khi giá trị đổi, hay báo warehouse đọc lại :: `services/farmgate/README.md:325-333`
- [ ] Hỏi chủ dữ liệu trước khi chạy
- [ ] PR ghi số dòng trước, sau; lần hai ra 0 :: `arch:verification.md:104`
```

```check
title: Xong lab khi
- [ ] Có hai dòng migrate-sales015, lần sau là 0
- [ ] Có log bước 7, giải thích vì sao test xanh
- [ ] Viết comment cho bài review 1 và 2
```

## Kiểm tra

```quiz
? PR FarmGate chỉ đổi view, thêm field. Tăng version?
+ Không, FarmGate nâng theo checksum
- Có, chỉ module lệch version được nâng
- Có, nếu field là compute stored
! Đáp án hai là luật FarmNet (`services/farmgate/CLAUDE.md:103`).

? PR FarmNet thêm ACL, quên tăng version?
- Không sao, ACL nạp lại mỗi lần khởi động
- CI đỏ ở migration-smoke.sh
+ Module không được nâng, ACL không vào DB
! Entrypoint chỉ `-u` module lệch `latest_version` (`services/farmnet/docs/conventions.md:156`).

? Migration FarmGate xanh trên CI chứng minh gì?
- Backfill đúng trên dump làm sạch
- Backfill idempotent vì chạy hai lần
+ Gần như không gì về backfill
! Dump CI có 0 dòng nghiệp vụ (`services/farmgate/README.md:1656-1661`).

? SQL sửa 200 dòng, không đổi write_date, không landing_verify. Warehouse thấy gì?
- 200 dòng mới nhờ lùi 6 giờ
+ Giá trị cũ
- Giá trị mới sau đêm
! Lùi 6 giờ dưới mốc `write_date`, không dưới lúc sửa (`dwh:warehouse-v2/README.md:219-232`).
```

## Đọc thêm

- `services/farmnet/docs/conventions.md`: mục Migrations.
- `dwh:warehouse-v2/README.md`: mục Silent edits.
