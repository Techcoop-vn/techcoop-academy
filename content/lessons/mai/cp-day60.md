---
id: cp-day60
title: "Mốc 60 ngày: một thay đổi nhỏ đã vào production có bằng chứng"
level: mastery
kind: checkpoint
minutes: 45
roles: [all]
prereq: [cp-day30]
summary: Mốc ngày 60 chấm bằng chứng thật, không chấm bài viết. Một thay đổi trong track của bạn đã ra production, có test, smoke test và ba bằng chứng deploy-watch. Bài có bộ câu hỏi đan xen các lab đã học, điều kiện qua theo vai, và rubric cho mentor.
owner_team: platform
verified: 2026-12-03
goals:
  - Nộp gói bằng chứng của một thay đổi đã chạy trên production, đủ các mục mentor kiểm
  - Trả lời đúng ít nhất 5/6 câu kiểm tra và 4/5 câu trong track của mình, mỗi câu sai ôn lại đúng bài được chỉ
  - Giải thích bằng lời mình rủi ro lớn nhất của thay đổi đã ship và cách lùi nó
sources:
  - arch:verification.md
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md
  - services/tc-services/internal/outbox/routing.go
---

## Khởi động

Mốc này không thêm kiến thức mới: thứ học từ ngày 21 đã thành việc chạy trên production chưa.

```reveal
title: 1. PR đã merge. Đã có bằng chứng cho mốc này chưa?
Chưa: Done là khi bản phát hành chứa PR đã chạy (`plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:318-321`), với ba khẳng định đúng build, đã rollout, đang phục vụ (`plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:16-22`, [ticket thật đầu tiên](#l-first-real-ticket)).
```

```reveal
title: 2. Smoke test chỉ mở danh sách và thấy đúng. Qua không?
Không, nếu PR chạm đường ghi: phải ghi rồi đọc lại (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:35-36`, [smoke test có bằng chứng](#l-lab-qa-smoke)).
```

## Hiểu

```facts
Gói bằng chứng :: bắt buộc, đã chạy production
30 phút :: nói với mentor về thay đổi đó
5/6 và 4/5 :: câu Kiểm tra và câu trong track
```

Bộ câu hỏi không thay được gói bằng chứng.

```tree
title: Mốc ngày 60 gồm gì
Mốc ngày 60 | mentor xác nhận
  Gói bằng chứng | bắt buộc, theo vai
    Item Plane ở Done | link PR, bản phát hành, deploy-watch
    PR đã merge | test từng đỏ, comment có trả lời
    Smoke test | dữ liệu được phép, có đường ghi
    Bảng giờ | giờ làm và giờ chờ tách riêng
  Buổi nói chuyện 30 phút | trên chính thay đổi đó
    Rủi ro lớn nhất | và cách lùi
    Consumer | ai đọc dữ liệu, sự kiện bạn đổi
  Câu hỏi đan xen | tự kiểm, chỉ bài cần ôn
```

### Điều kiện theo vai

| Vai | Bằng chứng phải có |
|---|---|
| Backend | PR Go, test đúng tầng; ai nghe sự kiện; image lùi, schema không |
| Odoo | Qua [lab sửa module Odoo](#l-lab-odoo-change); PR có migration đúng luật; xong [đối chiếu dư nợ](#l-lab-reconcile-outstanding) |
| Frontend | PR theo DESIGN.md, ảnh desktop và mobile |
| Mobile | PR app; bản app cũ còn chạy có vỡ không |
| Data | Model dbt mới khớp số ứng dụng; xong [đối chiếu dư nợ](#l-lab-reconcile-outstanding) |
| QA | Smoke test PR người khác; một báo cáo lỗi đã chấm |
| Platform | Thay đổi hạ tầng hoặc CI nhỏ; đọc plan Terraform |
| Product | Ticket bạn viết ([lab viết ticket](#l-lab-pm-ticket)) đã ra production, nghiệm thu |

| Tình huống | Kết quả |
|---|---|
| Không có bằng chứng | Chưa qua |
| Ticket kẹt chờ phát hành | Mentor dời mốc; bảng giờ chỉ chỗ kẹt |
| Khoảng ngày 60 | Mentor chọn ticket capstone (phần Milestones) |

## Làm

### 1. Gói bằng chứng

```check
title: Gói bằng chứng ngày 60
- [ ] Item Plane ở Done, kèm link bản phát hành :: Done sau khi bản chứa PR đã chạy
- [ ] Bản thiết kế ngắn: trivial hay cần alignment, lý do :: arch:verification.md
- [ ] PR đã merge, test mới từng đỏ trên main
- [ ] Mọi comment review có trả lời
- [ ] Báo cáo smoke test, ghi nguồn dữ liệu (e2e, seed, môi trường mentor cấp)
- [ ] Ba bằng chứng deploy-watch: đúng build, đã rollout, đang phục vụ
- [ ] Bảng giờ tách giờ làm và giờ chờ
- [ ] Một đoạn: rủi ro lớn nhất và cách lùi
```

### 2. Câu hỏi trong track của bạn

Qua: đúng 4/5 câu của vai mình. Thay đổi chạm vai khác thì đọc cả câu của họ; trả lời sai thì ôn bài được chỉ.

**Backend**

```reveal
title: B1. Loại sự kiện mới vào outbox nhưng quên routeTable?
Relay đánh dấu dòng FAILED ngay lượt đầu (`services/tc-services/internal/outbox/routing.go:26-43`, `services/tc-services/internal/outbox/relay.go:132-158`); `ValidateRouting` khiến service từ chối khởi động (`services/tc-services/internal/outbox/routing.go:58-60`, [outbox của tc-services](#l-flow-tc-outbox)).
```

```reveal
title: B2. Release có migration 66, lùi image. Container cũ có lên?
Không: entrypoint chỉ chạy `version` và `up`, golang-migrate không thấy migration của version đó (`services/tc-services/scripts/docker-entrypoint.sh:54-61`, [migration tc-services](#l-lab-go-migration)).
```

```reveal
title: B3. pgtest in ok dù SQL migration hỏng. Vì sao?
`SetupContainer` trả lỗi và helper gọi `t.Skipf`; chạy `-v` tìm `--- SKIP` (`services/shared/pgtest/pgtest.go:224-228`, `services/tc-services/internal/disbursement/repository/setup_pgtest_test.go:65-71`, [migration tc-services](#l-lab-go-migration)).
```

```reveal
title: B4. make lint xanh, CI chặn ở bước kiến trúc. Vì sao?
`lint` không gọi archlint, CI chạy `go run ./cmd/archlint`; chạy `make -C services/tc-services archlint` trước (`services/tc-services/Makefile:57-60`, `Jenkinsfile:2759-2773`, [sửa một use case Go](#l-lab-go-change)).
```

```reveal
title: B5. Đổi nghĩa một cột, tc-api không ai đọc. Đủ chưa?
Chưa: tìm cả datawarehouse, báo cáo, job đồng bộ, app (`arch:verification.md:79-92`, [thay đổi xuyên service](#l-adv-cross-service-change)).
```

**Odoo và Data**

```reveal
title: O1. Field compute stored mới cần giá trị cho đơn cũ?
Pre-migration tạo cột có guard, một UPDATE theo tập, không gọi ORM compute (`services/farmgate/CLAUDE.md:99-101`, [sửa module Odoo](#l-lab-odoo-change)).
```

```reveal
title: O2. FarmNet chỉ sửa view. Có tăng version manifest?
Có: FarmNet chỉ nâng module khác `latest_version` (`services/farmnet/docs/conventions.md:146`); FarmGate chỉ tăng khi có thư mục migration (`services/farmgate/CLAUDE.md:103`, [migration hai ERP](#l-lab-odoo-migration)).
```

```reveal
title: O3. SQL sửa 200 dòng không đổi write_date. Warehouse thấy gì?
Giá trị cũ, vì lần đọc chỉ lùi 6 giờ dưới mốc `write_date` (`dwh:warehouse-v2/README.md:215-219`, [migration hai ERP](#l-lab-odoo-migration)).
```

```reveal
title: O4. SQL đếm dòng đơn bán nhiều hơn màn hình Odoo?
SQL đếm cả dòng `active = false` mà ORM ẩn (`services/farmgate/salefarmgate/farmdigital_sales/models/sales_line.py:160`, [đọc dữ liệu Odoo](#l-lab-odoo-data-checks)).
```

```reveal
title: O5. FarmNet hiện DR đã trả còn dư FarmLink 77 triệu, warehouse ghi đã đóng?
Hai nơi lọc hai trạng thái; kiểm FarmLink trước, không sửa tay bằng SQL ([đối chiếu dư nợ](#l-lab-reconcile-outstanding)).
```

**Frontend, Mobile, QA, Platform, Product**

```reveal
title: F1. Thêm trường vào farmgate-v1.yaml. TypeScript thấy thế nào?
Tự động: `predev`, `prebuild`, `pretest`, `precheck` đều chạy `generate:api` (`services/farmgate/frontend/README.md:337-339`, [lab frontend FarmGate](#l-lab-farmgate-frontend)).
```

```reveal
title: F2. Trang FarmHub mới cần dữ liệu. Gọi API ở đâu?
Trong loader của route, bọc `withApiClient` (`services/bizapp_next/apps/farmhub-remix/CLAUDE.md:29-32`, [lab frontend FarmHub](#l-lab-frontend-bizapp)).
```

```reveal
title: M1. Đổi tên field JSON app Connect đang đọc?
Thêm field mới, giữ field cũ cho bản app đã phát hành (`arch:services/techcoop-connect-app.md:3-6`, [hợp đồng giữa các service](#l-adv-contracts)).
```

```reveal
title: Q1. Bị đẩy về /login khi mở trang của PR. Ghi gì?
`failed` nếu PR hỏng đăng nhập, `blocked` nếu môi trường hỏng, không bao giờ `passed` (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:66-67`, [smoke test có bằng chứng](#l-lab-qa-smoke)).
```

```reveal
title: P1. PR Terraform đã merge. Hạ tầng đổi lúc nào?
Khi một người apply plan đã lưu từ main; không CI nào apply (`infra:AGENTS.md:84-86`, [đọc plan Terraform](#l-lab-terraform-plan)).
```

```reveal
title: PM1. Ticket "giảm thời gian duyệt" thiếu gì?
Tín hiệu đo được: tên insight, giá trị hôm nay, số đích (`services/farmgate/observability/posthog.dashboards.production.json:2739`, [lab viết ticket](#l-lab-pm-ticket)).
```

```reveal
title: Dành cho mentor: rubric ngày 60
Chấm trên gói bằng chứng và buổi nói chuyện 30 phút; qua khi mọi dòng "bắt buộc" đạt.

| Tiêu chí | Đạt | Chưa đạt |
|---|---|---|
| Thay đổi chạy trên production (bắt buộc) | Ba bằng chứng deploy-watch | Chỉ PR merged hoặc job SUCCESS |
| Test (bắt buộc) | Từng đỏ trên main; Odoo dùng `with_user` | Xanh ngay, hoặc qua `sudo()` |
| Smoke test (bắt buộc) | Ghi rồi đọc lại; dữ liệu được phép | Chỉ đọc; dump production trên laptop |
| Review (bắt buộc) | Mọi thread có trả lời | Comment bị bỏ qua |
| Hiểu rủi ro | Rủi ro lớn nhất, cách lùi, image lùi | "Revert PR" mà không nói schema |
| Consumer | Kể cả warehouse, bản proto chép | Chỉ service cùng thư mục |
| Theo vai | Đủ dòng của vai | Thiếu |

| Vai | Câu hỏi gợi ý |
|---|---|
| Backend | Không ai nghe thì dòng outbox đi đâu (`services/tc-services/internal/outbox/routing.go:26-43`)? Lùi image, migration sao? |
| Odoo | Chạy migration lần hai thì sao? Warehouse thấy dòng sửa không? |
| Frontend | Ảnh mobile độ rộng nào? Trạng thái lỗi, rỗng? |
| Mobile | Bản app cũ nhất còn dùng đọc field nào? |
| Data | Khớp bao nhiêu dòng, lệch ở đâu? |
| QA | Lỗi tác động ai, mức nào? |
| Platform | Plan xoá hay thay gì? Ai apply? |
| Product | Tín hiệu hôm nay, đích, đo ở đâu? |

Chưa qua: ghi lý do, hẹn lại; kẹt vì chờ phát hành thì dời mốc, không đánh trượt.
```

## Kiểm tra

Qua: đúng 5/6; câu sai thì ôn bài ghi ở lời giải thích.

```quiz
? Job phát hành báo SUCCESS. Đủ bằng chứng chưa?
- Đủ, SUCCESS nghĩa là mọi host chạy bản mới
+ Chưa, mới chứng minh rollout
- Đủ, nếu thêm ảnh PR Merged
! SUCCESS chỉ chứng minh rollout (`plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:16-22`). Ôn: [ticket thật đầu tiên](#l-first-real-ticket).

? Ghi outbox bằng InsertTx, rồi COMMIT lỗi. Kết quả?
+ Không lưu thay đổi domain lẫn sự kiện
- Relay vẫn gửi sự kiện đã chèn
- Domain mất, outbox ở lại FAILED
! `InsertTx` dùng chính transaction domain (`services/tc-services/internal/outbox/outbox.go:80-94`). Ôn: [outbox của tc-services](#l-flow-tc-outbox).

? update-module trước, test-init sau. Migration mới chạy trong DB test?
- Có, test-module chạy lại mọi migration
- Có, nhưng chỉ phần post-migration
+ Không, DB test sao từ DB đã nâng
! `test-init` sao nguyên DB đang chạy (`services/farmgate/Makefile:526-531`). Ôn: [sửa module Odoo](#l-lab-odoo-change).

? PR 60 dòng thêm cột số tiền khách còn nợ. Phân loại?
- Trivial, dưới 500 dòng, chỉ hiển thị
- Trivial, nếu test giao diện xanh
+ Cần alignment, vì chạm tiền
! Trivial đòi không chạm tiền, contract, migration, auth (`arch:verification.md:15-21`). Ôn: [thay đổi xuyên service](#l-adv-cross-service-change).

? Đổi proto tc-services, CI xanh mọi lane. FarmGate chắc không vỡ?
- Có, CI chạy test mọi service
+ Không, lane FarmGate không chạy
- Có, nếu lane FarmHub xanh
! Proto kéo FarmHub, Anchor, Cerify (`scripts/ci/detect-changes.sh:306-318`); FarmGate chỉ khi `services/farmgate/` đổi (`scripts/ci/detect-changes.sh:282-284`). Ôn: [hợp đồng giữa các service](#l-adv-contracts).

? Cờ enforce_payment_sod chưa đặt. Một người tự đi hết chuỗi duyệt?
- Không, guard luôn so người tạo
- Không, một vai không giữ hai khâu
+ Được, tách quyền tắt khi cờ không bật
! `_check_separation_of_duties` trả về ngay (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2375-2377`). Ôn: [quyền và chuỗi duyệt Odoo](#l-adv-odoo-access-approvals).
```

## Đọc thêm

- `arch:verification.md`: mức bằng chứng và luật phân loại.
- `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md`: ba khẳng định của một lần deploy.
- `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md`: Job, Approach, Details cho capstone.
