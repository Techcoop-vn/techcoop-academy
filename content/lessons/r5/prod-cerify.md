---
id: prod-cerify
title: Cerify như một sản phẩm
level: theory
kind: concept
minutes: 9
roles: [pm, qa, frontend, mobile]
prereq: [buyer-rules-story, products-needs-story]
scene: qc-trace-system
summary: Workspace thuộc về khách hàng, người mua được mời vào một cổng hẹp, việc QC nhìn từ người QC qua ba kênh (app, Telegram, web), link truy xuất công khai, workspace do FarmGate quản lý, truy xuất cho thị trường EU như điểm bán, và các câu hỏi sản phẩm còn mở.
owner_team: cerify
verified: 2026-12-02
goals:
  - Với một người dùng cho trước (chủ workspace, QC manager, nhân viên QC, người mua được mời, người cầm link), nói đúng họ vào bằng gì và thấy dữ liệu nào
  - Kể vòng đời một việc QC từ lúc nhận tới lúc hoàn tất bằng nhãn người QC thấy, và kênh nào ghi được bước
  - Giải thích workspace do FarmGate quản lý khác workspace thường ở đâu
  - Viết tiêu chí chấp nhận cho một tính năng Cerify có đủ workspace, vai, kênh QC và người ngoài
sources:
  - arch:services/cerify.md
  - arch:principles.md
  - services/cerify/README.md
  - services/cerify/internal/infrastructure/auth/customer_operation_policy.go
  - https://trade.ec.europa.eu/access-to-markets/en/news/delay-until-december-2026-and-other-developments-implementation-eudr-regulation
---

## Khởi động

Sân khấu ở trên đi theo lô 36 tấn sầu riêng của bài [Luật người mua](#l-buyer-rules-story) qua Cerify.

```reveal
title: Người mua sầu riêng đòi gì để lô hàng được vào?
Mã vùng trồng, mã nơi đóng gói và bằng chứng lô đi từ vườn nào qua nơi đóng gói nào; Cerify giữ chuỗi bằng chứng đó.
```

```reveal
title: Cerify phục vụ nhu cầu nào?
Kiểm chất lượng tại hiện trường và truy xuất nguồn gốc, bán cho khách ngoài như một sản phẩm (`arch:services/cerify.md:3-7`).
```

## Hiểu

Cerify là nền tảng chuỗi cung ứng nhiều khách hàng, bán ra ngoài như một sản phẩm.

```map
focus: cerify-user, cerify-web, qc-app, cerify, tc-services, farmgate
caption: Khách làm việc trên web trong workspace của mình; QC dùng qc-app. Cerify chỉ hỏi tc-services một danh sách hẹp.
```

### Khái niệm chính

| Khái niệm | Nghĩa |
|---|---|
| Phạm vi (`arch:services/cerify.md:1-22`) | Danh bạ, sản phẩm, đơn, giao hàng, QC, truy xuất |
| Bốn cửa vào (`arch:system-map.md:20`) | Web, qc-app, bot Telegram, trang truy xuất công khai |
| Workspace thuộc khách (`arch:services/cerify.md:25-28`) | Tách khỏi danh sách gốc TechCoop |
| Luật bao trùm (`arch:principles.md:78-79`) | Mọi đọc, ghi, mở file trong workspace |
| Thành viên, vai (`services/bizapp_next/apps/cerify/app/routes/workspace.settings.roles.tsx`) | Vai tuỳ chỉnh tới từng phần màn hình |
| Một việc QC, ba kênh (`services/cerify/internal/core/qc_portal_assignment_schema.go:28-33`) | Web, qc-app, Telegram; bản ghi giữ nguồn |

### Ai dùng Cerify

| Người dùng | Vào bằng | Thấy và làm được |
|---|---|---|
| Super admin (`services/cerify/internal/core/models.go:11-14`) | web | Tạo workspace, gắn bot Telegram |
| Chủ, admin workspace | web | Thành viên, vai, mời người mua, link |
| Vai tuỳ chỉnh (`services/cerify/graph/schema.graphqls:10306-10319`) | web | Phần vai cho phép, ví dụ QC manager |
| Nhân viên QC (`services/cerify/graph/directives/qc_operations.go:5-23`) | qc-app (OTP, QR) hoặc Telegram | Chỉ việc giao cho mình |
| Người mua được mời (`services/cerify/internal/infrastructure/auth/customer_operation_policy.go:11-37`) | cổng người mua | Đơn bán của mình, khiếu nại, báo cáo truy xuất |
| Người cầm link (`services/cerify/graph/publicpage/resolvers.go:67-137`) | trình duyệt, không đăng nhập | Một trang truy xuất tới khi hết hạn |

Mở rộng cổng người mua là quyết định sản phẩm, không phải sửa code nhỏ.

### Vòng đời một việc QC

```states
title: Một việc QC (services/cerify/internal/core/qc_portal_assignment_schema.go:75-92)
flow: DRAFT > ASSIGNED > IN_PROGRESS > COMPLETED
labels: DRAFT=Nháp | ASSIGNED=Đã giao | IN_PROGRESS=Đang làm | REVIEW=Xem lại | COMPLETED=Hoàn tất | CANCELLED=Đã huỷ
notes: DRAFT=QC chưa thấy gì. | ASSIGNED=Quy trình được chụp lại; việc hiện trên qc-app. | IN_PROGRESS=Lần check-in đầu chuyển sang đây (services/cerify/internal/modules/qcportal/assignment/qc_portal_assignment_service_runtime.go:562-566). | COMPLETED=Manager xuất PDF; vấn đề còn mở phải ghi lý do.
side: IN_PROGRESS > REVIEW | REVIEW > IN_PROGRESS | REVIEW > COMPLETED | COMPLETED > IN_PROGRESS = admin mở lại | DRAFT > CANCELLED = huỷ | IN_PROGRESS > CANCELLED = huỷ
```

| QC cần biết (`services/cerify/README.md:300-315`) | |
|---|---|
| Check-in | Luật chụp lúc kích hoạt, sửa sau không đổi |
| Mất sóng | Tự gửi lại, không thành hai bản (bước 6 sân khấu) |
| Check-out | Đóng đúng ca của việc đó |

| | Telegram | App |
|---|---|---|
| Liên kết (`services/cerify/internal/core/qc_telegram_models.go:43-56`) | Số điện thoại, khớp mờ chờ duyệt | OTP hoặc QR |
| Ảnh (`services/cerify/README.md:434-440`) | Máy ảnh hoặc thư viện | Gợi ý chụp mới; server không chứng minh |
| Ca (`services/cerify/README.md:308-315`) | Một ca trong cả workspace | Mỗi việc một ca |

### Workspace do FarmGate quản lý

| | Thường | FarmGate (xuất khẩu TechCoop) |
|---|---|---|
| Công ty, sản phẩm | Của riêng khách | Danh sách gốc tc-services (`arch:system-map.md:71`) |
| Trường FarmGate sở hữu | Sửa được | Khoá trong Cerify |
| Bật | | Mặc định tắt (`services/cerify/internal/core/models.go:795-798`) |
| Đồng bộ | | Chỉ danh mục; đơn còn là kế hoạch (`arch:services/cerify.md:45-50`) |

### Truy xuất là điểm bán

| Ai đòi | Đòi gì |
|---|---|
| Cửa khẩu Trung Quốc | Mã vùng trồng, mã nơi đóng gói |
| EU, cà phê (EUDR) | Toạ độ từng lô đất trồng |
| Cerify giữ | Lô, cha con, ảnh có giờ; một link (bước 13) |

### Câu hỏi sản phẩm còn mở

| Câu hỏi | Vì sao chưa rõ |
|---|---|
| Workspace có subdomain riêng? | Kiến trúc nói có (`arch:services/cerify.md:3-5`); code dùng header, cookie |
| Link sống bao lâu? | Tới 100 năm (`services/cerify/internal/modules/publicpage/application/service.go:120-121`) |
| Web có đăng nhập OTP? | Kiến trúc nói có (`arch:services/cerify.md:9-10`); code chỉ OTP cho QC |
| Ai chủ sản phẩm Cerify? | Chưa có trong CODEOWNERS |

## Làm

### Bài 1: ai làm được gì

Công ty xuất khẩu sầu riêng có workspace riêng. Được không, ai làm được?

| # | Việc |
|---|---|
| 1 | QC dùng qc-app xem giá đơn mua |
| 2 | Người mua tạo link truy xuất |
| 3 | Người mua mở báo cáo của công ty khác |
| 4 | Admin xem bước cân ghi từ kênh nào |

```reveal
title: Xem đáp án
1, 2, 3 không: QC chỉ có thao tác QC, người mua không tạo link, chỉ xem đơn mình (`services/cerify/internal/infrastructure/auth/customer_operation_policy.go:19-23`); 4 được vì bản ghi giữ nguồn.
```

### Bài 2: tiêu chí chấp nhận

Ticket: "Cho người mua tự tạo link truy xuất từ cổng người mua để gửi cơ quan kiểm tra." Viết 4 đến 6 tiêu chí.

```check
title: Tiêu chí của một tính năng Cerify
- [ ] Workspace nào, không chạm workspace khác :: Kể cả file ảnh
- [ ] Vai nào được làm
- [ ] Ai quyết mở rộng thao tác người mua
- [ ] Link sống bao lâu, cắt link lộ thế nào
- [ ] Workspace FarmGate khác gì
- [ ] Ghi dấu vết ai tạo, kể cả bị từ chối
```

```reveal
title: Một bộ tiêu chí mẫu
Chỉ lần giao của đơn mình; đúng workspace; hạn 30 ngày, tạo lại thì link cũ hết hạn; ghi dấu vết; có người duyệt bảo mật.
```

## Kiểm tra

```quiz
? Hai doanh nghiệp cùng mua của một HTX. Dữ liệu HTX ở đâu?
- Một bản ghi chung, cả hai cùng sửa
+ Hai bản ghi, mỗi workspace một
- Danh sách gốc TechCoop, chỉ đọc
! Mỗi workspace giữ công ty riêng (`arch:services/cerify.md:25-28`).

? Người mua muốn xem giá vốn của bên bán. Kết quả?
- Thấy nếu admin cấp quyền đọc
- Thấy vì là thành viên workspace
+ Bị chặn, ngoài cổng người mua
! Danh sách thao tác cố định (`services/cerify/internal/infrastructure/auth/customer_operation_policy.go:11-37`).

? QC gửi ảnh hôm qua qua Telegram. Cerify làm gì?
+ Nhận, server không chứng minh ảnh mới
- Từ chối, chỉ nhận ảnh chụp mới
- Nhận nhưng đánh dấu không hợp lệ
! "Chỉ chụp mới" chỉ ở giao diện app.

? Workspace FarmGate: sửa mã HS sản phẩm?
- Được, FarmGate nhận ở lần sau
- Được, workspace sở hữu sản phẩm
+ Bị khoá, không sửa trong Cerify
! Cerify không ghi ngược (`arch:services/cerify.md:45-50`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `arch:services/cerify.md` | Phạm vi, đồng bộ FarmGate |
| `services/cerify/README.md` | QC, check-in, ảnh, Telegram |
| [EU: hoãn EUDR tới tháng 12/2026](https://trade.ec.europa.eu/access-to-markets/en/news/delay-until-december-2026-and-other-developments-implementation-eudr-regulation) | Mốc EUDR |
