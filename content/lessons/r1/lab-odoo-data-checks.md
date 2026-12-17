---
id: lab-odoo-data-checks
title: Đọc dữ liệu Odoo trong database cho đúng
level: practice
kind: lab
minutes: 25
roles: [odoo, data, qa]
prereq: [lab-odoo-farmgate, ref-erp-record-atlas]
summary: Trên DB FarmGate local đã seed-foundation, đọc bản ghi Odoo bằng SQL mà không rơi vào bẫy - tên bảng, bảng many2many, external ID, field dịch lưu jsonb, dòng lưu trữ, công ty, compute không lưu, write_date - rồi dựng lịch sử stage của một thương vụ từ mail_tracking_value và viết một câu kiểm idempotent.
owner_team: farmnet-farmlink
verified: 2026-12-14
goals:
  - Từ tên model và tên field, viết đúng tên bảng, tên cột, và tìm được bảng many2many của field đó
  - Tìm một bản ghi theo external ID qua ir_model_data, và đọc field dịch lưu jsonb
  - Dựng lịch sử stage của một thương vụ FarmGate từ mail_tracking_value, sắp theo thời gian, có người đổi
  - Biến điều kiện WHERE của một migration thành câu kiểm trả 0 dòng khi dữ liệu đã đúng
sources:
  - services/farmgate/Makefile
  - services/farmgate/salefarmgate/farmdigital_stock/migrations/16.0.0.2/post-migration.py
  - services/farmgate/salefarmgate/farmdigital_crm/migrations/0.18/post-migration.py
  - services/farmgate/salefarmgate/farmdigital_crm/data/crm_stage_to_approval.xml
  - services/farmnet/docs/conventions.md
---

| Phần | Dữ liệu |
|---|---|
| FarmGate | DB worktree, `make seed-foundation` ([Chạy FarmGate local](#l-lab-odoo-farmgate)) |
| FarmNet cuối bài | Bản chụp sạch mentor cấp |

> [!rule] Không lấy dump production về laptop.

## Khởi động

```reveal
title: farmdigital_stock.move ở bảng nào, lọc phiếu giao thế nào?
`farmdigital_stock_move`, `move_type = 'xuat'` (`services/farmgate/salefarmgate/farmdigital_stock/models/move.py:981-1003`).
```

```reveal
title: Trạng thái hợp đồng FarmNet ở field nào?
`stage` (Selection), không phải `stage_id` (`services/farmnet/src/agreement/models/agreement.py:737-753`).
```

## Hiểu

```tree
title: Một crm.lead của FarmGate nằm ở đâu trong Postgres
crm.lead | tên bảng = _name, chấm thành gạch dưới
  crm_lead | bảng chính, mỗi field một cột
    stage_id | trỏ tới crm_stage.id
    active | false là lưu trữ, ORM ẩn
    write_uid, write_date | người sửa cuối, lúc nào
  crm_stage | bảng của Many2one
    name | field dịch, jsonb theo ngôn ngữ
  bảng <a>_<b>_rel | Many2many, hai cột id
  ir_model_data | external ID: module.name
  mail_tracking_value | lịch sử field tracking
  compute không store | không có cột
```

| Bẫy | Đọc thế nào | Bằng chứng |
|---|---|---|
| Many2many | Mở field xem tên bảng rel | `services/farmgate/salefarmgate/farmdigital_rbac/models/rbac_capability.py:74-81` |
| Field dịch | `name->>'en_US'` | `services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:194` |
| Lưu trữ | SQL thấy `active = false` | `services/farmgate/salefarmgate/farmdigital_sales/models/sales_line.py:160` |
| Công ty | Lọc `company_id` | `services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:397-402` |
| Join một-nhiều | Gom bảng con trước | `services/farmnet/docs/conventions.md:231-232` |
| `sudo()` | Vẫn giữ `env.uid` | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2431-2438` |
| Tracking | `field` trỏ `ir_model_fields.id`, giờ UTC | `services/farmgate/salefarmgate/farmdigital_stock/migrations/16.0.0.2/post-migration.py:67-70` |

> [!trap] Selection được tracking bằng nhãn theo ngôn ngữ người đổi, nên lọc theo nhãn "Closed" sẽ sót dòng (`services/farmgate/salefarmgate/farmdigital_stock/migrations/16.0.0.2/post-migration.py:12-15`).

## Làm

```lab
title: Đọc một thương vụ FarmGate qua SQL
env: Worktree FarmGate đã seed-foundation, stack chạy, ở `services/farmgate`
1. Mở psql trên DB đang dùng
$ make dbshell
= Dấu nhắc psql của DB worktree
2. Bài A: stage To Approval theo external ID. Đáp án A
= Một dòng ir_model_data có noupdate = true; crm_stage tương ứng có key_name toapproval và name là jsonb có khoá en_US
3. Bài B: group của quyền payment.approve. Đáp án B
= Một dòng, XML ID farmdigital_access.group_payment_approve
4. Hai bẫy: cột invoice_count; công ty của thương vụ seed
= information_schema không trả invoice_count; FGTESTOP00722 có company_id trỏ tới một dòng res_company
5. Thoát psql (\q), mở Odoo shell
$ make odoo-shell
= Dấu nhắc Python của Odoo, có sẵn biến env
6. Gõ lệnh bước 6 bên dưới, rồi exit()
= Không có lỗi; thương vụ FGTESTOP00722 đã đi lead → negotiation → cancel
? Chạy lại sẽ thêm hai dòng tracking; `lead.stage_id.key_name` đã là cancel thì bỏ qua.
7. Bài C: lịch sử stage của FGTESTOP00722. Đáp án C
$ make dbshell
= Hai dòng theo thời gian: Lead → Negotiation, Negotiation → Cancel, mỗi dòng có giờ UTC, giờ Việt Nam và login người đổi
8. Bài D: kiểm idempotent migration 16.0.0.14. Đáp án D
= count = 0 trên DB seed
```


| Nguồn | Ghi chú |
|---|---|
| `services/farmgate/Makefile:431-435` | `make dbshell`, `make odoo-shell` |
| `services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/scenario_seed.py:439-469` | Seed `FGTESTOP00722` |
| `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:8708-8711` | Context tắt báo Slack |

```python
# Bước 6: đổi stage qua ORM để Odoo ghi tracking
lead = env["crm.lead"].search([("name", "=", "FGTESTOP00722")])
stage = lambda key: env["crm.stage"].search([("key_name", "=", key)], limit=1).id
lead.with_context(skip_negotiation_notify=True).write({"stage_id": stage("negotiation")})
lead.write({"stage_id": stage("cancel")})
env.cr.commit()
```


### Đáp án

```reveal
title: A. External ID và field dịch
    SELECT d.module, d.name, d.model, d.res_id, d.noupdate,
           s.key_name, s.name, s.name->>'en_US' AS name_en
      FROM ir_model_data d
      JOIN crm_stage s ON s.id = d.res_id
     WHERE d.module = 'farmdigital_crm'
       AND d.name = 'crm_stage_to_approval';

`noupdate` true: nâng module không ghi đè (`services/farmgate/salefarmgate/farmdigital_crm/data/crm_stage_to_approval.xml:9-17`).
```

```reveal
title: B. Many2many và XML ID của group
    SELECT c.code, d.module || '.' || d.name AS group_xmlid
      FROM rbac_capability c
      JOIN rbac_capability_group_rel r ON r.capability_id = c.id
      JOIN ir_model_data d ON d.model = 'res.groups' AND d.res_id = r.group_id
     WHERE c.code = 'payment.approve';

Bảng rel lấy từ khai báo field (`services/farmgate/salefarmgate/farmdigital_rbac/models/rbac_capability.py:74-81`).
```

```reveal
title: C. Lịch sử stage từ mail_tracking_value
    SELECT m.date AS changed_at_utc,
           m.date AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Ho_Chi_Minh' AS changed_at_vn,
           u.login AS changed_by,
           v.old_value_char, v.new_value_char,
           v.old_value_integer AS old_stage_id, v.new_value_integer AS new_stage_id
      FROM mail_tracking_value v
      JOIN mail_message m ON m.id = v.mail_message_id
      JOIN ir_model_fields f ON f.id = v.field
      LEFT JOIN res_users u ON u.id = m.create_uid
     WHERE m.model = 'crm.lead'
       AND m.res_id = (SELECT id FROM crm_lead WHERE name = 'FGTESTOP00722')
       AND f.model = 'crm.lead' AND f.name = 'stage_id'
     ORDER BY m.date, m.id;

| Chỗ | Vì sao |
|---|---|
| Lọc cả `f.model` | Như `services/farmgate/salefarmgate/farmdigital_crm/migrations/0.18/post-migration.py:116-119` |
| Sắp `m.date`, `m.id` | Cùng giây vẫn đúng thứ tự |
| Người đổi | User của Odoo shell, không phải bạn |
```

```reveal
title: D. Câu kiểm idempotent
Đổi UPDATE của `services/farmgate/salefarmgate/farmdigital_sales/migrations/16.0.0.14/post-migration.py:35-43` thành SELECT:

    SELECT count(*)
      FROM farmdigital_sales_sales_line t
      JOIN farmdigital_sales_sales s ON s.id = t.sales_id
     WHERE t.managers_id_am IS DISTINCT FROM s.managers_id_am;

Bằng 0 là chạy lại không ghi gì; dán vào PR (`arch:verification.md:104`).
```

### Làm lại trên FarmNet (khi có bản chụp sạch)

```check
title: Cùng bốn câu, trên FarmNet
- [ ] Bài C cho agreement: ánh xạ nhãn về key :: Như `services/farmgate/salefarmgate/farmdigital_crm/migrations/0.18/post-migration.py:96-103`
- [ ] Lọc sale_disbursement theo key state, không theo nhãn :: `services/farmnet/src/farmnet_sale_order/constants.py:9-20`
```

```check
title: Xong lab khi
- [ ] Có kết quả bốn câu A, B, C, D
- [ ] Nói được vì sao so new_value_integer an toàn hơn
```

## Kiểm tra

```quiz
? Tên tiếng Anh của crm_stage trên Odoo 16?
- SELECT name, vì name là varchar
+ SELECT name->>'en_US'
- Đọc ir_translation
! Odoo 16 lưu field dịch dạng jsonb (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:194`).

? SQL đếm dòng đơn nhiều hơn màn hình. Vì sao?
+ SQL đếm cả dòng active = false
- Màn hình chỉ đếm trang đang xem
- SQL đếm cả compute chưa flush
! ORM ẩn dòng lưu trữ, SQL thì không (`services/farmgate/salefarmgate/farmdigital_sales/models/sales_line.py:160`).

? Lọc new_value_char = 'Closed' bị sót. Vì sao?
- Tracking chỉ giữ 30 ngày
+ Có dòng ghi nhãn tiếng Việt
- Selection lưu key, không lưu nhãn
! Nhãn lưu theo ngôn ngữ người sửa (`services/farmgate/salefarmgate/farmdigital_stock/migrations/16.0.0.2/post-migration.py:12-15`).

? Ai đưa thương vụ sang Cancel?
- write_uid của crm_lead
- create_uid của crm_lead
+ create_uid của mail_message
! `write_uid` chỉ là người sửa cuối (`services/farmgate/salefarmgate/farmdigital_stock/migrations/16.0.0.2/post-migration.py:80-86`).
```

## Đọc thêm

- `services/farmgate/salefarmgate/farmdigital_stock/migrations/16.0.0.2/post-migration.py`: SQL đọc tracking.
- `dwh:warehouse-v2/dlt_odoo/sources.py`: warehouse lấy bảng nào.
