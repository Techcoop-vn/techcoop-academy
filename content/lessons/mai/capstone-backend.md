---
id: capstone-backend
title: "Capstone backend: thiết kế một thay đổi xuyên service"
level: mastery
kind: checkpoint
minutes: 110
roles: [backend]
prereq: [lab-proto-change, adv-contracts, adv-security, adv-reliability, adv-money-correctness, cp-day60]
summary: Capstone là một ticket thật mentor chọn khoảng ngày 60, ship trước ngày 90 - design doc qua design-loop, PR, bằng chứng smoke, ghi chú rollback. Đề dự phòng bên dưới bắt buộc chạm tiền trên proto, migration expand, một loại sự kiện outbox mới, danh sách consumer và kế hoạch rollback khi image lùi mà migration đã chạy.
owner_team: tc-services
verified: 2026-12-03
goals:
  - Viết design doc Job, Approach, Details cho một thay đổi xuyên service, có rollout và rollback
  - Liệt kê đủ consumer của một field proto và một bảng, kể cả bản proto chép Python và warehouse
  - Viết kế hoạch rollback đúng với entrypoint của tc-services khi image lùi mà schema đã đi trước
  - Chứng minh thay đổi bằng test -race ở tầng pgtest và integration, rồi smoke test có đường ghi
sources:
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
  - arch:verification.md
  - arch:principles.md
  - services/tc-services/internal/outbox/routing.go
  - services/tc-services/proto/collectioncase/v1/collectioncase.proto
---

## Khởi động

```reveal
title: 1. Thêm double promised_amount = 11. buf breaking im lặng, đã an toàn chưa?
Chưa: FarmNet, FarmLink dùng proto chép riêng, phải `proto-sync`, `proto-gen` (`services/farmnet/Makefile:973-980`), và CI không build lại lane của họ (`scripts/ci/detect-changes.sh:306-318`). Ôn: [đổi một proto](#l-lab-proto-change), [hợp đồng](#l-adv-contracts).
```

```reveal
title: 2. Tiền đi trên wire bằng double. Test so thế nào?
So trị tuyệt đối với dung sai bám đơn vị nhỏ nhất, không so `== 0`. Ôn: [đúng về tiền](#l-adv-money-correctness).
```

```reveal
title: 3. Gửi lại sau timeout. Bên nhận chống trùng nhờ đâu?
Relay gửi cùng id dòng outbox (`services/tc-services/internal/outbox/relay.go:159-170`); FarmHub ghi `(subscription, envelope_id)` (`services/farmhub/migrations/000003_processed_events.up.sql:8-15`). Ôn: [độ tin cậy](#l-adv-reliability).
```

## Hiểu

Một ticket thật tới production, lớn hơn mốc ngày 60: chạm nhiều service, tiền, migration hoặc sự kiện.

```tree
title: Capstone backend
Capstone | chọn khoảng ngày 60, ship trước ngày 90
  Ticket thật | mentor chọn, ưu tiên
    Design doc | Job, Approach, Details qua design-loop
    PR | test -race đúng tầng, mọi comment có trả lời
    Smoke test | e2e, đường ghi và đọc lại
    Ghi chú rollback | gồm schema, không chỉ image
  Đề dự phòng | khi không có ticket phù hợp
    Tiền trên proto | amount, đơn vị, đồng tiền
    Migration expand | golang-migrate
    Sự kiện mới | outbox, routeTable
    Consumer | proto chép Python, warehouse
  Khảo sát ngày 90 | sau khi mentor chấm
```

| Phần | Bài đã học | Mentor sẽ hỏi |
|---|---|---|
| Tiền | [Đúng về tiền](#l-adv-money-correctness) | Đơn vị, đồng tiền, có cộng lẫn không |
| Hợp đồng | [Đổi một proto](#l-lab-proto-change), [hợp đồng](#l-adv-contracts) | Ai chép proto, ai deploy cùng ai |
| Migration | [Migration tc-services](#l-lab-go-migration) | Image lùi, container có lên không |
| Sự kiện | [Outbox của tc-services](#l-flow-tc-outbox) | Ai nghe, đã vào routeTable chưa |
| Độ tin cậy | [Độ tin cậy](#l-adv-reliability) | Gửi lại, trùng, lỗi giữa chừng |

> [!rule] Rubric chỉ chấm chỗ ticket thật chạm tới; đề dự phòng chạm đủ cả bốn.

## Làm

### Đề dự phòng (bài tập, không phải ticket có thật)

> [!note] Không mở PR cho đề giả định này lên `main` nếu mentor chưa biến nó thành ticket thật.

Khách hứa "thứ Sáu tôi trả 40 triệu" thì số đó chỉ nằm trong ô chữ `plan` của hồ sơ thu hồi (`services/tc-services/migrations/000001_baseline.up.sql:296-305`): không cộng được tổng tuần, không ai được báo.

| Yêu cầu | |
|---|---|
| 1. Proto | Số tiền hứa, đồng tiền vào `CollectionCase` (`services/tc-services/proto/collectioncase/v1/collectioncase.proto:50-62`) và RPC cập nhật |
| 2. Lưu | `dataservice.collection_cases`, migration expand |
| 3. Sự kiện | Loại mới qua outbox khi ghi lời hứa |
| 4. Consumer | Gồm proto chép Python và warehouse |
| 5. Rollout, rollback | Kể cả image lùi khi migration đã chạy |
| 6. Test | `-race` ở pgtest và integration |

### Sản phẩm phải nộp

```check
title: Nộp cho mentor
- [ ] Design doc Job, Approach, Details, có câu đồng ý Job và Approach :: arch:verification.md
- [ ] Bảng consumer: consumer, repo, cách nhận thay đổi, ai deploy
- [ ] Kế hoạch rollout theo thứ tự deploy, rollback có bước schema
- [ ] PR có pgtest và integration -race, output -v không SKIP
- [ ] Báo cáo smoke test e2e, có ghi và đọc lại
- [ ] Ghi chú rollback trong mô tả PR
- [ ] Ticket thật: item Plane ở Done với ba bằng chứng deploy-watch
```

### Gợi ý cách làm

```lab
title: Dựng và chứng minh trên stack e2e
env: Đã xong lab-setup-tc-api, lab-test-tiers; có Docker. migrate, test, lint, archlint chạy trong services/tc-services; e2e-up, e2e-shell ở gốc tc-api
1. Viết design doc trước khi code
$ /design-loop <mã item hoặc "capstone">
= Job một câu không nhắc giải pháp; Approach là phương án đơn giản nhất kèm lý do; Details có bảng consumer
2. Tạo migration bằng công cụ của service
$ make migrate-create NAME=<tên_ngắn>
= Một cặp file up và down mới, HEAD trỏ tới stem mới
3. Kiểm số version và cặp file
$ make migrate-check
= Không lỗi duplicate, HEAD khớp
4. Chạy test của tc-services với -race
$ make test
= ok; có --- SKIP trong output thì pgtest không chạy thật
5. Dựng stack e2e và chạy integration
$ make e2e-up
$ make e2e-shell
= Trong runner: cd /workspace/integration && go test -race -count=1 -run <TênTest> ./... in ok
6. Chạy buf lint qua lint của service và archlint
$ make lint
$ make archlint
= Không lỗi
```

| Target | Ở đâu |
|---|---|
| `test` chạy `go test -v -race -cover ./...` | `services/tc-services/Makefile:42-43` |
| `migrate-create`, `migrate-check` | `services/tc-services/Makefile:144-150` |
| `e2e-up` | `Makefile:242`; integration chạy trong e2e-runner như [ba tầng test](#l-lab-test-tiers) |

```reveal
title: Lời giải mẫu (dành cho mentor)
**Job.** Người thu nợ cần biết khách hứa trả bao nhiêu, đồng tiền nào, để cộng theo tuần và được báo. **Approach.** Thêm hai field vào hợp đồng có sẵn, không thêm service hay bảng (`plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:28-30`).

| Phần | Lời giải | Vì sao |
|---|---|---|
| Proto | `double promised_amount = 11;`, `string promised_currency = 12;` trên `CollectionCase` và request cập nhật | Số chưa dùng; `double` như `DisbursementRecord` (`services/tc-services/proto/disbursement/v1/disbursement.proto:58-61`); đơn vị ghi trong comment |
| Đồng tiền báo cáo | Không lưu số quy đổi; quy đổi lúc đọc bằng `reportfx`, như `cal_*` (`services/tc-services/proto/order/v1/order.proto:132-140`) | `reportfx` là tỷ giá quản trị, không phải kế toán (`services/tc-services/internal/shared/reportfx/reportfx.go:1-7`) |
| Migration up | `ALTER TABLE dataservice.collection_cases ADD COLUMN IF NOT EXISTS promised_amount numeric, ADD COLUMN IF NOT EXISTS promised_currency varchar(3);` không default, cho NULL | Image cũ vẫn chạy trên schema mới (`arch:verification.md:104`) |
| Migration down | `DROP COLUMN IF EXISTS` hai cột | Chỉ khi chắc không còn dữ liệu cần giữ |
| Ghi | Đẩy `updated_at` cùng lúc | Warehouse đọc theo `updated_at` (`dwh:warehouse-v2/dlt_odoo/sources.py:354`) |
| Sự kiện | Hằng số loại mới; thêm vào `routeTable`; `InsertTx` cùng transaction | Danh sách duy nhất (`services/tc-services/internal/outbox/routing.go:26-43`); `TestOutboxEventTypes_MatchesDeclaredEventTypes` bắt loại quên (`services/tc-services/internal/outbox/routing_test.go:96`); `ValidateRouting` chặn khởi động (`services/tc-services/internal/outbox/routing.go:65`) |
| Topic | Domain thu hồi chưa có topic: thêm wiring `cmd/server/main.go`, Terraform, hỏi người chịu trách nhiệm | Không có consumer cụ thể thì bỏ sự kiện |

| Consumer | Repo hoặc đường dẫn | Nhận thay đổi thế nào |
|---|---|---|
| FarmNet | bản chép `services/farmnet/src/grpc/proto/collectioncase/v1/collectioncase.proto` | `proto-sync`, `proto-gen`; CI không chạy lane FarmNet |
| FarmLink | bản chép `services/farmlink/src/data_service/proto/collectioncase/v1/collectioncase.proto` | Chép, sinh lại stub; deploy riêng |
| FarmHub | client Go sinh từ proto tc-services | Build lại cùng tc-services |
| Warehouse | `farmhub_collection_cases` (`dwh:warehouse-v2/dlt_odoo/sources.py:354`) | dbt dùng tới thì thêm; chưa kiểm thì ghi lỗ hổng |
| Bên nghe sự kiện | theo topic được chọn | Chống trùng theo envelope id |

Field mới không làm vỡ consumer cũ; đổi kiểu, đổi tên mới là breaking (`arch:principles.md:32-37`).

| Rollout | |
|---|---|
| 1 | Merge tc-services; migration chạy khi container lên |
| 2 | Preprod: cột có, RPC cũ chạy, relay đi được |
| 3 | Stub FarmNet, FarmLink trong PR riêng nếu cần |
| 4 | Cập nhật warehouse nếu báo cáo cần |

**Rollback khi image lùi mà migration đã chạy.** Entrypoint chỉ chạy `version` và `up` (`services/tc-services/scripts/docker-entrypoint.sh:54-61`); image cũ không thấy version mới, container không lên (`deploy/dev/deploy-anchor.sh:8-11`).

| Bước schema có chủ đích (người có quyền, đã được đồng ý) | |
|---|---|
| Cách 1 | Chạy `down` bằng bộ file mới trước khi lùi image |
| Cách 2 | Đặt lại version cũ, sau khi kiểm cột vô hại |
| Không force mù | Kiểm từng đối tượng (`infra:docs/deployment-operations.md:146-150`) |
| Outbox loại mới còn PENDING | Image cũ đánh FAILED; nói cách phát lại hay bỏ |

| Test | Kiểm gì |
|---|---|
| pgtest repository | Ghi, đọc lại; `updated_at` tăng; một dòng outbox cùng transaction; `-v` không `--- SKIP` |
| Application | Mock có sẵn; số âm, đồng tiền rỗng bị từ chối |
| Integration (e2e-runner, `-race`) | Cập nhật qua farmhub, đọc lại; mẫu `integration/collection_cases_test.go` |
| Tiền | So với dung sai, không `==` |
```

```reveal
title: Dành cho mentor: rubric
Chấm chỗ ticket thật chạm tới; đề dự phòng chấm đủ. Qua khi không "chưa đạt" ở phần bắt buộc.

| Tiêu chí | Đạt | Tốt | Chưa đạt |
|---|---|---|---|
| Job và Approach (bắt buộc) | Job không nhắc giải pháp; dùng hợp đồng có sẵn; có câu đồng ý | Nêu phương án bị loại; cắt phần không consumer | Bắt đầu bằng Details hoặc code |
| Tiền | Có đơn vị, đồng tiền; không lưu số quy đổi | Tỷ giá quản trị khác kế toán | Cộng hai đồng tiền; `==` trên float |
| Hợp đồng và consumer (bắt buộc) | Đủ FarmNet, FarmLink, FarmHub, warehouse | Ghi lỗ hổng; CI không build lane chép | Chỉ kể service import Go |
| Migration | Expand, NULL, `IF NOT EXISTS`, `migrate-check` xanh | Đẩy `updated_at`; version trước main mới nhất | Đổi kiểu, NOT NULL không default |
| Sự kiện | `routeTable`, `InsertTx`, test drift xanh | Hỏi ai nghe trước khi thêm topic | Publish ngoài transaction |
| Rollback (bắt buộc) | Có bước schema; biết container cũ không lên | Số phận dòng outbox loại mới | "Revert PR" là hết |
| Test (bắt buộc) | pgtest, integration `-race`, không SKIP | Thấy test đỏ trên main trước | Chỉ unit test mock repository |
| Smoke và production | Ghi, đọc lại trên e2e; ba bằng chứng deploy-watch | | Chỉ đọc; job SUCCESS |

Sau khi chấm: khảo sát ngày 90, ghi tiến độ, báo bài sai cho owner.
```

### Mentor kiểm gì

| Lúc nào | Mentor kiểm |
|---|---|
| Khoảng ngày 60 | Ticket chạm ít nhất hai trong bốn phần |
| Sau design doc | Job, Approach đúng trước khi code |
| Trên PR | Bảng consumer, rollback, output `-v` |
| Sau phát hành | Ba bằng chứng deploy-watch, item Done |
| Ngày 90 | Chấm rubric và khảo sát |

## Kiểm tra

```quiz
? Migration chỉ thêm cột NULL, ops lùi image. Container có lên?
- Có, cột mới không ảnh hưởng code cũ
+ Không, image cũ không thấy version mới
- Có, entrypoint tự chạy down
! Entrypoint chỉ chạy `version` và `up` (`services/tc-services/scripts/docker-entrypoint.sh:54-61`).

? Quên thêm loại sự kiện vào routeTable. Gì bắt sớm nhất?
- Relay đánh FAILED trên production
+ Test drift outbox đỏ trên máy, CI
- Bên nghe báo không nhận tin
! `TestOutboxEventTypes_MatchesDeclaredEventTypes` so với `routeTable` (`services/tc-services/internal/outbox/routing_test.go:96`); lọt thì relay đánh FAILED (`services/tc-services/internal/outbox/relay.go:132-158`).

? FarmNet cần promised_amount. Ngoài PR tc-services làm gì?
- Không gì, FarmNet import client Go
- Đợi CI chạy lane FarmNet
+ Đồng bộ proto chép, sinh lại stub
! FarmNet sinh từ bản chép (`services/farmnet/Makefile:973-980`); lane không chạy (`scripts/ci/detect-changes.sh:303-305`).

? Ghi promised_amount mà không đổi updated_at. Ai bị ảnh hưởng?
+ Warehouse không thấy dòng đổi
- FarmHub cache số cũ
- Relay bỏ qua vì seq không tăng
! Warehouse đọc incremental theo `updated_at` (`dwh:warehouse-v2/dlt_odoo/sources.py:354`).

? Cần tổng tiền hứa trong tuần, một đồng tiền. Lưu gì?
- Số đã quy đổi hôm ghi
+ Số gốc và đồng tiền gốc
- Chỉ số quy về VND
! Đơn hàng giữ `*_base`, tính `cal_*` lúc đọc (`services/tc-services/proto/order/v1/order.proto:132-140`).

? pgtest in ok sau migration. Nhìn thêm gì trước khi ghi Claims?
- Coverage repository có tăng
- Thời gian test dưới ngưỡng CI
+ Output -v có --- SKIP không
! Migration lỗi làm pgtest skip mà vẫn ok (`services/tc-services/internal/disbursement/repository/setup_pgtest_test.go:65-71`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md` | Thứ tự Job, Approach, Details |
| `arch:verification.md` | Hàng migration, contract, Money |
| `infra:docs/deployment-operations.md` | Xử lý dirty version trên một slot |
