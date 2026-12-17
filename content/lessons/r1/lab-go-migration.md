---
id: lab-go-migration
title: "Migration Go của tc-services: thêm, đụng HEAD, lùi"
level: practice
kind: lab
minutes: 30
roles: [backend]
prereq: [lab-go-change, db-layout-ownership]
summary: Tạo một migration golang-migrate cho schema dataservice bằng make -C services/tc-services migrate-create, áp nó trên pgtest, gây và giải một xung đột HEAD giữa hai nhánh, rồi thấy trên stack e2e vì sao lùi image không lùi schema. Biết baseline không lùi được, Dirty database version N nghĩa là gì, khi nào mới dùng migrate-force, và hàng "Persisted data or migrations" của verification đòi gì.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Tạo một cặp migration up/down bằng migrate-create, viết SQL chạy lại được, và chứng minh nó áp được trên pgtest không bị SKIP
  - Giải một xung đột migrations/HEAD bằng cách đổi số, rồi qua migrate-check
  - Giải thích vì sao container tc-services cũ không khởi động được trên database đã có migration mới, và vì sao vậy phải viết migration theo kiểu chỉ thêm
  - Đọc được thông báo Dirty database version N và nêu các bước kiểm trước khi force
sources:
  - services/tc-services/Makefile
  - services/tc-services/scripts/create-migration.sh
  - services/tc-services/scripts/check-migrations.sh
  - services/tc-services/scripts/docker-entrypoint.sh
  - infra:docs/deployment-operations.md
  - arch:verification.md
---

## Khởi động

```reveal
title: tc-services sở hữu schema nào, migrator thấy schema nào?
Sở hữu `dataservice`; migrator chỉ dùng `dataservice`, nên `schema_migrations` nằm ở đó (`services/tc-services/scripts/docker-entrypoint.sh:3-5`).
```

```reveal
title: make lint TARGET=tc-services chạy gì trước golangci-lint?
`migrate-check` và `migrate-check-test`, nên migration sai làm lint đỏ trước Go (`services/tc-services/Makefile:57-58`).
```

```reveal
title: pgtest dựng database thế nào?
Testcontainers dựng Postgres, chạy toàn bộ migrations vào template, mỗi test một bản sao (`services/shared/pgtest/pgtest.go:209-232`).
```

## Hiểu

```seq
title: Một migration, từ tạo tới khởi động
actors: dev=Bạn | mk=make migrate-* | head=migrations/HEAD | pgt=pgtest | ct=Container tc-services | db=Postgres
dev -> mk: migrate-create NAME=... @ services/tc-services/Makefile:144-146 :: Gọi scripts/create-migration.sh.
mk -> head: HEAD+1, cặp up/down rỗng @ services/tc-services/scripts/create-migration.sh:13-48 :: Cấp số kế tiếp, ghi HEAD bằng stem đầy đủ.
dev -> pgt: go test package repository @ services/shared/pgtest/pgtest.go:224-228 :: Migration lỗi thì template thất bại.
pgt --> dev: PASS, hoặc SKIP nếu migration lỗi @ services/tc-services/internal/disbursement/repository/setup_pgtest_test.go:65-71
dev -> mk: migrate-check @ services/tc-services/scripts/check-migrations.sh:82-112 :: Từ chối số trùng, thiếu cặp, HEAD lệch.
== Deploy ==
ct -> db: migrate up @ services/tc-services/scripts/docker-entrypoint.sh:54-61 :: Chạy mỗi lần khởi động khi có MIGRATE_DB_USER, không bao giờ down.
db --> ct: version mới, dirty = false
== Lùi image ==
ct -> db: image cũ chạy migrate up
db --> ct: no migration found for version N @ deploy/dev/deploy-anchor.sh:8-11
note ct, db: Container thoát, schema vẫn ở N
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| HEAD sentinel | Giữ stem mới nhất; hai nhánh đụng khi merge | `services/tc-services/CLAUDE.md:36-40` |
| Expand trước | Cột nullable, không đổi tên, không xoá | `infra:docs/deployment-operations.md:144-146` |
| Dirty database | Migration hỏng giữa chừng; N là version đích | `infra:docs/deployment-operations.md:138-146` |
| Baseline (1) | Down rỗng; `migrate-down` từ chối ở ≤ 1 | `services/tc-services/Makefile:125-133` |

### Gặp dirty: không force mù

```seq
title: Trước khi force
actors: dev=Bạn | ct=Log container | db=Database
dev -> ct: Đọc log container :: Log deploy chỉ nói unhealthy.
dev -> db: So N với migration mới nhất trong repo
dev -> db: Kiểm từng bảng, cột, index migration đó đụng
dev -> db: Force tới version có đủ DDL @ services/tc-services/Makefile:140-142 :: Database dùng chung thì hỏi trước (`plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:80`).
```

### Hàng "Persisted data or migrations" (`arch:verification.md:104`)

| Đòi hỏi | Ở tc-services |
|---|---|
| Đi trước main mới nhất | Rebase, `migrate-check`, trùng thì đổi số |
| Chạy lại vẫn đúng | `IF NOT EXISTS` (`services/tc-services/migrations/000033_add_customer_name_english.up.sql:10-21`) |
| Backfill | Đẩy `updated_at` (`dwh:warehouse-v2/dlt_odoo/sources.py:339-341`); Odoo là `write_date` |
| Extension | Phải có trong Terraform production (`tc-api:REVIEW.md:26-36`) |

## Làm

Làm trong worktree, nhánh `academy/...`, không push. Migration A (`hubs` có trong baseline, `services/tc-services/migrations/000001_baseline.up.sql:1078-1089`):

```sql
-- up
ALTER TABLE dataservice.hubs ADD COLUMN IF NOT EXISTS academy_note text;
-- down
ALTER TABLE dataservice.hubs DROP COLUMN IF EXISTS academy_note;
```

Migration B: cùng mẫu, cột `academy_flag boolean`.

```lab
title: Thêm, đụng HEAD, lùi
env: Đã xong [Sửa một chỗ nhỏ trong Go service](#l-lab-go-change), Docker chạy, ở gốc worktree `tc-api`, git sạch
1. Kiểm trạng thái migration
$ (cd services/tc-services && make migrate-check)
= Migration files are valid; HEAD is <stem mới nhất trên nhánh của bạn>
2. Nhánh A: tạo migration, viết SQL A
$ git switch -c academy/mig-a
$ (cd services/tc-services && make migrate-create NAME=academy_hub_note)
= Ba dòng Created ... .up.sql, Created ... .down.sql, Updated .../HEAD to <N>_academy_hub_note, với N là HEAD cũ cộng 1
3. Áp trên pgtest
$ cd services/tc-services
$ go test -race -v -count=1 -run TestListCustomerDPDBuckets_StandardOSExcludesFastAndFactoring ./internal/disbursement/repository/
= --- PASS, không có --- SKIP
4. Đổi hubs thành hubz trong file up, chạy lại
$ go test -race -v -count=1 -run TestListCustomerDPDBuckets_StandardOSExcludesFastAndFactoring ./internal/disbursement/repository/
= --- SKIP kèm "pgtest unavailable: pgtest: run migrations: ..."; dòng cuối vẫn là ok
? Migration hỏng làm SKIP, không đỏ; sửa lại hubs tới khi PASS.
5. Commit nhánh A
$ cd ../..
$ git add services/tc-services/migrations
$ git commit -m "practice: migration A"
6. Nhánh B rẽ từ trước A, viết SQL B
$ git switch -c academy/mig-b academy/mig-a~1
$ (cd services/tc-services && make migrate-create NAME=academy_hub_flag)
$ git add services/tc-services/migrations
$ git commit -m "practice: migration B"
= Migration B nhận cùng số N với A
7. Kéo A vào B
$ git merge academy/mig-a
= CONFLICT (content): Merge conflict in services/tc-services/migrations/HEAD; chỉ một file xung đột
8. Giải sai: giữ HEAD của B
$ git checkout --ours services/tc-services/migrations/HEAD
$ (cd services/tc-services && make migrate-check)
= migration check: duplicate migration version <N>: <N>_academy_hub_flag, <N>_academy_hub_note
9. Giải đúng: đổi B sang N+1 (6 chữ số), ghi HEAD
$ git mv services/tc-services/migrations/<N>_academy_hub_flag.up.sql services/tc-services/migrations/<N+1>_academy_hub_flag.up.sql
$ git mv services/tc-services/migrations/<N>_academy_hub_flag.down.sql services/tc-services/migrations/<N+1>_academy_hub_flag.down.sql
$ printf '%s\n' <N+1>_academy_hub_flag > services/tc-services/migrations/HEAD
$ (cd services/tc-services && make migrate-check)
= Migration files are valid; HEAD is <N+1>_academy_hub_flag
? HEAD phải là stem đầy đủ của file số lớn nhất, đúng một dòng.
10. Kết thúc merge
$ git add services/tc-services/migrations
$ git commit --no-edit
11. Dựng lại e2e, xem entrypoint áp migration
$ make e2e-up
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml -f integration/e2e/farmhub/docker-compose.ci.yml logs tc-services
= Log có "MIGRATE_DB_USER is set - running tc-services migrations..." và "Migrations completed successfully!"
12. Xem version trong database
$ make e2e-shell
$ psql "$E2E_DB_URL" -c "SELECT version, dirty FROM dataservice.schema_migrations"
$ exit
= version là N+1, dirty là f
13. Lùi image: về nhánh làm việc, dựng lại
$ git switch <nhánh làm việc của bạn>
$ make e2e-up
= make e2e-up lỗi vì tc-services không healthy; log (lệnh bước 11) có "no migration found for version <N+1>" và "Migration failed!"
14. Xoá volume database, dựng lại
$ make e2e-clean
$ make e2e-up
= Stack healthy lại với database mới; build chậm vì cache Go và pnpm cũng bị xoá
15. Dọn nhánh tập
$ git branch -D academy/mig-a academy/mig-b
```

| Nguồn lệnh | Ghi chú |
|---|---|
| `services/tc-services/Makefile:120-153` | `migrate-*` chỉ ở đây, chạy trong thư mục service |
| `services/tc-services/scripts/migrations_test.sh:68-102` | Kịch bản bước 6–9 |
| `integration/e2e/farmhub/docker-compose.ci.yml:22-36` | Volume chỉ mất khi `make e2e-clean` |

### Bài tập 1: dự đoán, không chạy

```reveal
title: 1. Local ở version 1, gõ make migrate-down?
Target từ chối vì baseline không lùi được, không lệnh down nào chạy (`services/tc-services/Makefile:125-133`).
```

```reveal
title: 2. Slot dev dirty version 67, repo mới tới 65?
Thứ khác đã migrate database đó, như nhánh khác deploy vào slot (`plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:57`).
```

```reveal
title: 3. Đổi tên hub_city thành city: sao không RENAME COLUMN?
Image đang chạy và image lùi đều đọc `hub_city`; thêm cột mới trước, xoá cột cũ ở release sau (`arch:verification.md:87-92`).
```

### Bài tập 2: ba dòng bằng chứng cho PR chứa migration A

```reveal
title: Đáp án
- Version: rebase lên main, `migrate-check` sạch.
- Chạy lại: `IF NOT EXISTS`; pgtest PASS, không SKIP.
- Người đọc: cột nullable, không backfill.
```

```check
title: Xong lab khi
- [ ] pgtest PASS với A, SKIP khi làm hỏng :: Vì sao SKIP nguy hiểm hơn FAIL
- [ ] Giải xung đột HEAD, migrate-check sạch
- [ ] Thấy "no migration found for version", phục hồi bằng make e2e-clean
- [ ] Đã xoá academy/mig-a, academy/mig-b
```

## Kiểm tra

```quiz
? Migration có lỗi SQL, pgtest vẫn in ok. Vì sao?
- golang-migrate bỏ qua file lỗi
+ Template hỏng nên test real-DB bị SKIP
- pgtest chỉ chạy baseline
! Helper gọi `t.Skipf("pgtest unavailable: ...")`; chạy `-v`, tìm `--- SKIP` (`services/shared/pgtest/pgtest.go:224-228`).

? Bạn và đồng đội cùng tạo 000066, đồng đội merge trước. Bạn làm gì?
- Giữ 000066, migrate chạy theo tên
- Sửa HEAD về migration đồng đội
+ Đổi file sang 000067, ghi HEAD, migrate-check
! Trùng version là lỗi `duplicate migration version` (`services/tc-services/scripts/check-migrations.sh:82-112`).

? Migration 66 lỗi nghiệp vụ, ops lùi image. Kết quả?
- Image cũ tự chạy down về 65
- Image cũ bỏ qua version cao hơn
+ Container cũ không lên được
! Entrypoint chỉ chạy `version` và `up` (`services/tc-services/scripts/docker-entrypoint.sh:54-61`).

? Slot dev dùng chung dirty version 39. Bước đầu?
- migrate-force VERSION=39 ngay
+ Kiểm từng đối tượng migration 39 đụng
- migrate-force VERSION=38 rồi deploy lại
! Chỉ force version có đủ DDL, hỏi trước (`infra:docs/deployment-operations.md:144-150`).
```

## Đọc thêm

- `services/tc-services/scripts/check-migrations.sh`: luật `migrate-check`.
- `infra:docs/deployment-operations.md`: rollback, dirty.
