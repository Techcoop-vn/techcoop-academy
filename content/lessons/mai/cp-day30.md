---
id: cp-day30
title: "Mốc 30 ngày: một luồng trong track của bạn, chạy thật"
level: mastery
kind: checkpoint
minutes: 45
roles: [all]
prereq: [cp-khung]
summary: Mốc ngày 30. Mỗi vai trò chứng minh một luồng trong track của mình chạy được trên máy hoặc môi trường mentor cấp; mọi người làm 10 câu ôn trộn B1–B4 và S2, nói 20 phút với mentor, và điền khảo sát ngắn.
owner_team: platform
verified: 2026-12-03
goals:
  - Chạy được luồng của vai trò mình trên stack đúng (e2e, FarmGate seed, warehouse dev, dev stack mentor cấp) và cho mentor xem bằng chứng
  - Trả lời đúng ít nhất 8/10 câu ôn trộn B1–B4 và S2, gồm câu "ticket này phục vụ nỗi đau nghiệp vụ nào"
  - Kể lại một luồng S2 gắn với track của mình trong 20 phút
sources:
  - tc-api:Makefile
  - services/farmgate/Makefile
  - dwh:Makefile
---

## Khởi động

```reveal
title: 1. Track của bạn chạy trên stack nào?
| Track | Stack | Nguồn |
|---|---|---|
| Backend, Frontend, QA phần tc-services/FarmHub | e2e, `make e2e-up` | `tc-api:Makefile:242` |
| Odoo | FarmGate với seed, `make seed-foundation` | `services/farmgate/Makefile:535` |
| Data | warehouse dev | `dwh:Makefile:74` |
| Mobile, FarmNet | chỉ môi trường mentor cấp | |
```

```reveal
title: 2. Ở Systems check, đường trạng thái giải ngân nào chạy trên prod?
XML-RPC ghi ngược từ FarmLink, vì file mẫu prod tắt `FARMNET_DISBURSEMENT_APPLY` (`services/farmnet/.env.prod.example:125`, [Systems check](#l-cp-khung)).
```

## Hiểu

```tree
title: Mốc 30 ngày
Mốc ngày 30 | khoảng 60 phút với mentor, chưa tính chuẩn bị
  Phần 1: luồng của vai trò | khoảng 30 phút, chạy cho mentor xem
  Phần 2: 10 câu ôn | khoảng 10 phút, đạt từ 8/10
    Trộn B1–B4 và S2 | một câu nối ticket với nỗi đau nghiệp vụ
  Phần 3: nói 20 phút | một luồng S2 gắn với track
  Khảo sát | số phút thật, chỗ vướng
```

| Vai trò | Bài phải xong trước |
|---|---|
| Backend | [lab-setup-tc-api](#l-lab-setup-tc-api), [lab-test-tiers](#l-lab-test-tiers), [lab-grpcurl](#l-lab-grpcurl), [lab-run-farmhub](#l-lab-run-farmhub), [lab-first-pr](#l-lab-first-pr), [config-flags-per-environment](#l-config-flags-per-environment) |
| Odoo | [lab-setup-tc-api](#l-lab-setup-tc-api), [odoo-framework-primer](#l-odoo-framework-primer), [lab-odoo-farmgate](#l-lab-odoo-farmgate), [lab-first-pr](#l-lab-first-pr), [config-flags-per-environment](#l-config-flags-per-environment) |
| Frontend | [lab-setup-tc-api](#l-lab-setup-tc-api), [svc-farmhub](#l-svc-farmhub), [flow-farmhub-request](#l-flow-farmhub-request), [lab-run-farmhub](#l-lab-run-farmhub), [lab-first-pr](#l-lab-first-pr) |
| Mobile | [lab-setup-tc-api](#l-lab-setup-tc-api), [svc-connect](#l-svc-connect), [svc-cerify](#l-svc-cerify), [lab-mobile](#l-lab-mobile), [lab-first-pr](#l-lab-first-pr) |
| Data | [data-access-and-handling](#l-data-access-and-handling), [svc-datawarehouse](#l-svc-datawarehouse), [ref-metrics-dictionary](#l-ref-metrics-dictionary), [flow-reporting](#l-flow-reporting), [lab-dbt-model](#l-lab-dbt-model), [lab-setup-tc-api](#l-lab-setup-tc-api), [lab-first-pr](#l-lab-first-pr) |
| QA | [lab-setup-tc-api](#l-lab-setup-tc-api), [lab-test-tiers](#l-lab-test-tiers), [qa-test-model](#l-qa-test-model), [lab-qa-tools](#l-lab-qa-tools), [lab-test-data](#l-lab-test-data), [config-flags-per-environment](#l-config-flags-per-environment) |
| Platform | [lab-setup-tc-api](#l-lab-setup-tc-api), [lab-observability](#l-lab-observability), [flow-change-to-prod-story](#l-flow-change-to-prod-story), [lab-deploy-trace](#l-lab-deploy-trace), [config-flags-per-environment](#l-config-flags-per-environment), [lab-first-pr](#l-lab-first-pr) |
| Product | [prod-farmhub](#l-prod-farmhub), [prod-farmnet](#l-prod-farmnet), [prod-farmgate](#l-prod-farmgate), [prod-connect](#l-prod-connect), [prod-cerify](#l-prod-cerify), [ref-role-screen-atlas](#l-ref-role-screen-atlas), [pm-plane-and-done](#l-pm-plane-and-done), [lab-pm-field-shadow](#l-lab-pm-field-shadow), [lab-pm-acceptance](#l-lab-pm-acceptance) |

| Dữ liệu trên laptop | Được không | Nguồn |
|---|---|---|
| Dump production | Không; dùng e2e hoặc môi trường mentor cấp | |
| Bản chụp warehouse, vai Data | Được, sau ký nhận luật; xong thì `make dev-clean` | `dwh:dev/README.md:184-192` |

## Làm

### Phần 1. Chuẩn bị luồng của bạn

Chuẩn bị trước, trong buổi chạy lại từ đầu cho mentor xem. Lệnh chép từ bài lab tương ứng; dưới đây chỉ là mốc chính.

```check
title: Backend
- [ ] Stack e2e lên, container khoẻ :: make e2e-up, `tc-api:Makefile:242`
- [ ] Gọi RPC tc-services bằng grpcurl :: make e2e-shell, `tc-api:Makefile:252`
- [ ] Trace một request từ trang FarmHub tới câu SQL
- [ ] Một test mỗi tầng: unit, repository, integration
```

```check
title: Odoo
- [ ] FarmGate chạy với seed :: make seed-foundation, `services/farmgate/Makefile:535`
- [ ] Đọc một bản ghi qua UI, odoo-shell và bảng :: make odoo-shell, `services/farmgate/Makefile:434`
- [ ] Nói key và nhãn trạng thái bản ghi đó
- [ ] FarmNet chỉ khi mentor đã cấp môi trường
```

```check
title: Frontend
- [ ] FarmHub web chạy với backend e2e
- [ ] Giải thích loader và API client sinh từ OpenAPI
- [ ] Giải thích header "xem như" tới BFF
```

```check
title: Mobile
- [ ] Connect, qc-app chạy với dev stack (anchor, cerify, OTP giả)
- [ ] Chỉ chỗ server kiểm quyền
- [ ] Giải thích cách chống phát lại
```

```check
title: Data
- [ ] Đã ký nhận luật dữ liệu
- [ ] Dựng warehouse dev :: make dev-pull, `dwh:Makefile:74`
- [ ] Build một model đã sửa :: make dev-build, `dwh:Makefile:78`
- [ ] So với bản chụp :: make dev-diff, `dwh:Makefile:82`
- [ ] Xoá dữ liệu khi xong :: make dev-clean, `dwh:Makefile:115`
```

```check
title: QA
- [ ] Mô hình kiểm thử chuỗi giải ngân :: trạng thái × vai trò × sự kiện × thời gian × dữ liệu
- [ ] Phần tc-services/FarmHub trên e2e, phần Odoo trên stack mentor chỉ định
- [ ] Năm kịch bản rủi ro, có oracle và cột môi trường
```

```check
title: Platform
- [ ] Log, trace, alert của cùng một request
- [ ] Đọc lại một bản deploy thật, từ tag tới health check
```

```check
title: Product
- [ ] Xong lab-pm-acceptance
- [ ] Xong ba buổi lab-pm-field-shadow, có ghi chép
- [ ] Gắn một tính năng với một nỗi đau nghiệp vụ
```

### Phần 3. Nói 20 phút

Chọn một trong bảy luồng S2 gần track của bạn. Mentor sẽ ngắt để hỏi "nếu bước này hỏng thì sao".

| Kể theo thứ tự | Nói gì |
|---|---|
| Nỗi đau nghiệp vụ | Bài Business nào |
| Các hệ thống | Chủ dữ liệu, contract |
| Phần đã chạm tay | Luồng ở phần 1 |

### Khảo sát

```check
title: Gửi mentor sau buổi, mentor gom cho người giữ học viện
- [ ] Tổng số phút thật tới hôm nay
- [ ] Bài lâu hơn ước tính nhiều nhất
- [ ] Chỗ vướng lớn nhất: quyền, môi trường hay nội dung
```

### Dành cho mentor

```reveal
title: Mentor chấm theo gì
**Đạt khi:** phần 1 đạt mọi dòng, 10 câu ôn từ 8/10, phần nói nối nỗi đau nghiệp vụ với luồng S2 đúng chủ dữ liệu.

| Vai trò | Đạt khi người học cho xem |
|---|---|
| Backend | e2e khoẻ; request tới SQL; grpcurl; test mỗi tầng xanh |
| Odoo | Seed-foundation; bản ghi qua UI, shell, bảng |
| Frontend | Web với e2e; loader, API client, "xem như" |
| Mobile | Dev stack đã cấp; kiểm quyền server; chống phát lại |
| Data | dev-pull, dev-build, dev-diff; ký nhận; dev-clean |
| QA | Mô hình kiểm thử; 5 kịch bản có oracle |
| Platform | Log, trace, alert; đọc lại một deploy |
| Product | Hai lab xong; tính năng gắn nỗi đau nghiệp vụ |

| Chưa đạt vì | Ghi và làm |
|---|---|
| Thiếu môi trường hay quyền | Không tính trượt; báo người giữ tài sản |
| Nội dung | Hẹn chạy lại trong tuần |

Gom khảo sát vào báo cáo đợt học.
```

## Kiểm tra

Mười câu ôn trộn B1–B4 và S2, đạt từ **8/10**.

```quiz
? Khách nội địa quá hạn xin đơn mới "để trả nợ cũ"?
- Mở, để khách trả được khoản cũ
+ Không mở: quá hạn thì khả dụng về 0
- Mở đơn nhỏ trong hạn mức tổng
! Quá hạn khoá khả dụng. Ôn: [Khi đơn nội địa hỏng](#l-domestic-default-story).

? Phiếu chi 1,05 tỷ vượt hạn mức bảo lãnh, bấm Approve. Phiếu đi đâu?
+ Sang BOD approving, chờ quyền BOD
- Sang Done vì người duyệt có quyền
- Bị từ chối, phải tách hai phiếu
! Approve đưa sang `bod_approve` thay vì `done` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3657-3676`); chỉ `payment.approve_bod` duyệt tiếp (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:43`). Ôn: [Tiền xuất khẩu trên FarmGate](#l-flow-export-money-story).

? Dashboard lệch FarmNet qua hai chu kỳ. Việc đầu tiên?
- Chờ thêm một chu kỳ
- Full refresh warehouse cho chắc
+ So định nghĩa: trạng thái, ngày, múi giờ
! Qua một chu kỳ thì lệch là định nghĩa, ghi bug. Ôn: [Một con số đi từ Odoo lên dashboard](#l-flow-number-story).

? Bên bảo lãnh cam kết gì ở thương vụ xuất khẩu?
- Trả thay người mua khi người mua chậm
+ Bù tiền nếu lỗ, trong hạn mức
- Bảo đảm lãi gộp tối thiểu
! Ôn: [Một thương vụ lãi bao nhiêu](#l-techcoop-earns-story).

? Ticket "Số ngày quá hạn Connect khớp FarmHub" phục vụ nỗi đau nào?
+ Khách và AM nói hai số khác nhau
- Hợp tác xã thiếu tiền lúc thu hoạch
- Người mua đòi đủ chứng từ trước khi trả
! DPD có một chủ là tc-services (`services/tc-services/internal/disbursement/domain/dpd.go:98-108`). Ôn: [Một con số, năm nghĩa](#l-numbers-story).

? FarmHub POST approve một SO FarmNet. Bản ghi nào đổi?
- State SO từ sale sang approved
- Bản ghi duyệt mới trong database FarmHub
+ Lượt duyệt trên hợp đồng khung của SO
! Controller gọi `agreement_id.action_approve()` (`services/farmnet/src/agreement/controllers/sale_order.py:136-241`). Ôn: [Đơn nội địa đi qua FarmNet](#l-flow-domestic-order-story).

? Vì sao công ty mua bán nông sản nói "giải ngân", "dư nợ"?
- Vì TechCoop có giấy phép ngân hàng
+ Vì tiền ra trước, về sau như khoản vay
- Vì bên cho vay đặt tên vậy
! Ôn: [TechCoop đứng ở giữa](#l-techcoop-middle-story).

? Khách trả 400 vào tài khoản ảo. Khi nào dư nợ FarmLink giảm?
- Ngay khi ngân hàng báo có
+ Khi giao dịch được post, tay hoặc cron
- Khi FarmNet nhận sự kiện settled
! Chỉ trừ tiền thu đã post (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:503-522`). Ôn: [Khách trả nợ, quá hạn và thu hồi](#l-flow-repayment-story).

? Sầu riêng bị trả vì sinh vật gây hại khác vượt kim loại nặng ở đâu?
- Không khác, đều tiêu huỷ hết
- Được tái xuất ngay
+ Vẫn bán trong nước, ở giá cứu
! Ôn: [Khi thương vụ hỏng](#l-deal-goes-wrong-story).

? Migration cần btree_gist, CI xanh. Lên production thì sao?
+ Hỏng lúc deploy: prod chỉ cho năm extension
- Chạy được, cùng một Postgres
- Chạy được nhưng chậm lần đầu
! CI chạy superuser; `techcoop-db1` chỉ cho POSTGIS, UNACCENT, VECTOR, POSTGRES_FDW, PG_TRGM (`tc-api:REVIEW.md:36-46`). Ôn: [Môi trường và nơi hệ thống chạy](#l-environments-runtime).
```

## Đọc thêm

- [Dành cho mentor](#l-mentor-guide): lịch tuần 4, tài sản dùng chung.
- `tc-api:Makefile`: target `e2e-up`, `e2e-shell` cho lab.
- `dwh:dev/README.md`: luật bản chụp warehouse, bắt buộc vai Data.
