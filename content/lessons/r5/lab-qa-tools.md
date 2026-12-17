---
id: lab-qa-tools
title: Công cụ QA có sẵn trong repo
level: practice
kind: lab
minutes: 35
roles: [qa]
prereq: [lab-setup-tc-api, lab-test-tiers]
summary: Năm công cụ test có sẵn trong tc-api, mỗi cái chạy ở đâu và ai cấp; ba cách xử lý thời gian khi không có đồng hồ giả; chờ sự kiện bằng điều kiện thay vì ngủ.
owner_team: farmgate
verified: 2026-12-02
goals:
  - Nói được mỗi công cụ (e2e FarmHub, Playwright FarmHub, Playwright FarmGate, Playwright Odoo, fakebank) chạy ở đâu, cần gì, và bắt được rủi ro nào
  - Lấy token cho một persona e2e và gọi API FarmHub trong e2e-runner
  - Viết hai dòng table test cho mốc 17:00 UTC của DPD và chạy chúng
  - Chọn đúng một trong ba kỹ thuật thời gian cho một kịch bản cho trước
sources:
  - integration/e2e/README.md
  - integration/e2e/odoo/README.md
  - services/farmgate/frontend/playwright.config.ts
  - services/bank-service/cmd/fakebank/main.go
  - integration/helpers/poll.go
---

## Khởi động

```reveal
title: make e2e-up có container nào, có FarmNet không?
Postgres, tc-services, farmhub, Firebase Auth emulator, Service Bus emulator, sqledge, e2e-runner; không có FarmNet, FarmLink, FarmGate (`integration/e2e/README.md:35-45`).
```

```reveal
title: Test nào bắt lỗi bỏ múi giờ ở DPD?
Subtest "vn day boundary straddle" của `TestDPD`: 20:00 UTC ngày 8/7 là 9/7 ở Việt Nam, DPD là 1 (`services/tc-services/internal/disbursement/domain/dpd_test.go:25`).
```

## Hiểu

Câu đầu tiên với mọi công cụ: **nó chạy ở đâu, ai cấp chỗ đó**.

```tree
title: Công cụ QA theo chỗ chạy
Công cụ QA | chạy ở đâu, ai cấp
  Laptop của bạn | tự dựng, dữ liệu tổng hợp
    make e2e-up | tc-services, FarmHub, persona
    farmhub-remix-e2e | Playwright FarmHub web, trong e2e-runner
    fakebank | ngân hàng DEMO giả
    Playwright FarmGate fixtures | không cần Odoo
  Stack FarmGate local | mentor cấp artifact build
    Playwright FarmGate live | make seed-foundation
  Máy mentor cấp | Linux, Docker cục bộ, Azure
    Playwright Odoo FarmNet, FarmLink | chỉ chạy trên VM test
    bank-service gateway, FarmLink | nơi fakebank nối vào
```

| Công cụ | Dữ liệu | Bắt rủi ro |
|---|---|---|
| e2e FarmHub (`tc-api:Makefile:218-259`) | `SeedDemoOrg`: 11 user, 7 org-unit, 14 khách, 1 kỳ kế hoạch (`integration/e2e/README.md:113-124`) | Quyền theo vai, dư nợ, DPD |
| farmhub-remix-e2e (`integration/e2e/runner/scripts/run-e2e-ci.sh:151-156`) | Cùng seed, ba user (`services/bizapp_next/apps/farmhub-remix-e2e/e2e/README.md:63-69`) | Màn hình AM hiện sai |
| Playwright FarmGate (`services/farmgate/frontend/playwright.config.ts:7-15`) | `fixtures`: API giả; `live`: `make seed-foundation` (`services/farmgate/frontend/README.md:223-238`) | Desktop, mobile; `live` lệch API thật |
| Playwright Odoo (`integration/e2e/odoo/README.md:15-17`) | Postgres tmpfs, không dump production (`integration/e2e/odoo/README.md:19-23`) | Quyền ở server, AccessError (`integration/e2e/odoo/README.md:44-52`) |
| fakebank (`services/bank-service/Makefile:50-55`) | Một case sao kê, một file số dư | Nhiều trang, 429, 503, timeout, chữ ký sai |

| Bẫy | Thực tế |
|---|---|
| fakebank để test tiền FarmGate | Không: chỉ chuỗi trả nợ FarmLink ([Khách trả nợ](#l-flow-repayment-story)) |
| Tiền FarmGate | Test bằng giấy báo Treasury nhập |
| Alias `qac`, `manager-hub1` (`integration/e2e/README.md:59`) | `token.sh` chỉ có tám alias (`integration/scripts/token.sh:22-29`) |
| `bun run --cwd apps/farmhub-remix-e2e e2e` trong README | Gói chỉ có `test` (`services/bizapp_next/apps/farmhub-remix-e2e/package.json`) |

### Thời gian: không có đồng hồ giả, có ba kỹ thuật

Stack e2e không đặt được giờ giả cho server. Quá hạn đổi lúc 17:00 UTC.

| Kỹ thuật | Ví dụ trong repo | Dùng khi |
|---|---|---|
| (a) Dời dữ liệu | Seed `due_date` từ hôm nay (`integration/seed/demo_org.go:1572`) | "Quá hạn N ngày" đầu-cuối |
| (b) Table test giờ cố định | `TestDPD` truyền `now` (`services/tc-services/internal/disbursement/domain/dpd_test.go:11-38`) | Mốc tới phút: 16:59, 17:01 |
| (c) Đồng hồ trình duyệt | `page.clock.setFixedTime` (`services/farmgate/frontend/tests/e2e/fixtures/support/design-capture.ts:33`) | Chỉ hiển thị; server giờ thật |

```facts
title: Seed theo ngày UTC, quá hạn theo ngày Việt Nam
! 17–24h UTC :: "ngày mai" của seed là "hôm nay" ở Việt Nam
DPD 0 :: D3, thay vì −1
DPD 6 :: D2, thay vì 5
```

### Chờ sự kiện bằng điều kiện, không bằng sleep

`sleep 2` xanh nhờ may, đỏ khi máy chậm.

| Chỗ | Cách chờ |
|---|---|
| Go | `helpers.PollUntil` lặp tới `true` (`integration/helpers/poll.go:9-15`), chu kỳ 500 ms (`integration/order_suite_test.go:134`) |
| Playwright FarmHub | Chờ URL, nút, dòng bảng (`services/bizapp_next/apps/farmhub-remix-e2e/e2e/README.md:48`) |

## Làm

```lab
title: Bốn công cụ trên laptop, một công cụ xem qua
env: Xong [Dựng máy (3/3)](#l-lab-setup-tc-api), Docker chạy, ở gốc worktree tc-api, có Bun 1.4.5
1. Dựng stack e2e và vào runner
$ make e2e-up
$ make e2e-shell
= Dấu nhắc bash trong container e2e-runner, workspace ở /workspace
2. Gọi API FarmHub bằng token admin
$ cd /workspace
$ curl -H "Authorization: Bearer $(./integration/scripts/token.sh admin)" http://farmhub:8080/api/v2/admin/org-units
= JSON danh sách org-unit, có R1, R2 và Hub 1 tới Hub 4
? Lỗi "Unknown alias": chỉ có admin, ceo, manager-north, manager-south, am-hub1 tới am-hub4.
3. Gọi lại bằng token am-hub4
$ curl -s -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer $(./integration/scripts/token.sh am-hub4)" http://farmhub:8080/api/v2/admin/org-units
= Một mã HTTP. Ghi lại, rồi tìm trong services/farmhub chỗ quyết định mã đó
4. Chạy test DPD đầu-cuối
$ cd /workspace/integration && go test -count=1 -run TestE2E_PlanningDPD ./...
= ok github.com/Techcoop-vn/tc-api/integration
5. (Tuỳ chọn, 15–25 phút) Chạy cả chuỗi như CI
$ /workspace/integration/e2e/runner/scripts/run-e2e-ci.sh
= Go test xanh, build web, seed lại, "Running Playwright", báo cáo Playwright cuối cùng
? Script tự bật web ở cổng 5173; chạy riêng thì cần web ở E2E_BASE_URL.
6. Thoát runner, thêm hai dòng vào TestDPD theo bài tập dưới, rồi chạy
$ exit
$ cd services/tc-services
$ go test -race -v -run TestDPD ./internal/disbursement/domain/
= Tám subtest PASS, có hai subtest mới của bạn
7. Playwright FarmGate chế độ fixtures
$ cd ../farmgate/frontend
$ bun install --frozen-lockfile
$ bun run test:e2e:fixtures
= Playwright chạy hai project desktop-chromium và mobile-chromium, báo cáo HTML ở playwright-report
? Thiếu trình duyệt: chạy bun run playwright install chromium.
8. Chạy fakebank, hỏi số dư từ terminal khác
$ cd ../../bank-service
$ make fakebank
$ curl "http://127.0.0.1:9090/balance?account=0011001234567"
= Dòng "fake bank serving case ..." ở terminal đầu; JSON có working 1000000, available 900000, locked 100000 và as_of
? Dừng bằng Ctrl-C; tắt stack bằng make e2e-down.
9. Playwright Odoo không chạy trên laptop: đọc Coverage mapping, xin mentor `result.json` gần nhất
= Bạn nói được bộ FarmLink kiểm quyền gì, và state của lần chạy là passed, failed hay error
```

Lệnh lấy từ `integration/e2e/README.md:51-55`, `tc-api:Makefile:242-259`, `services/farmgate/frontend/README.md:212`. Bộ Odoo coi zero test, skipped, flaky là không qua (`integration/e2e/odoo/README.md:28`).

### Bài tập: hai dòng cho mốc 17:00 UTC

Trường: `name`, `now`, `dueDate`, `want`, `wantOK` (`services/tc-services/internal/disbursement/domain/dpd_test.go:13-19`). Hạn `"2026-07-08"`, lúc 16:59 và 17:01 UTC: DPD bao nhiêu?

```reveal
title: Đáp án
16:59 UTC: DPD = 0. 17:01 UTC đã là 9/7 ở Việt Nam: DPD = 1.

    {"16:59 UTC still due day in VN", time.Date(2026, 7, 8, 16, 59, 0, 0, time.UTC), "2026-07-08", 0, true},
    {"17:01 UTC first overdue day in VN", time.Date(2026, 7, 8, 17, 1, 0, 0, time.UTC), "2026-07-08", 1, true},

Đổi `now.In(vnLoc)` thành `now.In(time.UTC)`: dòng 17:01 đỏ, 16:59 vẫn xanh.
```

### Bài tập: chọn kỹ thuật thời gian

| # | Kịch bản: chọn (a), (b) hay (c), vì sao? |
|---|---|
| 1 | Màn hình AM cảnh báo khách quá hạn 5 ngày |
| 2 | Đến hạn hôm nay, chưa quá hạn lúc 23:59 |
| 3 | Nhãn "Hôm nay" FarmGate đổi khi sang ngày |

```reveal
title: Đáp án
1. (a) seed hôm nay trừ 5 ngày. 2. (b) `now` cố định. 3. (c), trừ khi nhãn tính ở server thì (a).
```

```check
title: Xong lab khi
- [ ] Ghi mã trả về của admin và am-hub4
- [ ] TestE2E_PlanningDPD xanh
- [ ] Hai dòng 16:59, 17:01 xanh, đỏ đúng khi bỏ múi giờ
- [ ] Bộ fixtures FarmGate chạy xong
- [ ] fakebank trả số dư
- [ ] Nói được công cụ nào không chạy trên laptop
```

## Kiểm tra

```quiz
? Bộ Playwright FarmNet ở integration/e2e/odoo chạy ở đâu?
- Laptop, qua Docker context từ xa
+ VM test Linux của mentor
- Trong e2e-runner của make e2e-up
! Cần Docker socket cục bộ và `az login` (`integration/e2e/odoo/README.md:15-17`).

? Kiểm FarmGate ghi Paid khi tiền đã đi: dùng fakebank?
- Được, FarmGate nghe sự kiện ngân hàng
+ Không, FarmGate ghi theo giấy báo Treasury
- Được, nếu bật cờ đọc bank-service
! fakebank chỉ nối chuỗi trả nợ FarmLink.

? Test chờ 1500 ms sau khi bấm Lưu. Sai ở đâu?
- Không sai nếu xanh ba lần liền
- Nên tăng lên 5000 ms cho CI chậm
+ Nên chờ điều kiện, như dòng mới hiện
! Cấm ngủ cố định (`services/bizapp_next/apps/farmhub-remix-e2e/e2e/README.md:48`).

? page.clock.setFixedTime sang ngày mai, kiểm quá hạn từ API. Có nghĩa?
+ Không, API vẫn tính theo giờ thật
- Có, Playwright đổi giờ cả server
- Có, nếu chạy trong e2e-runner
! Đồng hồ trình duyệt chỉ hợp cho hiển thị.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `integration/e2e/README.md` | Stack, persona, thêm test mới |
| `integration/e2e/odoo/README.md` | Dữ liệu, coverage bộ Odoo |
| `services/farmgate/frontend/README.md` | Playwright live, fixtures |
