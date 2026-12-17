---
id: lab-odoo-farmgate
title: Chạy FarmGate local và đọc một đơn trong DB
level: practice
kind: lab
minutes: 30
roles: [odoo, data, qa]
prereq: [svc-farmgate, lab-setup-tc-api, odoo-framework-primer]
summary: Dựng stack FarmGate trong một worktree, nạp dữ liệu bằng make seed-foundation, mở một đơn bán trên Odoo rồi đọc chính đơn đó bằng psql và odoo-shell, chạy một test trên DB test riêng.
owner_team: farmgate
verified: 2026-12-02
goals:
  - Dựng được stack FarmGate của riêng một worktree và nói được cổng, tên project, tên DB của nó
  - Nạp dữ liệu bằng make seed-foundation, đăng nhập và mở đơn SYN-SO-1042
  - Đọc cùng một đơn ở ba chỗ (form Odoo, bảng farmdigital_sales_sales, odoo-shell) và giải thích vì sao status hiện Quotation nhưng lưu quote
  - Chạy make test-init rồi make test-module cho một test class, và nói được DB test được nhân từ đâu
sources:
  - services/farmgate/Makefile
  - services/farmgate/README.md
  - services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/scenario_seed.py
  - services/farmgate/docker/odoo/scripts/entrypoint.py
  - tc-api:Makefile
---

## Khởi động

```reveal
title: Model đơn bán FarmGate tên gì, bảng nào?
`farmdigital_sales.sales`, bảng `farmdigital_sales_sales` (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:22`).
```

```reveal
title: Sao không dùng dump production trên laptop?
Dump chứa dữ liệu cá nhân thật; dùng `make seed-foundation` ([Dựng máy (3/3)](#l-lab-setup-tc-api)).
```

## Hiểu

```seq
title: Stack FarmGate trong worktree, từ rỗng tới đọc một đơn
actors: me=Bạn | mk=make | odoo=Odoo container | pg=Postgres container
== Dựng stack ==
me -> mk: make add-worktree TARGET=farmgate @ tc-api:Makefile:387-397 :: Tạo worktree trong .worktrees/ rồi make setup.
me -> mk: make init, make build @ services/farmgate/Makefile:254-256 :: build cần hai zip ngoài Git.
mk -> pg: make run: docker compose up @ services/farmgate/Makefile:275-292 :: Có .claude/salefarmgate-db.dump ở checkout chính thì nạp vào DB rỗng.
odoo -> pg: DB rỗng: cài base và mọi module @ services/farmgate/docker/odoo/scripts/entrypoint.py:655-665 :: Không có demo data.
me -> mk: make seed-foundation @ services/farmgate/Makefile:535-543 :: Mật khẩu persona lấy từ FARMGATE_E2E_PASSWORD.
odoo -> pg: ghi công ty, đối tác, persona, 2 SO @ services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/scenario_seed.py:928-950
== Đọc một đơn ==
me -> odoo: mở SYN-SO-1042 trên form
me -> pg: make dbshell, SELECT @ services/farmgate/Makefile:431-432
me -> odoo: make odoo-shell, search() @ services/farmgate/Makefile:434-435
== Test ==
me -> pg: make test-init @ services/farmgate/Makefile:524-531 :: Sao DB đang chạy thành salefarmgate_test.
me -> odoo: make test-module MOD=... @ services/farmgate/Makefile:550-552 :: Chạy trên DB test, không chạm DB đang dùng.
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| Stack worktree | Project `sfg-...`, cổng 8148–8167 rồi 8700–8779 | `services/farmgate/Makefile:80-96` |
| Checkout chính | `salefarmgate`, cổng 8077 | `services/farmgate/README.md:1255-1262` |
| Persona seed | `farmgate-e2e@example.test` và sáu persona | `services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/scenario_seed.py:734-751` |
| Đơn seed | `SYN-SO-1042`, `SYN-SO-1043` ở `quote (Quotation)` | |

> [!trap] Đóng phiên Claude Code thì hook `SessionEnd` chạy `make clean`, xoá DB (`services/farmgate/README.md:1295-1313`).

## Làm

```lab
title: Từ worktree rỗng tới một đơn đọc được ở ba chỗ
env: macOS, Docker chạy, xong [Dựng máy (3/3)](#l-lab-setup-tc-api), ở gốc checkout chính `tc-api`, có quyền artifact build FarmGate hoặc hai file zip từ mentor
1. Kiểm không có dump chung trên máy
$ ls services/farmgate/.claude/salefarmgate-db.dump
= ls báo No such file or directory
? File có: dừng, hỏi mentor trước khi make run.
2. Tạo worktree cho lab
$ make add-worktree BRANCH=chore/lab-farmgate-ten-ban TARGET=farmgate
= Có .worktrees/chore-lab-farmgate-ten-ban; "SKIP: no shared farmgate secrets" là bình thường khi chưa có secret
? Worktree tạo từ HEAD checkout chính; rebase lên origin/main nếu cần (`plugins:plugins/techcoop-workflow/skills/ship-loop/references/farmgate.md:23-24`).
3. Vào service, tạo .env, xem stack
$ cd .worktrees/chore-lab-farmgate-ten-ban/services/farmgate
$ make init
$ make info
= Project dạng sfg-..., Odoo http://localhost:<cổng> với cổng trong 8148–8167, DB salefarmgate
4. Build image Odoo (một lần cho mọi worktree)
$ make build
= Dòng cuối Built salefarmgate:<sha>
? "docker/odoo/odoo_16.0.20221222.zip not found": xin mentor zip, đặt vào docker/odoo/ (`services/farmgate/Makefile:140-145`).
5. Khởi động stack, chờ Odoo cài DB rỗng
$ make run
$ make logs-odoo
= make run in Odoo → http://localhost:<cổng>; log có "Fresh DB detected" rồi "Fresh DB initialisation complete". Ctrl+C thoát log
? Lần đầu lâu; thấy trang /web/login là xong.
6. Nạp kịch bản foundation, đặt mật khẩu persona
$ FARMGATE_E2E_PASSWORD='mat-khau-tu-dat' make seed-foundation
= In "FarmGate foundation scenario seeded", user farmgate-e2e@example.test, sáu dòng role persona, các dòng party, product, lead
? Quên FARMGATE_E2E_PASSWORD thì chạy lại kèm biến; script không nhân đôi (`services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/scenario_seed.py:58-66`).
7. Đăng nhập /web/login bằng farmgate-e2e@example.test, mở Sales, Sales Order, SYN-SO-1042
= Form Code SYN-SO-1042, trạng thái Quotation, khách là đối tác của kịch bản
? Không thấy menu Sales: nhầm user, cần `farmdigital_access.group_sale_read` (`services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/scenario_seed.py:821-840`).
8. Đọc đơn trong Postgres (SQL dưới lab)
$ make dbshell
= Hai dòng SYN-SO-1042, SYN-SO-1043 có status quote; câu thứ hai trả 0 dòng
9. Đọc bằng ORM (Python dưới lab)
$ make odoo-shell
= In ['quote', 'quote']
10. Tạo DB test, chạy một test
$ make test-init
$ make test-module MOD=farmdigital_sales TAGS=/farmdigital_sales:TestChatterReadAccess.test_sales_reader_posts_a_note_but_cannot_write
= Test DB ready: salefarmgate_test; dòng tổng kết của Odoo báo 0 failed, 0 error(s)
? Đổi dữ liệu thì gõ lại make test-init (`services/farmgate/Makefile:551`).
11. Nạp lại module như sau khi sửa
$ make update-module MOD=farmdigital_sales
= Module 'farmdigital_sales' updated. Odoo khởi động lại
12. Dừng stack, giữ dữ liệu
$ make stop
= Container dừng; make run lần sau dùng lại dữ liệu cũ
```


```sql
-- Bước 8
SELECT s.id, s.sales_id, s.status, s.company_export, p.name AS customer
  FROM farmdigital_sales_sales s
  JOIN res_partner p ON p.id = s.customer
 WHERE s.sales_id LIKE 'SYN-SO-%';

SELECT code, move_type, status, ref_document
  FROM farmdigital_stock_move
 WHERE ref_document = 'SYN-SO-1042';
```


```python
# Bước 9
env['farmdigital_sales.sales'].search([('sales_id', 'like', 'SYN-SO-')]).mapped('status')
```


### Câu hỏi sau lab

```reveal
title: 1. SQL thứ hai trả 0 dòng. Phiếu giao gắn đơn bằng gì?
Báo giá chưa có phiếu giao; phiếu gắn qua `ref_document`, Char chứa mã đơn, không khoá ngoại (`services/farmgate/salefarmgate/farmdigital_stock/models/move.py:1054`).
```

```reveal
title: 2. DB lưu quote, form hiện Quotation. So với giá trị nào?
Key `quote`, vì nhãn có thể đổi hay được dịch (`services/farmgate/salefarmgate/farmdigital_sales/models/sales.py:70-79`).
```

```reveal
title: 3. Mở cổng 8077 không thấy Odoo. Vì sao?
8077 là checkout chính; xem cổng worktree bằng `make info` (`services/farmgate/CLAUDE.md:41-47`).
```

```check
title: Xong lab khi
- [ ] Có kết quả make info :: Tên sfg-... và cổng
- [ ] Có hai dòng SYN-SO và kết quả odoo-shell
- [ ] Có dòng 0 failed, 0 error(s)
```

## Kiểm tra

```quiz
? make run lần đầu, khi nào DB có dữ liệu không cần seed?
- Luôn, vì sao DB checkout chính
+ Khi có dump chung và DB còn rỗng
- Khi đã chạy make add-worktree
! Không có file thì entrypoint cài DB rỗng (`services/farmgate/Makefile:269-312`).

? Seed xong, không đăng nhập được farmgate-e2e. Vì sao?
- Persona chỉ dùng cho web /v2
- Seed không tạo farmgate-e2e
+ Thiếu FARMGATE_E2E_PASSWORD khi seed
! Script chỉ đặt mật khẩu khi biến có giá trị (`services/farmgate/Makefile:540-543`).

? Chạy test không làm bẩn DB đang dùng?
+ make test-module MOD=farmdigital_sales
- make update-module MOD=farmdigital_sales
- make test
! `test-module` chạy trên `salefarmgate_test` (`services/farmgate/Makefile:550-552`).

? Đồng đội gửi dump prod "cho nhanh". Bạn làm gì?
- Nạp vào worktree vì stack tách biệt
- Nạp rồi test-init cho dữ liệu thật
+ Từ chối, dùng seed-foundation
! test-init còn sao thêm một bản dữ liệu thật (`services/farmgate/Makefile:526-531`).
```

## Đọc thêm

- `services/farmgate/README.md`: Parallel worktrees, Commands.
- `services/farmgate/REVIEW.md`: Test layers, trước [bài sau](#l-lab-odoo-change).
