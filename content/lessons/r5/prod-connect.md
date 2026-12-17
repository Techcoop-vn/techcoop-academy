---
id: prod-connect
title: TechCoop Connect như một sản phẩm
level: theory
kind: concept
minutes: 9
roles: [pm, qa, frontend, mobile]
prereq: [flow-repayment-story]
scene: connect-customer-system
summary: Ai dùng Connect và vào bằng cách nào, khách thấy những gì trên điện thoại, nhân viên xem thay khách ra sao, thông báo Zalo và push bật tới đâu, vì sao mọi tính năng phải chạy được với bản app cũ, và các câu hỏi sản phẩm còn mở.
owner_team: connect
verified: 2026-12-14
goals:
  - Với một người dùng cho trước (người liên hệ của khách, người liên hệ quản trị, AM, admin), nói đúng họ vào Connect bằng gì và thấy dữ liệu của khách nào
  - Kể các khối thông tin khách thấy trên app và nguồn của từng con số
  - Giải thích vì sao một thay đổi API của Connect phải chạy được với bản app đang nằm trên máy khách, và cơ chế nào bắt khách cập nhật
  - Viết tiêu chí chấp nhận cho một tính năng Connect mới có đủ vai, quyền chỉ đọc, xem thay khách, kênh thông báo và bản app cũ
sources:
  - arch:services/techcoop-connect-app.md
  - arch:services/zalo-admin.md
  - services/anchor-server/docs/ARCHITECTURE.md
  - services/anchor-server/cmd/server/main.go
---

## Khởi động

Sân khấu ở trên: một khách mở app xem khoản nợ 627 triệu.

```reveal
title: "Đến hạn trong 10 ngày" do hệ thống nào tính?
tc-services, chia số còn nợ theo DPD; Connect không tự cộng (`services/anchor-server/internal/adapters/clients/grpc/tcgrpc/client.go:346-363`).
```

```reveal
title: Khách trả tiền xong, bao lâu app hiện số mới?
Có thể chậm tới 5 phút vì cache danh sách đơn (`services/anchor-server/internal/adapters/cache/redis_cache.go:23-24`).
```

```reveal
title: Đơn nội địa là bản ghi của hệ thống nào?
FarmNet; tc-services và backend Connect chỉ giữ bản đọc hoặc tham chiếu (`arch:system-map.md:66`).
```

## Hiểu

Connect là app di động để nông hộ và doanh nghiệp nông sản xem đơn, giải ngân, lịch trả.

```map
focus: customer, connect-app, zalo-admin, anchor-server, tc-services, zalo
caption: Khách dùng app, nhân viên dùng zalo-admin; cả hai qua anchor-server, anchor-server hỏi tc-services.
```

| Phần | Giữ gì |
|---|---|
| App (`arch:services/techcoop-connect-app.md:3-6`) | Hợp đồng, đơn, giải ngân, lịch trả |
| anchor-server (`arch:system-map.md:19`) | Người dùng, quyền, thông báo |
| zalo-admin (`arch:services/zalo-admin.md:3-11`) | Console cho nhân viên |
| tc-services | Dữ liệu khách, đơn, tiền |

### Ai dùng Connect

```facts
title: Không có nút "Đăng ký"
! Số lạ :: bị từ chối và ghi lại
1 loại :: nhân viên, người liên hệ, hoặc admin
N liên kết :: với khách, mỗi liên kết một vai
2 mức :: đầy đủ hoặc chỉ đọc
```

| Người dùng | Vai | Thấy và làm được |
|---|---|---|
| Mọi người | Đã có user, gắn ít nhất một khách (`services/anchor-server/internal/core/services/auth_service.go:365-395`) | Chỉ đọc: backend chặn ghi (`services/anchor-server/internal/core/domain/customer_contact_association.go:86-93`) |
| Người liên hệ | `CustomerContact`, app OTP | Đơn, công nợ, tài liệu, hộp thư |
| Người liên hệ quản trị | `CustomerContactAdmin` | Thêm, sửa, khoá người liên hệ (`services/anchor-server/cmd/server/routes.go:665-707`) |
| AM, Biz Ops | `AccountManager`, `BizOp` | Khách mình phụ trách, tự sinh (`services/anchor-server/internal/adapters/asb/customer_handler.go:16-17`) |
| Admin | zalo-admin, Google | Xem thay khách; nhóm Zalo, thông báo |

### Khách thấy gì

| Khối trên app | Hệ thống tính | Nguồn |
|---|---|---|
| Danh sách đơn, nhãn | anchor-server | `services/anchor-server/internal/core/domain/sale_order.go:18-62` |
| Chi tiết đơn, ngày đến hạn | tc-services | `services/anchor-server/cmd/server/routes.go:719-736` |
| Ô công nợ: quá hạn, 10 ngày, 11–30, trên 30 | tc-services theo DPD | `services/anchor-server/cmd/server/routes.go:685-686` |
| Tài liệu | tc-services | `services/anchor-server/cmd/server/routes.go:754-780` |
| Hộp thư, AM, chính sách | anchor-server | `services/anchor-server/cmd/server/routes.go:591-593` |
| Đổi khách đang xem: token mới | anchor-server | `services/anchor-server/cmd/server/routes.go:214-222` |

### Quyền, xem thay, bản app cũ

| Khái niệm | Luật |
|---|---|
| Quyền theo khách (`services/anchor-server/docs/ARCHITECTURE.md:56-58`) | Kiểm ở backend mỗi request; gỡ liên kết mất quyền ngay |
| Từ chối | Trả "không tìm thấy" (bước 8 sân khấu) |
| Xem thay (`services/anchor-server/cmd/server/routes.go:254-256`) | Admin xem như khách, token riêng; hộp thư bị chặn |
| Bản app cũ (`arch:services/techcoop-connect-app.md:4-6`) | Thêm trường được; đổi tên, nghĩa, xoá là hỏng |
| Sàn phiên bản (`services/anchor-server/cmd/server/main.go:297-306`) | App hỏi bản tối thiểu iOS, Android trước đăng nhập |

> [!trap] Bắt cập nhật là công cụ cuối, không phải cách phát hành
> Nâng sàn chặn mọi khách bản cũ tới khi cập nhật.

### Thông báo khi giải ngân (`services/anchor-server/docs/ARCHITECTURE.md:179-190`)

| Kênh | Mặc định |
|---|---|
| Nhóm Zalo khách với AM | Bật cho mọi người |
| Hộp thư trong app | Tắt, mở theo danh sách |
| Push (FCM) | Tắt, mở theo danh sách; cần thêm cờ (`services/anchor-server/cmd/server/main.go:111-113`) |
| Thiếu mã đơn, số tiền, ngày | Hoãn, thử lại lần sau (`services/anchor-server/internal/core/services/disbursement_notification_flow.go:158-173`) |

> [!note] Khách chưa nhận tin không có nghĩa là chưa giải ngân.

### Câu hỏi sản phẩm còn mở

| Câu hỏi | Vì sao chưa rõ |
|---|---|
| Khách xem hợp đồng trên app? | Kiến trúc nói có; route không có (`services/anchor-server/cmd/server/routes.go:660-786`) |
| Bao lâu đăng nhập lại? | Token 1.440 giờ (khoảng 60 ngày), không làm mới (`services/anchor-server/cmd/server/main.go:76`) |
| Ai xử lý số chưa đăng ký? | Ghi bảng riêng, chưa thấy quy trình (`services/anchor-server/internal/core/services/auth_service.go:365-380`) |
| Ai chủ sản phẩm Connect? | Chưa có trong CODEOWNERS |

## Làm

### Bài 1: ai thấy gì

Công ty sấy sắn: chủ cơ sở là người liên hệ quản trị, kế toán có liên kết chỉ đọc.

| # | Việc |
|---|---|
| 1 | Kế toán "Đánh dấu đã đọc" một thông báo |
| 2 | Kế toán thêm số nhân viên mới |
| 3 | AM cũ mở app sau khi đổi AM |
| 4 | Admin xem thay, "Đánh dấu tất cả đã đọc" |

```reveal
title: Xem đáp án
1 được vì hộp thư của chính user; 2 không; 3 không còn thấy khách; 4 bị từ chối (`services/anchor-server/docs/ARCHITECTURE.md:140-145`).
```

### Bài 2: tiêu chí chấp nhận

Ticket: "Hiện ngày đến hạn kế tiếp và số tiền ngay trên thẻ đơn." Viết 4–6 tiêu chí.

```check
title: Tiêu chí của một tính năng Connect
- [ ] Thêm trường, không đổi trường cũ
- [ ] Đã thử bản app cũ trên API mới
- [ ] Có cần nâng sàn phiên bản :: Mặc định là không
- [ ] Vai nào thấy, kể cả chỉ đọc
- [ ] Khi xem thay, nút ghi làm gì
- [ ] Số khớp ô công nợ, kể cả cache 5 phút
- [ ] Tín hiệu thành công đo bằng gì
```

```reveal
title: Một bộ tiêu chí mẫu
Thêm hai trường có thể rỗng, giữ trường cũ, không nâng sàn; số khớp ô công nợ trừ cache 5 phút; đo cuộc gọi hỏi công nợ tới AM giảm sau 4 tuần.
```

## Kiểm tra

```quiz
? Đại lý chưa làm việc với TechCoop nhập số điện thoại. Kết quả?
- App tạo tài khoản, chờ AM duyệt
+ Bị từ chối vì số chưa gắn khách
- Gửi OTP, hiện màn hình trống
! Số lạ bị từ chối và ghi lại (`services/anchor-server/internal/core/services/auth_service.go:365-395`).

? Kế toán chỉ đọc làm được việc nào?
- Thêm số người liên hệ mới
- Khoá tài khoản người liên hệ khác
+ Xem đơn, đánh dấu đã đọc hộp thư
! Hộp thư là của chính user (`services/anchor-server/internal/core/domain/customer_contact_association.go:86-93`).

? Đổi tên "dueDate" thành "nextDueDate" trong API. Vấn đề?
+ Bản app cũ mất ngày đến hạn
- Không sao, app tự cập nhật
- Nâng sàn cùng lúc là an toàn
! Thêm trường mới, giữ trường cũ (`arch:services/techcoop-connect-app.md:4-6`).

? Khách không nhận push nhưng nhóm Zalo có tin. Vì sao?
- FCM không gửi tới Việt Nam
- Khách chưa chấp nhận điều khoản
+ Push tắt mặc định, mở theo danh sách
! Xem `services/anchor-server/docs/ARCHITECTURE.md:179-190`.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `arch:services/techcoop-connect-app.md` | Tương thích bản app cũ |
| `services/anchor-server/docs/ARCHITECTURE.md` | Quyền, xem thay, thông báo |
