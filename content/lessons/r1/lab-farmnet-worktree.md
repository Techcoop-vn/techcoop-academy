---
id: lab-farmnet-worktree
title: Làm việc với FarmNet trong worktree
level: practice
kind: lab
minutes: 25
roles: [odoo, qa]
prereq: [svc-farmnet, lab-setup-tc-api, odoo-framework-primer]
access: mentor-granted
summary: Tạo worktree FarmNet bằng make worktree, nhận DB nhân bản từ stack chính do mentor dựng, mở Odoo qua tên <project>.localhost, upgrade một module, chạy test-fresh, lint và một flow e2e. Biết vì sao dữ liệu FarmNet chưa được về laptop người mới.
owner_team: farmnet-farmlink
verified: 2026-12-02
goals:
  - Tạo được worktree FarmNet đúng chỗ bằng make worktree và mở được Odoo của nó qua make wt-proxy
  - Giải thích được DB của worktree đến từ đâu, và vì sao lab này cần môi trường mentor dựng
  - Phân biệt make test với make test-fresh, và chọn đúng lệnh cho một thay đổi
  - Kể được bốn luật trong AGENTS.md áp lên agent làm việc trong cây FarmNet
sources:
  - services/farmnet/Makefile
  - services/farmnet/README.md
  - services/farmnet/AGENTS.md
  - services/farmnet/docs/remote-development.md
  - docs/odoo-preprod-restore-safety.md
---

> [!note] Lab chạy trên stack mentor dựng vì FarmNet chưa có dữ liệu không-production cho laptop.

## Khởi động

```reveal
title: Thêm field mà không tăng version __manifest__.py. Release thì sao?
Module không được upgrade, cột mới không có, trang lỗi (`services/farmnet/docs/conventions.md:146`).
```

```reveal
title: Dữ liệu stack người mới ở FarmGate đến từ đâu?
`make seed-foundation`, không dữ liệu thật (`services/farmgate/Makefile:535-543`); FarmNet chưa có lệnh tương đương.
```

```reveal
title: TransactionCase không đổi user chạy xanh chứng minh gì về quyền?
Không gì: chạy như superuser (`services/farmnet/REVIEW.md:17-23`).
```

## Hiểu

Worktree FarmNet không có Postgres riêng: một container Odoo trên DB nhân bản trong stack chính (`services/farmnet/README.md:40-43`).

```seq
title: Một worktree FarmNet, từ lúc tạo tới lúc dọn
actors: me=Bạn | canon=Stack chính | wt=Odoo worktree | proxy=Caddy | test=Stack test
== Tạo ==
me -> wt: make worktree BRANCH=... @ services/farmnet/Makefile:1276-1281 :: Vào .claude/worktrees/<tên>.
me -> wt: make up @ services/farmnet/Makefile:500-514 :: Clone DB nếu chưa có, bật Odoo.
wt -> canon: Postgres chính có chạy không? @ services/farmnet/Makefile:1287-1288
canon --> wt: DB nhân bản từ farmnet_service @ services/farmnet/Makefile:1290-1298 :: Sao DB rồi chạy dev-reset.
me -> proxy: make wt-proxy @ services/farmnet/Makefile:1348-1358 :: http://<project>.localhost về cổng worktree.
== Sửa và kiểm ==
me -> wt: make upgrade MODULE=... @ services/farmnet/Makefile:1337-1339
me -> test: make test-fresh MODULE=... @ services/farmnet/Makefile:1045-1063 :: DB mới từ template, không demo.
me -> wt: make e2e-ui FLOW=smoke @ services/farmnet/Makefile:1385-1391 :: Playwright bấm qua flow.
== Dọn ==
me -> canon: make clean @ services/farmnet/Makefile:722-728 :: Xoá DB worktree, gỡ proxy.
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| `make wt-db-clone` | Lấy bản mới, đè dữ liệu bạn tạo | `services/farmnet/README.md:51-52` |
| Neutralize | Tắt cron, mail, khoá API; dữ liệu giữ nguyên | `docs/odoo-preprod-restore-safety.md:21-31` |
| `dev-reset` (chỉ local) | Mật khẩu cục bộ cho `admin`, `login_as_any_user` | `services/farmnet/scripts/post-restore-cleanup.py:10-25` |
| `make test` | Trên DB đang chạy, bản sao dữ liệu thật | `services/farmnet/Makefile:1019-1022` |
| `make test-fresh` | DB mới từ template, không demo | `services/farmnet/Makefile:1024-1043` |
| Dữ liệu stack chính | Dump production qua `make db-refresh` | `services/farmnet/Makefile:941-971` |

> [!rule] Không chạy `setup-local`, `restore` hay `db-refresh` trên laptop; khi FarmNet có seed sạch, lab chuyển về laptop.

| Luật AGENTS.md (`services/farmnet/AGENTS.md:11-19`) | |
|---|---|
| 1 | Tiền tố `rtk` cho lệnh shell |
| 2 | Không tạo, sửa, xoá file bằng terminal |
| 3 | Tìm bằng `rg` |
| 4 | Worktree chỉ bằng `make worktree` |

| Lệnh worktree | Ai dùng | Bằng chứng |
|---|---|---|
| `make add-worktree` ở gốc | FarmGate, service khác | `tc-api:Makefile:387-397` |
| `make worktree` trong `services/farmnet` | FarmNet, tên project `fn-` | `services/farmnet/Makefile:1283-1285` |

## Làm

```lab
title: Một vòng worktree FarmNet trên stack mentor dựng
env: Mentor đã dựng stack chính FarmNet; bạn đứng ở `services/farmnet` của checkout chính, có `caddy` và `uv`.
1. Kiểm stack chính đang chạy
$ make info
$ make ps
= Project farmnet (hoặc tên mentor đặt), DB farmnet_service; container db và odoo ở trạng thái running
? Không có container: báo mentor, không tự dựng.
2. Tạo worktree
$ make worktree BRANCH=chore/lab-farmnet-ten-ban
= >>> Worktree ready: .../.claude/worktrees/lab-farmnet-ten-ban/services/farmnet (branch chore/lab-farmnet-ten-ban)
? Kiểu nhánh: feature/, fix/, chore/, ci/ (`services/farmnet/AGENTS.md:79`).
3. Vào worktree, bật Odoo (đường dẫn theo bước 2 in ra)
$ cd ../../.claude/worktrees/lab-farmnet-ten-ban/services/farmnet
$ make up
= Lần đầu có bước clone DB; dòng cuối Odoo: http://localhost:<cổng> và Database: <tên DB worktree>
? "Worktree and canonical DOCKER_CONTEXT differ": hỏi mentor (`services/farmnet/Makefile:1301-1303`).
4. Gắn tên miền riêng (bắt buộc)
$ make wt-proxy
= >>> Odoo: http://fn-....localhost -> localhost:<cổng>
? Mỗi worktree một tên miền để cookie không đè nhau.
5. Mở http://fn-....localhost, đăng nhập admin bằng mật khẩu trong scripts/post-restore-cleanup.py
= Thấy web client Odoo, menu Sales mở được
6. Upgrade một module
$ make upgrade MODULE=farmnet_stock
= Odoo chạy -u farmnet_stock rồi dừng, log không có dòng ERROR
7. Chạy test trên DB mới
$ make test-fresh MODULE=farmnet_stock
= >>> test-fresh logs: tmp-test-fresh-<thời điểm>-<module>.log, rồi >>> test-fresh duration; lệnh thoát mã 0
? Lần đầu lâu vì tạo DB template.
8. Lint và kiểm format
$ make lint
$ make format-check
= ruff check in All checks passed!; ruff format --check báo các file already formatted, không có file Would reformat
9. Chạy flow e2e smoke
$ uv run --with playwright python -m playwright install chromium
$ make e2e-ui FLOW=smoke
= Dòng PASS cho từng kiểm tra, ảnh chụp trong e2e/output/<thời điểm>/smoke/
? Cài Chromium chỉ lần đầu (`tools/odoo-e2e/README.md:11`).
10. Dọn worktree
$ make clean
$ cd "$(git rev-parse --git-common-dir)/.."
$ git worktree remove .claude/worktrees/lab-farmnet-ten-ban
= DB worktree bị xoá, proxy gỡ, thư mục worktree biến mất
? Docker context từ xa: make remote-tunnel-stop trước khi xoá (`services/farmnet/docs/remote-development.md:51`).
```

### Câu hỏi sau lab

```reveal
title: 1. Vì sao make up đòi stack chính chạy, FarmGate thì không?
DB worktree FarmNet nằm trong Postgres stack chính; FarmGate có Postgres riêng (`services/farmgate/README.md:1255-1262`).
```

```reveal
title: 2. Sửa compute trong farmnet_stock: make test hay test-fresh?
`make test-fresh`: DB sạch, không phụ thuộc bản ghi thật (`services/farmnet/AGENTS.md:69-71`).
```

```reveal
title: 3. Đồng nghiệp đề nghị chạy db-refresh trên laptop bằng quyền az của họ?
Từ chối: tải dump production về máy (`services/farmnet/Makefile:962-969`); làm phần FarmGate của [Một thay đổi Odoo](#l-lab-odoo-change) trước.
```

```check
title: Xong lab khi
- [ ] Dán dòng Worktree ready và URL fn-....localhost
- [ ] Dán hai dòng >>> test-fresh
- [ ] Dán kết quả lint, format-check
- [ ] Dán dòng PASS e2e smoke
- [ ] Đã dọn worktree
```

## Kiểm tra

```quiz
? Tạo worktree FarmNet để sửa lỗi. Lệnh nào đúng?
- make add-worktree ở gốc tc-api
+ make worktree trong services/farmnet
- git worktree add ../fix-so-total
! `services/farmnet/AGENTS.md:19`.

? DB của worktree FarmNet nằm ở đâu?
- Container Postgres riêng
- File SQLite trong worktree
+ Postgres stack chính, tên DB riêng
! `services/farmnet/Makefile:1287-1288`.

? Sau wt-db-clone đăng nhập được admin. Vì sao?
+ dev-reset đặt mật khẩu cục bộ
- Clone tạo lại user admin
- Neutralize đặt lại mọi mật khẩu
! `services/farmnet/scripts/post-restore-cleanup.py:10-25`.

? Vì sao lab FarmNet cần mentor cấp?
- FarmNet cần Kubernetes
+ Chỉ có dump production, chưa có seed sạch
- Worktree chỉ chạy Docker từ xa
! `services/farmnet/Makefile:941-971`.
```

## Đọc thêm

- `services/farmnet/README.md`: Local development.
- `docs/odoo-preprod-restore-safety.md`: gì bị tắt sau khôi phục.
