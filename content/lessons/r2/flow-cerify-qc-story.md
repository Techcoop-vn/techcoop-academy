---
id: flow-cerify-qc-story
title: QC tại hiện trường và một đường link truy xuất
level: theory
kind: flow
minutes: 10
roles: [backend, frontend, mobile, qa]
prereq: [svc-cerify]
scene: qc-trace-system
summary: Đi theo lô 36 tấn sầu riêng qua Cerify, từ template có phiên bản, assignment, check-in, sáu step entry chống ghi trùng khi mất sóng, AI đọc số cân, lô và đồ thị cha con, báo cáo PDF, tới link truy xuất công khai giới hạn theo workspace; kèm rủi ro link sống lâu và yêu cầu truy xuất của EU.
owner_team: cerify
verified: 2026-12-02
goals:
  - Kể được các trạng thái assignment từ DRAFT tới COMPLETED và thao tác nào chuyển từng bước
  - Giải thích vì sao app gửi lại một step entry không tạo bản ghi thứ hai, và chỉ ra dòng code tra khoá trước
  - Mô tả được lô, cạnh cha con và Trace Closure, và tính số lô sau một lần gộp
  - Nêu bốn kiểm tra trang công khai làm trước khi trả dữ liệu hoặc file, và giới hạn của chúng
sources:
  - services/cerify/README.md
  - services/cerify/internal/core/qc_portal_assignment_schema.go
  - services/cerify/internal/infrastructure/publicpage/page_designer_public.go
  - https://news.tuoitre.vn/eu-tightens-checks-on-vietnamese-farm-exports-over-pesticide-residues-103260327170113043.htm
  - https://trade.ec.europa.eu/access-to-markets/en/news/delay-until-december-2026-and-other-developments-implementation-eudr-regulation
---

## Làm

| Bước trong scene | Contract | File chính |
|---|---|---|
| Template, Giao việc | GraphQL, `@requireAction` | `services/cerify/internal/modules/qcportal/assignment/qc_portal_assignment_service.go:2069-2140` |
| Check-in, Ghi bước | REST upload rồi GraphQL | `services/cerify/internal/infrastructure/server/upload_routes.go:147-150` |
| Gửi lại | khoá `clientMutationId` | `services/cerify/internal/modules/qcportal/assignment/qc_step_entry_client_sync.go:75-92` |
| Đọc ảnh | gRPC tới tc-services | `services/cerify/internal/infrastructure/tcservices/field_reader.go:13-44` |
| Tạo lô, Gộp lô | `qc_lots`, `lot_relationship` | `services/cerify/internal/core/qc_lot_models.go` |
| Báo cáo | PDF qua Gotenberg | `services/cerify/graph/schema.graphqls:10994-11014` |
| Link | REST công khai, không đăng nhập | `services/cerify/internal/infrastructure/publicpage/page_designer_public.go:715-745` |

```reveal
title: 1. Cùng clientMutationId nhưng lô cha khác. Server trả gì?
`CLIENT_MUTATION_CONFLICT`: cùng khoá khác request thì từ chối, không lặng lẽ ghi sai (`services/cerify/graph/schema.graphqls:6801-6815`).
```

```reveal
title: 2. Hai test chứng minh link không lộ file workspace khác?
File của workspace B, hoặc key không mang `workspace/<id>/` của A: cả hai mong 403 (`services/cerify/internal/infrastructure/publicpage/page_designer_public.go:1257-1270`).
```

```reveal
title: 3. Assignment ở trạng thái Review là lúc nào?
`REVIEW` có trong bảng chuyển nhưng chưa code ngoài test nào đặt nó (`services/cerify/internal/core/qc_portal_assignment_schema.go:12-19,77-90`); hỏi owner Cerify.
```

```reveal
title: 4. QC void một lô xe. Trang truy xuất còn thấy nó?
Còn, nhãn `SIBLING`: void là status `VOID`, không xoá (`services/cerify/internal/core/qc_lot_trace.go:8-45`).
```

## Kiểm tra

```quiz
? Gửi lại step entry cùng khoá, cùng nội dung. Server làm gì trước?
+ Tra khoá, có thì trả entry cũ
- Kiểm quyền rồi mới tra khoá
- Ghi mới rồi gộp trùng sau
! `ReplayStepEntry` chạy trước mọi luật (`services/cerify/internal/modules/qcportal/assignment/qc_portal_assignment_service_runtime.go:855-873`).

? Từ 6 lô xe, gộp 3 thành 1 hai lần. Còn bao nhiêu lô?
- 2, lô xe thành MERGED
+ 8, lô xe còn, chỉ thêm cạnh
- 6, gộp chỉ đổi mã cha
! Chỉ có `ACTIVE` và `VOID` (`services/cerify/internal/core/qc_lot_models.go:20-36`).

? Mở link đã hết hạn. Trang trả gì?
- 401 INVALID
- 403, workspace khác
+ 410 EXPIRED
! Hết hạn trả `StatusGone`, token sai trả 401 (`services/cerify/internal/infrastructure/publicpage/page_designer_public.go:715-745`).

? Link lọt ra người lạ. Cắt thế nào?
- Xoá người mua khỏi workspace
+ Tạo lại link với regenerate
- Đợi hết hạn, mặc định một giờ
! Hạn có thể tới `MaxLinkTTL` 100 năm (`services/cerify/graph/schema.graphqls:3885-3897`).
```

## Đọc thêm

- `services/cerify/README.md`: QC sign-in, upload, offline replay.
- [Tuổi Trẻ News, EU tăng kiểm tra nông sản](https://news.tuoitre.vn/eu-tightens-checks-on-vietnamese-farm-exports-over-pesticide-residues-103260327170113043.htm): tỷ lệ lô phải kiểm.
- [Access2Markets, lịch EUDR](https://trade.ec.europa.eu/access-to-markets/en/news/delay-until-december-2026-and-other-developments-implementation-eudr-regulation): mốc 30/12/2026.
