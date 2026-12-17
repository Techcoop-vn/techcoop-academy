---
id: lab-odoo-change
title: "Một thay đổi Odoo trọn vẹn: field, view, quyền, dịch, test, migration"
level: practice
kind: lab
minutes: 35
roles: [odoo]
prereq: [lab-odoo-farmgate]
recommended: [lab-farmnet-worktree]
summary: Trên stack FarmGate seed-foundation, thêm một field compute stored vào đơn bán, đưa nó lên danh sách và form, kiểm quyền bằng with_user, viết migration theo luật FarmGate, chạy test trên DB test. Rồi đối chiếu từng bước với luật FarmNet để làm lại khi FarmNet có dữ liệu sạch.
owner_team: farmnet-farmlink
verified: 2026-12-02
goals:
  - Thêm được một field compute stored có help= vào một model FarmGate và hiển thị nó trên tree và form
  - Viết một TransactionCase kiểm cả giá trị field lẫn quyền, dùng with_user cho người chỉ có quyền đọc
  - Viết một migration theo luật FarmGate (SQL thô, có guard, chạy lại không đổi gì) và cho nó chạy trên DB test
  - Nói được bốn chỗ luật FarmNet khác FarmGate cho cùng thay đổi này, và test nào chứng minh được điều gì
sources:
  - services/farmgate/CLAUDE.md
  - services/farmgate/REVIEW.md
  - services/farmnet/docs/conventions.md
  - services/farmnet/REVIEW.md
  - services/farmgate/salefarmgate/farmdigital_sales/migrations/16.0.0.14/post-migration.py
  - services/farmgate/salefarmgate/farmdigital_sales/tests/test_chatter_read_access.py
---

> [!note] Điều kiện [Mốc 60 ngày](#l-cp-day60) vai Odoo: mentor xem diff và log test.

| Chạy ở đâu | Khi nào |
|---|---|
| FarmGate, `make seed-foundation` | Bây giờ |
| Worktree FarmNet | Khi có dump FarmNet đã làm sạch |

## Khởi động

```reveal
title: Chạy make test-init sau make update-module thì sao?
DB test sao từ DB đã ở version mới, migration không chạy lại (`services/farmgate/Makefile:526-531`).
```

```reveal
title: Thêm field không backfill, FarmGate có tăng version?
Không; chỉ tăng khi thêm thư mục migration (`services/farmgate/CLAUDE.md:103`).
```

## Hiểu

Ticket: đơn bán thêm cột **Lines**, đếm dòng đang hoạt động, lưu DB.

```layers
title: Một field mới đi qua file nào (farmdigital_sales)
Model :: compute, store=True ~ models/sales.py
View :: tree | form ~ views/sales.xml
Quyền :: ACL theo model ~ security/ir.model.access.csv
Migration :: SQL điền cột ~ migrations/16.0.0.17/pre-migration.py | version ~ __manifest__.py
Test :: with_user ~ tests/test_sales_line_count.py
Dịch :: chỉ FarmNet ~ src/<module>/i18n/vi_VN.po
```

### 1. Cùng Odoo 16, luật ngược nhau

| Việc | FarmGate | FarmNet |
|---|---|---|
| Tăng version | Chỉ khi có migration (`services/farmgate/CLAUDE.md:103`) | Mỗi khi schema, view, ACL, i18n đổi (`services/farmnet/docs/conventions.md:146-147`) |
| Điền field | SQL thô, idempotent, có guard (`services/farmgate/CLAUDE.md:99-101`) | Write-metadata sandwich (`services/farmnet/docs/conventions.md:150-155`) |
| Dịch | Không có `i18n/` | `vi_VN.po` không rỗng (`services/farmnet/docs/conventions.md:113-124`) |
| Lệnh | `make update-module MOD=...`, `make test-module MOD=...` | `make upgrade MODULE=...`, `make test-fresh MODULE=...` |

### 2. Test chứng minh gì

| Loại test | Chứng minh | Nguồn |
|---|---|---|
| `TransactionCase` | ORM; quyền chỉ khi đổi user | `services/farmgate/REVIEW.md:44-51` |
| `HttpCase` | Route, session, CSRF | `services/farmgate/REVIEW.md:52-57` |
| gRPC, provider | Hình dạng lời gọi, không wire | `services/farmgate/REVIEW.md:58-60` |
| JS FarmNet | Không chạy trên Jenkins | `services/farmnet/REVIEW.md:38-40` |

> [!trap] Dump CI cắt bảng nghiệp vụ về 0 dòng, nên backfill sai vẫn xanh (`services/farmgate/README.md:1656-1661`).

## Làm

```lab
title: Thêm cột Lines vào đơn bán FarmGate
env: Worktree của [Chạy FarmGate local](#l-lab-odoo-farmgate), đã seed-foundation, ở `services/farmgate`
1. Bật stack, tạo DB test trước khi sửa code
$ make run
$ make test-init
= Odoo → http://localhost:<cổng> và Test DB ready: salefarmgate_test
? DB worktree bị xoá: chạy lại make seed-foundation.
2. Thêm field sales_line_count (Integer, compute, store=True) vào salefarmgate/farmdigital_sales/models/sales.py. Đáp án A
3. Thêm cột vào tree và form của đơn bán. Đáp án B
4. Đọc ba dòng đầu security/ir.model.access.csv; field mới không cần ACL mới. Bài tập C
5. Tạo migrations/16.0.0.17/pre-migration.py, đổi version manifest "0.16" thành "0.17". Đáp án D
6. Tạo tests/test_sales_line_count.py, import trong tests/__init__.py. Đáp án E
7. Format và lint
$ make fmt
$ make lint
= ruff không báo lỗi; make fmt có thể sửa format file bạn vừa viết
8. Chạy test trên DB test
$ make test-module MOD=farmdigital_sales TAGS=/farmdigital_sales:TestSalesLineCount
= Log có dòng migrate-sales017 kèm số dòng đã điền, và dòng tổng kết 0 failed, 0 error(s)
? Không thấy migrate-sales017: DB test đã ở 0.17; chạy lại make test-init.
9. Nâng module, xem giao diện
$ make update-module MOD=farmdigital_sales
= Module 'farmdigital_sales' updated. Trên danh sách Sales Order, bật cột Lines trong menu cột tuỳ chọn; SYN-SO-1042 và SYN-SO-1043 hiện 0
10. Đối chiếu bằng SQL (câu dưới lab)
$ make dbshell
= Câu SQL trả 0 dòng: không đơn nào có sales_line_count khác số dòng đang hoạt động
11. Xem lại thay đổi
$ git status
$ git diff --stat
= Năm file sửa hoặc thêm trong salefarmgate/farmdigital_sales/, không có file ngoài module
```


```sql
-- Bước 10: 0 dòng là khớp
SELECT s.sales_id, s.sales_line_count, count(l.id) AS active_lines
  FROM farmdigital_sales_sales s
  LEFT JOIN farmdigital_sales_sales_line l ON l.sales_id = s.id AND l.active IS TRUE
 GROUP BY s.id, s.sales_id, s.sales_line_count
HAVING s.sales_line_count IS DISTINCT FROM count(l.id);
```


### Đáp án

```reveal
title: A. Field và compute (models/sales.py)
`api` đã import sẵn (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:2`).

    sales_line_count = fields.Integer(
        string="Lines",
        compute="_compute_sales_line_count",
        store=True,
        help="Number of active lines in SO detail.",
    )

    @api.depends("sales_line", "sales_line.active")
    def _compute_sales_line_count(self):
        for record in self:
            record.sales_line_count = len(record.sales_line)

One2many bỏ dòng lưu trữ, nên chỉ đếm dòng đang hoạt động (`services/farmgate/salefarmgate/farmdigital_sales/models/sales_line.py:160`).
```


```reveal
title: B. Tree và form (views/sales.xml)
Tree `farmdigital_sales.sales_tree_view`, trước `status` (`services/farmgate/salefarmgate/farmdigital_sales/views/sales.xml:45`):

    <field name="sales_line_count" string="Lines" optional="hide" />

Form `farmdigital_sales.sales_form_view`, sau `date_ordered` (`services/farmgate/salefarmgate/farmdigital_sales/views/sales.xml:259`):

    <field name="sales_line_count" />
```


```reveal
title: C. Hai dòng ACL cho model mới farmdigital_sales.lab_note
Mẫu `services/farmgate/salefarmgate/farmdigital_sales/security/ir.model.access.csv:1-3`.

    access_farmdigital_sales_lab_note_read,farmdigital_sales.lab_note,model_farmdigital_sales_lab_note,farmdigital_access.group_sale_read,1,0,0,0
    access_farmdigital_sales_lab_note_edit,farmdigital_sales.lab_note,model_farmdigital_sales_lab_note,farmdigital_access.group_sale_edit,1,1,1,0

Model không có dòng ACL thì chỉ superuser dùng được.
```


```reveal
title: D. Migration theo luật FarmGate (migrations/16.0.0.17/pre-migration.py)
Mẫu: `services/farmgate/salefarmgate/farmdigital_sales/migrations/16.0.0.14/post-migration.py:1-44`.

    import logging

    from odoo.tools.sql import column_exists, table_exists

    _logger = logging.getLogger(__name__)


    def migrate(cr, version):
        if not version or not table_exists(cr, "farmdigital_sales_sales"):
            return
        if not column_exists(cr, "farmdigital_sales_sales", "sales_line_count"):
            cr.execute("ALTER TABLE farmdigital_sales_sales ADD COLUMN sales_line_count INTEGER")
        cr.execute(
            """
            WITH counts AS (
                SELECT s.id, count(l.id) AS n
                  FROM farmdigital_sales_sales s
                  LEFT JOIN farmdigital_sales_sales_line l
                    ON l.sales_id = s.id AND l.active IS TRUE
                 GROUP BY s.id
            )
            UPDATE farmdigital_sales_sales s
               SET sales_line_count = c.n
              FROM counts c
             WHERE c.id = s.id
               AND s.sales_line_count IS DISTINCT FROM c.n
            """
        )
        _logger.info("migrate-sales017: sales_line_count set on %d row(s)", cr.rowcount)

| Điểm | Vì sao |
|---|---|
| Guard bảng, cột | `services/farmgate/CLAUDE.md:99-103` |
| `IS DISTINCT FROM` | Chạy lần hai không ghi gì |
| `if not version` | Cài mới thì ORM tự tính |
```

```reveal
title: E. Test (tests/test_sales_line_count.py và tests/__init__.py)
Mẫu: `services/farmgate/salefarmgate/farmdigital_sales/tests/test_sales_line_price_lock.py:8-38`.

    from odoo.exceptions import AccessError
    from odoo.tests import tagged
    from odoo.tests.common import TransactionCase


    @tagged("post_install", "-at_install")
    class TestSalesLineCount(TransactionCase):
        @classmethod
        def setUpClass(cls):
            super().setUpClass()
            cls.partner = cls.env["res.partner"].create({"name": "Line Count Customer", "organize_type": "hokinhdoanh"})
            cls.uom = cls.env["farmdigital_base.uom"].search([], limit=1) or cls.env["farmdigital_base.uom"].create(
                {"name": "Line Count UoM", "code": "LCUOM"}
            )
            cls.product = cls.env["farmdigital_product.product"].create(
                {
                    "name": "Line Count Product",
                    "code": "LCPROD",
                    "uom": cls.uom.id,
                    "category_type": "sanphamluukho",
                    "product_type": "caygiong",
                    "cost_group": "other",
                }
            )
            cls.sales = cls.env["farmdigital_sales.sales"].create(
                {"sales_id": "SO-LINECOUNT-001", "customer": cls.partner.id}
            )
            groups = [cls.env.ref(g).id for g in ("base.group_user", "farmdigital_access.group_sale_read")]
            cls.reader = cls.env["res.users"].with_context(no_reset_password=True).create(
                {"name": "line_count_reader", "login": "line_count_reader", "groups_id": [(6, 0, groups)]}
            )

        def _line(self):
            return self.env["farmdigital_sales.sales_line"].create(
                {"sales_id": self.sales.id, "product_id": self.product.id, "quantity": 1, "unit_price": 10.0}
            )

        def test_counts_active_lines_only(self):
            first = self._line()
            self._line()
            self.assertEqual(self.sales.sales_line_count, 2)
            first.active = False
            self.assertEqual(self.sales.sales_line_count, 1)

        def test_reader_reads_count_but_cannot_write(self):
            self._line()
            values = self.sales.with_user(self.reader).read(["sales_line_count"])
            self.assertEqual(values[0]["sales_line_count"], 1)
            with self.assertRaises(AccessError):
                self.sales.with_user(self.reader).write({"note": "changed"})

Thêm `from . import test_sales_line_count` vào `tests/__init__.py`; `read()` luôn kiểm quyền, đọc thuộc tính có thể lấy cache.
```


### Câu hỏi sau lab

```reveal
title: 1. Sao không gọi _compute_sales_line_count() trong migration?
ORM compute làm nâng cấp thật lỗi flush dù local qua (`services/farmgate/CLAUDE.md:99`).
```

```reveal
title: 2. Bỏ l.active IS TRUE thì sai ở đâu?
SQL đếm cả dòng lưu trữ, compute thì không (`services/farmgate/CLAUDE.md:101`).
```

```reveal
title: 3. Migration không đụng write_date, kho dữ liệu có thấy?
Không, dòng đã điền giữ write_date cũ (`services/farmgate/README.md:299-333`); xem [Hai luật migration](#l-lab-odoo-migration).
```

### Làm lại trên FarmNet

```check
title: Cùng thay đổi, theo luật FarmNet
- [ ] Tăng version manifest, kể cả chỉ đổi view hay ACL :: `services/farmnet/docs/conventions.md:146`
- [ ] help= tiếng Anh A2, dòng vi_VN.po không rỗng :: `services/farmnet/docs/conventions.md:113-124`
- [ ] invisible chỉ trên field, trạng thái dùng widget="badge" :: `services/farmnet/docs/conventions.md:168-192`
- [ ] Hỏi trước khi thêm groups= vào nút mới :: `services/farmnet/AGENTS.md:20`
- [ ] Migration theo write-metadata sandwich :: `services/farmnet/docs/conventions.md:148-155`
- [ ] ruff check src/ và ruff format --check src/ qua :: `services/farmnet/AGENTS.md:48-50`
```

```check
title: Xong lab khi
- [ ] Có git diff --stat bước 11
- [ ] Có dòng migrate-sales017 và 0 failed bước 8
- [ ] SQL bước 10 trả 0 dòng
- [ ] PR body nói O1–O3 nào áp dụng :: Thuộc O2 (`REVIEW.md:37-55`)
```

## Kiểm tra

```quiz
? Điền field compute stored cho đơn cũ ở FarmGate thế nào?
- post-migration gọi _compute_* trên mọi đơn
+ pre-migration có guard, một UPDATE theo tập
- Chỉ tăng version để deploy tự tính
! FarmGate đòi SQL thô, idempotent, có guard (`services/farmgate/CLAUDE.md:99-103`).

? FarmNet: chỉ sửa view, không migration. Tăng version?
- Không, FarmNet nâng theo checksum
+ Có, chỉ module khác version mới được nâng
- Chỉ khi có dependency ngược
! Quên tăng thì view mới không được nạp (`services/farmnet/docs/conventions.md:146`).

? Test nào chứng minh người chỉ đọc không ghi được?
- sudo().write(...) và bắt AccessError
- write(...) dưới user mặc định
+ with_user(reader).write(...) và bắt AccessError
! Không đổi user thì chạy như superuser (`services/farmgate/REVIEW.md:44-51`).

? Thêm field vào model đã có, cần dòng ACL nào?
+ Không cần, ACL theo model
- Một dòng cho field với group đọc
- Hai dòng cho group đọc và sửa
! Mỗi dòng ACL gắn một model với một group (`services/farmgate/salefarmgate/farmdigital_sales/security/ir.model.access.csv:1-3`).
```

## Đọc thêm

- `services/farmgate/CLAUDE.md`: Migration Safety.
- `services/farmnet/docs/conventions.md`: luật FarmNet.
