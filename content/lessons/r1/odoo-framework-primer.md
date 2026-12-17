---
id: odoo-framework-primer
title: "Odoo 16 cho người mới: framework dưới các trạng thái"
level: theory
kind: concept
minutes: 15
roles: [odoo, data, qa]
prereq: [odoo-records-101, monorepo-tour]
summary: Module và model, recordset và môi trường chạy, vòng đời một transaction; mỗi mục một ví dụ thật từ FarmNet hoặc FarmGate.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Đọc một __manifest__.py và một class model, nói được model đó mới hay chỉ mở rộng model có sẵn, field nào lưu trong DB
  - Giải thích sudo, with_user, context trong một dòng code thật, và vì sao write() của phiếu chi FarmGate từ chối ghi status
  - Nói được việc nào chạy trong transaction, việc nào chạy ở precommit, việc nào chỉ chạy sau commit, và hệ quả khi transaction rollback
sources:
  - services/farmnet/src/farmnet_event_bus/models/agreement.py
  - services/farmnet/src/farmnet_event_bus/models/event_message.py
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - services/farmnet/docs/conventions.md
---

## Khởi động

```reveal
title: Phiếu chi chờ duyệt viết thế nào, nút gọi gì?
toconfirm (To approve); nút gọi method `action_*` ở server, kiểm điều kiện rồi đổi trạng thái.
```

```reveal
title: groups= trên nút có chặn gọi qua API?
Không, chỉ ẩn nút; server phải tự kiểm (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:19-30`).
```

## Hiểu

Ba ý: module khai báo model ra sao, code chạy với quyền ai, việc gì xảy ra quanh commit.

```tree
title: Một module Odoo, từ trên xuống
Module | một thư mục, ví dụ farmnet_event_bus
  __manifest__.py | tên, version, depends, file data
  models/ | model mới (_name) hoặc mở rộng (_inherit)
    Field | stored hay không, compute, related, inverse
    Method | action_* cho nút; override create, write
  views/ | XML: form, tree, action, menu
  security/ | group, ACL, record rule
  data/ | ir.cron, sequence, mặc định
  migrations/<version>/ | chạy khi version manifest tăng
```

### 1. Module và model

| Thứ | Luật | Ví dụ |
|---|---|---|
| `depends` | Dùng field module khác thì khai báo | `services/farmnet/src/farmnet_event_bus/__manifest__.py:18-32` |
| `_name` một mình | Tạo model mới | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:53-58` |
| `_inherit` cùng `_name` | Mở rộng, không tạo bảng | `services/farmnet/src/farmnet_event_bus/models/agreement.py:20-22` |
| `version` | Quên tăng thì `UndefinedColumn` | `services/farmnet/docs/conventions.md:146-147` |

| Kiểu field | Có cột? | Ví dụ |
|---|---|---|
| Thường | Có | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:531-540` |
| `related` | Chỉ khi `store=True` | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:276-278` |
| `compute` | Chỉ khi `store=True` | `services/farmnet/src/farmnet_event_bus/models/agreement.py:24-49` |
| `compute` + `inverse` | Tuỳ `store` | `services/farmgate/salefarmgate/farmdigital_buy/models/purchase_line.py:31-36` |

| Decorator, XML | Chạy khi | Ví dụ |
|---|---|---|
| `@api.constrains` | Mỗi lần lưu | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1456-1470` |
| `@api.onchange` | Chỉ trên form | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:828-844` |
| `inherit_id` + `xpath` | Sửa view gốc | `services/farmnet/src/farmnet_sale_order/views/disbursement_views.xml:341-349` |

### 2. Recordset và môi trường chạy

| Thứ | Nghĩa | Ví dụ |
|---|---|---|
| `self` | Không, một hay nhiều bản ghi | |
| `self.env` | Cursor, user, context | `services/farmnet/src/farmnet_event_bus/models/event_message.py:149` |
| `.sudo()` | Bỏ ACL; `env.uid` giữ nguyên | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2431-2438` |
| `.with_user(user)` | Đổi user hiện tại | `services/farmnet/src/agreement/controllers/agreement.py:231-236` |
| `.with_context(...)` | Thêm cờ cho code dưới | `services/farmnet/src/farmnet_event_bus/models/customer_event_handler.py:209-216` |
| Override `write` | Đọc trạng thái cũ trước `super()` | `services/farmnet/src/farmnet_event_bus/models/agreement.py:117-125` |

> [!trap] Phiếu chi FarmGate: `write()` đổi `status` ngoài sudo ném `AccessError`; chỉ `_guard_transition` rồi `_write_status` được đổi (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:4667-4674`).

### 3. Vòng đời một transaction

```seq
title: Duyệt một hợp đồng FarmNet, theo transaction
actors: api=Controller | ag=agreement | cr=Cursor | msg=event.message | bus=Service Bus
api -> ag: action_approve() @ services/farmnet/src/agreement/controllers/agreement.py:231-236 :: User người duyệt, dưới sudo.
ag -> cr: precommit.add(publish) @ services/farmnet/src/farmnet_event_bus/models/agreement.py:94-98 :: Chỉ ghi id, chưa phát.
note ag, cr: Nhiều approver trong một transaction vẫn một sự kiện
== Precommit ==
cr -> ag: _publish_pending_approval_events @ services/farmnet/src/farmnet_event_bus/models/agreement.py:100-109
ag -> msg: publish() tạo dòng pending @ services/farmnet/src/farmnet_event_bus/models/event_message.py:159-181 :: Outbox cùng transaction với hợp đồng.
== Sau commit ==
cr -> msg: postcommit gửi @ services/farmnet/src/farmnet_event_bus/models/event_message.py:223-266 :: Gửi hỏng thì dòng vẫn pending cho cron.
msg ->> bus: agreement.changed
```

| Điểm | Rollback? | Ví dụ |
|---|---|---|
| Savepoint | Chỉ phần bên trong | `services/farmgate/salefarmgate/farmdigital_product/models/tc_services_sync.py:314-331` |
| Precommit | Có | `services/farmnet/src/farmnet_event_bus/models/agreement.py:94-109` |
| Postcommit | Không | `services/farmnet/src/farmnet_event_bus/models/event_message.py:223-266` |
| `ir.cron` | Việc nền, thử lại mỗi phút | `services/farmnet/src/farmnet_event_bus/data/ir_cron_data.xml:13-23` |

| Công cụ | Lệnh |
|---|---|
| Developer `?debug=1` | Xem tên field, view |
| Shell FarmGate | `make odoo-shell` (`services/farmgate/Makefile:424-425`) |
| Shell FarmNet | `make shell` (`services/farmnet/Makefile:820-821`) |

## Làm

```reveal
title: 1. Dời to_notify xuống sau super().write(vals) thì sao?
Mọi bản ghi đã là `to_review`, không hợp đồng nào được báo (`services/farmnet/src/farmnet_event_bus/models/agreement.py:117-125`).
```

```reveal
title: 2. Test payment.sudo().action_approve() xanh chứng minh gì về quyền?
Không gì; test quyền phải chạy `with_user(...)` (`services/farmnet/REVIEW.md:16-22`).
```

```reveal
title: 3. Sự kiện đã vào precommit rồi constraint khác ném lỗi?
Transaction rollback, Service Bus không nhận gì (`services/farmnet/src/farmnet_event_bus/models/event_message.py:234-238`).
```

## Kiểm tra

```quiz
? _name = "agreement", _inherit = ["agreement", "event.mixin"] làm gì?
- Tạo bảng agreement mới
+ Mở rộng agreement có sẵn
- Tạo model con lưu sự kiện
! `_inherit` cùng `_name` là mở rộng tại chỗ (`services/farmnet/src/farmnet_event_bus/models/agreement.py:20-22`).

? SQL đọc invoice_date báo không có cột. Vì sao?
- Field vừa bị đổi tên
- Bảng nằm ở schema dataservice
+ Related không store nên không cột
! `invoice_date` là related `store=False` (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:276-278`).

? Luật phải đúng cả khi ghi qua API. Đặt ở đâu?
+ @api.constrains
- @api.onchange
- invisible trên nút
! Onchange chỉ chạy trên form (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1456-1470`).

? Sao gửi Service Bus ở postcommit?
- Service Bus chỉ nhận từ cron
- Postcommit chạy nhanh hơn
+ Transaction còn có thể rollback
! Gửi trước commit có thể phát sự thật DB không giữ (`services/farmnet/src/farmnet_event_bus/models/event_message.py:223-238`).
```

## Đọc thêm

- `services/farmnet/src/farmnet_event_bus/models/event_message.py`: precommit, postcommit, savepoint.
- [Odoo 16: ORM API](https://www.odoo.com/documentation/16.0/developer/reference/backend/orm.html): tra recordset, field.
