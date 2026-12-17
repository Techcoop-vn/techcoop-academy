---
id: lab-test-tiers
title: "Ba tầng test: unit, pgtest, integration"
level: practice
kind: lab
minutes: 25
roles: [backend, qa]
prereq: [lab-setup-tc-api]
summary: Chạy một test ở mỗi tầng của tc-services, đều có -race. Unit với mock có đối số cụ thể, repository test trên Postgres thật bằng pgtest, integration test trong e2e-runner. Biết tầng nào bắt lỗi gì, cổng coverage của CI tính trên package nào, và test nào bắt một lỗi DPD lệch múi giờ.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Chạy một unit test, một pgtest và một integration test của tc-services với -race, và đọc được kết quả SKIP của pgtest khi thiếu Docker
  - Làm hỏng một dòng code có chủ đích và chỉ ra test nào đỏ
  - Chọn đúng tầng test cho một lỗi cho trước, kể cả lỗi DPD lệch múi giờ
  - Đọc được bình luận coverage của CI và biết khi nào nó chặn PR
sources:
  - services/tc-services/Makefile
  - services/shared/pgtest/pgtest.go
  - integration/e2e/farmhub/compose/init-farmnet-stubs.sql
  - integration/planning_outstanding_dpd_test.go
  - scripts/compare_package_coverage.sh
  - tc-api:CLAUDE.md
---

## Khởi động

```reveal
title: make test TARGET=tc-services chạy lệnh gì?
`go test -v -race -cover ./...` (`services/tc-services/Makefile:42-43`); CI cũng chạy `-race` (`tc-api:Jenkinsfile:2826`).
```

```reveal
title: Bảng sale_disbursement trong e2e có dữ liệu không?
Không: stub chỉ là bảng rỗng, test tự chèn dòng (`integration/e2e/farmhub/compose/init-farmnet-stubs.sql:1-3`).
```

## Hiểu

```layers
title: Ba tầng test của tc-services, từ nhanh tới thật
Unit :: Domain, application ~ Go thuần, mock struct | Không Docker ~ vài giây
pgtest :: Repository ~ Postgres thật | testcontainers ~ mỗi test một DB sạch
Integration :: Gọi farmhub qua HTTP ~ stack e2e | e2e-runner ~ Firebase, Service Bus giả
```

| Tầng | Ví dụ | Bắt được | Không bắt được |
|---|---|---|---|
| Unit | `TestDPD` (`services/tc-services/internal/disbursement/domain/dpd_test.go:11-38`) | Logic Go, filter sai | SQL, view, kiểu cột |
| pgtest | `TestListCustomerDPDBuckets_StandardOSExcludesFastAndFactoring` (`services/tc-services/internal/disbursement/repository/dpd_buckets_standard_os_test.go:14`) | SQL, view, FK, `now() AT TIME ZONE` | gRPC, xác thực; cột Odoo đã đổi |
| Integration | `TestE2E_PlanningDPD_DueTomorrowNotDPD` (`integration/planning_outstanding_dpd_test.go:106`) | Cả chuỗi tới JSON màn hình AM | Dữ liệu FarmNet, FarmGate thật |

| Khái niệm | Điều phải nhớ | Bằng chứng |
|---|---|---|
| Mock có đối số cụ thể | Tránh `mock.Anything`, so từng trường | `tc-api:CLAUDE.md:118` |
| pgtest | Mỗi test `CREATE DATABASE ... TEMPLATE` | `services/shared/pgtest/pgtest.go:27-29` |
| Bảng stub FarmNet | Odoo đổi cột, stub không đổi: vẫn xanh | `services/tc-services/internal/disbursement/repository/setup_pgtest_test.go:38-42` |
| Thiếu Docker | `t.Skipf`, vẫn in `ok`; tìm `--- SKIP` | `services/tc-services/internal/disbursement/repository/setup_pgtest_test.go:65-73` |

### CI và cổng coverage

| Lane, cổng | Luật | Bằng chứng |
|---|---|---|
| Lane `tc-services` | `-race -coverprofile`, trừ `cmd` | `tc-api:Jenkinsfile:2820-2827` |
| Package PR đổi | Đỏ khi giảm hơn 1 điểm và dưới 90% | `tc-api:Jenkinsfile:2320-2322` |
| Package mới | Phải đạt 80% | `scripts/compare_package_coverage.sh:151-163` |

> [!tip] Test này đỏ khi hành vi nào sai? Skill `test-value-audit` rà test yếu (`plugins:plugins/techcoop-workflow/skills/test-value-audit/SKILL.md:1-4`).

## Làm

```lab
title: Một test mỗi tầng, đều có -race
env: Đã xong [Dựng máy (3/3)](#l-lab-setup-tc-api), Docker đang chạy, đứng ở gốc bản clone `tc-api` trong worktree của bạn
1. Unit: chạy bảng test DPD (`services/tc-services/Makefile:42-43`)
$ cd services/tc-services
$ go test -race -v -run TestDPD ./internal/disbursement/domain/
= Sáu subtest PASS, trong đó có "vn_day_boundary_straddle"
2. Trong `internal/disbursement/domain/dpd.go`, sửa `nowVN := now.In(vnLoc)` thành `nowVN := now.In(time.UTC)`, chạy lại
$ go test -race -v -run TestDPD ./internal/disbursement/domain/
= Chỉ subtest vn_day_boundary_straddle FAIL: 20:00 UTC ngày 8/7 đã là ngày 9/7 ở Việt Nam, DPD phải là 1 mà ra 0
3. Trả code về như cũ
$ git checkout -- internal/disbursement/domain/dpd.go
= git status không còn file sửa
4. pgtest: chạy repository test trên Postgres thật
$ go test -race -v -run TestListCustomerDPDBuckets_StandardOSExcludesFastAndFactoring ./internal/disbursement/repository/
= Lần đầu kéo image pgvector/pgvector:pg17; kết quả --- PASS, không có --- SKIP
? SKIP "pgtest unavailable": Docker chưa chạy.
5. Integration: về gốc, dựng stack e2e, vào runner (`tc-api:Makefile:248-253`)
$ cd ../..
$ make e2e-up
$ make e2e-shell
= Dấu nhắc bash bên trong container e2e-runner
6. Trong runner, chạy hai test DPD màn hình AM
$ cd /workspace/integration && go test -race -count=1 -run TestE2E_PlanningDPD ./...
= ok github.com/Techcoop-vn/tc-api/integration
? Lần đầu chậm vì TestMain dựng seed.
7. Thoát runner, tắt stack
$ exit
$ make e2e-down
```

### Bài tập: test nào bắt lỗi DPD lệch múi giờ?

DPD (số ngày quá hạn) tính ở hai chỗ, cả hai bị bỏ múi giờ; server chạy UTC.

| Chỗ tính | File |
|---|---|
| Go `DPD()` | `services/tc-services/internal/disbursement/domain/dpd.go:98-110` |
| SQL `disbursementAgingExpr` | `services/tc-services/internal/disbursement/repository/disbursement_repository.go:18-30` |

```facts
title: Khoảng lệch khi bỏ múi giờ
0h–7h :: giờ Việt Nam, UTC còn hôm trước
! 0 :: DPD của khoản hạn hôm qua
```

```reveal
title: Đáp án
| Lỗi ở | Test bắt |
|---|---|
| `DPD()` (Go) | `TestDPD`, như bước 2 (`services/tc-services/internal/disbursement/domain/dpd_test.go:25`) |
| Biểu thức SQL | Chỉ pgtest; repo chưa chắc có, chưa có thì nên viết |
| Cả chuỗi | Integration, chỉ đỏ khi chạy trong khoảng lệch 7 tiếng (`integration/planning_outstanding_dpd_test.go:106-140`) |
| Không bắt được | Unit có mock repository |
```

```check
title: Xong lab khi
- [ ] Unit xanh, đỏ khi bỏ múi giờ, xanh lại
- [ ] pgtest PASS, không SKIP
- [ ] Integration xanh trong runner
- [ ] Trả lời bài tập DPD cho mentor
```

## Kiểm tra

```quiz
? Chưa bật Docker, pgtest in ok. Repository test đã chạy chưa?
- Rồi, pgtest chuyển sang sqlmock
- Rồi, testcontainers dùng Postgres nhúng
+ Chưa, test bị SKIP
! `t.Skipf` ở `services/tc-services/internal/disbursement/repository/setup_pgtest_test.go:65-73`.

? Odoo đổi tên cột sale_disbursement. pgtest thế nào?
- Đỏ ngay, pgtest đọc schema Odoo thật
+ Vẫn xanh, bảng là stub tự khai
- SKIP, vì phát hiện schema khác
! Stub phải cập nhật tay (`services/tc-services/internal/disbursement/repository/setup_pgtest_test.go:38-42`).

? Unit test với mock repository. Kiểm thế nào đúng luật?
- Nhận mock.Anything, kiểm gọi một lần
- Bỏ đối số, chỉ kiểm kết quả cuối
+ So từng trường filter mock nhận
! `tc-api:CLAUDE.md:131`.

? Coverage package giảm từ 72% còn 70,5%. Cổng thế nào?
+ Chặn: giảm hơn 1 điểm, dưới 90%
- Qua: chỉ package mới cần 80%
- Qua: integration test bù lại
! `scripts/compare_package_coverage.sh:151-155`.
```

## Đọc thêm

- `tc-api:CLAUDE.md`: Testing, trước test đầu tiên.
- `plugins:plugins/techcoop-workflow/skills/test-value-audit/SKILL.md`: đánh giá bộ test.
