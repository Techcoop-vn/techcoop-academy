---
id: prod-farmhub
title: "FarmHub như một sản phẩm: ai dùng, trang nào, duyệt ở đâu"
level: theory
kind: concept
minutes: 9
roles: [pm, qa, frontend]
prereq: [flow-am-day-story]
summary: Thanh bên FarmHub nhìn như người dùng thấy, vai nào mở được trang nào, "Xem với tư cách" làm gì và để lại dấu gì, duyệt hợp đồng từ FarmHub nhưng sổ nằm ở FarmNet, và các câu hỏi sản phẩm còn mở.
owner_team: farmhub
verified: 2026-12-14
goals:
  - Với một người dùng cho trước (AM, QAC, BO, quản lý), nói đúng các mục họ thấy trên thanh bên và trang nào trả 403
  - Giải thích "Xem với tư cách" khác "Đăng nhập dưới tư cách" thế nào, và việc gì bị chặn khi đang xem
  - Nói được bấm Duyệt trên FarmHub thì bản ghi nào đổi, ở hệ thống nào
  - Viết tiêu chí chấp nhận cho một trang mới có đủ vai, cờ phát hành và hành vi khi đang xem như
sources:
  - services/farmhub/internal/modules/auth/domain/rbac.go
  - services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts
  - services/bizapp_next/apps/farmhub-remix/app/components/layouts/main/main-layout-content.tsx
  - services/farmhub/internal/modules/order/agreements.go
  - arch:services/farmhub.md
---

## Khởi động

Hai câu từ bài [Một buổi sáng của AM trên FarmHub](#l-flow-am-day-story).

```reveal
title: AM mở hồ sơ khách của AM khác. Lớp nào từ chối?
BFF của FarmHub, không phải màn hình hay tc-services (`services/farmhub/internal/modules/customer/customer_auth.go:24-60`).
```

```reveal
title: Danh sách khách cần gọi buổi sáng do ai tính?
Một job FarmHub chạy lúc 00:00 UTC, tức 7 giờ sáng Việt Nam (`services/farmhub/cmd/scheduler/registration.go:45-60`).
```

## Hiểu

FarmHub là web nội bộ cho AM: khách hàng, đơn bán, thu nợ, kế hoạch (`arch:system-map.md:15`).

```map
focus: am, farmhub-web, farmhub, tc-services, farmnet
caption: Dữ liệu khách và kế hoạch từ tc-services; duyệt hợp đồng, đóng đơn sang FarmNet qua API (arch:services/farmhub.md:10-11). Không có đường sang FarmGate.
```

### Thanh bên

```tree
title: Thanh bên FarmHub (đủ quyền, mọi cờ bật)
FarmHub | thanh bên bên trái
  Bảng điều khiển | khoá dashboard
    Cá nhân | số liệu của chính AM
    Kế hoạch | khoá planning, cờ planning-v1
    Khối | khoá bu: theo vùng, theo AM
  Khách hàng | khoá customers
    Khách hàng hiện tại | khách AM phụ trách
    Đăng ký mới | khoá leads, cờ new-lead-v1
    Group đối tác | cờ nhóm đối tác
  Đơn hàng | khoá sale_order: đơn bán từ FarmNet
  Hồ sơ thu nợ | khoá collections
  Hoạt động | khoá activity, cờ new-meeting-v1
  Quản trị | khoá admin
```

| Luật thanh bên | Nguồn |
|---|---|
| Hiện khi vai có khoá và cờ PostHog bật | `services/bizapp_next/apps/farmhub-remix/app/components/layouts/main/main-layout-content.tsx:44-153` |
| Thanh toán (`payment`) luôn ẩn, mở bằng link được | `services/bizapp_next/apps/farmhub-remix/app/components/layouts/main/main-layout-content.tsx:134-139` |
| Trang mới thiếu khoá: mọi người gặp 403 | `services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts:47-65` |

### Vai và khoá trang

| Vai | Khoá trang |
|---|---|
| `admin` (`services/farmhub/internal/modules/auth/domain/rbac.go:88`) | Cả 11 khoá, gồm Quản trị |
| `developer`, `manager` (`services/farmhub/internal/modules/auth/domain/rbac.go:79-90`) | Mọi khoá trừ Quản trị |
| `account_manager` (`services/farmhub/internal/modules/auth/domain/rbac.go:91`) | Bộ mặc định: trừ Quản trị |
| `credit_ops` (`services/farmhub/internal/modules/auth/domain/rbac.go:92-94`) | Bộ mặc định; đọc khách mọi AM |
| `qac` (`services/farmhub/internal/modules/auth/domain/rbac.go:95-105`) | Bảng điều khiển (hoạt động hôm nay), Hồ sơ thu nợ, Tài khoản |
| `biz_ops` (`services/farmhub/internal/modules/auth/domain/rbac.go:106-108`) | Khách hàng, Hồ sơ thu nợ, Tài khoản |
| Không có vai (`services/farmhub/internal/modules/auth/domain/rbac.go:127-141`) | Như AM |

```tree
title: Vai lấy từ sơ đồ tổ chức (services/farmhub/internal/modules/auth/domain/rbac.go:165-195)
Đơn vị của người dùng | đổi sơ đồ là đổi vai
  QAC | qac
  Operations | BO hoặc CO
    BO | biz_ops
    CO | credit_ops
  Khối kinh doanh, một vùng | account_manager
```

> [!trap] Ẩn menu không phải là chặn dữ liệu
> Dữ liệu do từng module BFF kiểm (`services/farmhub/internal/modules/customer/customer_auth.go`); cần thêm ca gọi thẳng API.

### Xem với tư cách (`services/farmhub/internal/modules/auth/middleware.go:136-178`)

| | Xem với tư cách | Đăng nhập dưới tư cách |
|---|---|---|
| Cần quyền | Chuyển người dùng | Thêm đăng nhập như, toàn cục |
| Chọn được | Người trong phạm vi mình | Bất kỳ ai |
| Quyền người xem | Giữ lại | Bỏ hẳn |
| Log | `rbac VIEW_AS`, hai email | `rbac LOGIN_AS`, hai email |

| Khi đang xem | Hành vi |
|---|---|
| Sửa khách | BFF từ chối (`services/farmhub/internal/modules/customer/customer_auth.go:92-99`) |
| Đóng đơn | BFF từ chối (`services/farmhub/internal/modules/order/usecase/close_request_usecase.go:246-253`) |
| Đổi AM | BFF từ chối (`services/farmhub/internal/modules/customer/handlers/customer_am_change.go:18-22`) |
| Duyệt, Từ chối | Chỉ web ẩn nút (`services/bizapp_next/apps/farmhub-remix/app/features/sale-order-details/components/review-action.tsx:18-19`) |
| Nếu lọt | BFF không kiểm (`services/farmhub/internal/modules/order/agreements.go:371-392`); log mang danh tính người được xem |

### Duyệt ở FarmHub, sổ ở FarmNet

```seq
title: Duyệt hợp đồng nội địa từ FarmHub
actors: u=Người duyệt | hub=FarmHub | net=FarmNet
hub -> net: Danh sách chờ theo email @ services/farmhub/internal/modules/order/agreements.go:32-41 :: To Check, To Review, To Approval, Exception.
net --> hub: Nhật ký duyệt
note hub, net: Người duyệt kế tiếp là email ở dòng chờ đầu (agreements.go:18-29)
u -> hub: Bấm Duyệt hay Từ chối
hub -> net: Gửi email người duyệt @ services/farmhub/internal/modules/order/agreements.go:371-399 :: FarmNet quyết; nút Slack đi cùng đường.
u -> hub: Yêu cầu đóng đơn kèm lý do :: Màn hình báo "Đang chờ FarmNet xử lý".
hub -> net: FarmNet xét và quyết
```

| Trên đơn | Chi tiết |
|---|---|
| Nhật ký duyệt | Bảng tiêu chí xanh, vàng, cam, đỏ (`services/bizapp_next/apps/farmhub-remix/app/locales/vi/translation.json:2907-2950`) |
| FarmNet không trả lời | Thẻ chờ duyệt trả rỗng, không báo lỗi (`services/farmhub/internal/modules/order/agreements.go:124-128`) |

### Câu hỏi sản phẩm còn mở

| Câu hỏi | Vì sao chưa rõ |
|---|---|
| Trang Thanh toán còn dùng? | Có khoá, route nhưng luôn ẩn |
| Credit Ops cần trang nào? | Tạm nhận bộ trang AM |
| Chặn duyệt khi đang xem ở BFF? | Hiện chỉ web ẩn nút |
| Thẻ chờ báo lỗi khi FarmNet sập? | Hiện trả rỗng |
| Ai chủ sản phẩm FarmHub? | Chưa có trong CODEOWNERS |

## Làm

### Bài 1: ai thấy gì

Production, mọi cờ bật: mỗi người thấy mục nào?

| Người | Là ai |
|---|---|
| A | AM một vùng, không gán vai tay |
| B | Thuộc đơn vị QAC |
| C | Thuộc BO dưới Operations |
| D | `manager`, đang "Xem với tư cách" A |

```reveal
title: Xem đáp án
| Người | Vai | Thấy |
|---|---|---|
| A | `account_manager` | Mọi mục trừ Quản trị |
| B | `qac` | Bảng điều khiển, Hồ sơ thu nợ; `/sale-order` gặp 403 |
| C | `biz_ops` | Khách hàng, Hồ sơ thu nợ |
| D | Mượn A | Như A, nút Duyệt ẩn; log `rbac VIEW_AS` |
```

### Bài 2: tiêu chí chấp nhận cho trang mới

Ticket: "Thêm trang Lịch sử doanh thu theo khách cho AM, phát hành dần." Viết 4–6 tiêu chí.

```check
title: Tiêu chí của một trang FarmHub mới
- [ ] Khoá nào, hay khoá mới :: Thêm ở BFF và ROUTE_MAP (role-access.ts:15-16)
- [ ] Vai nào thấy, vai nào 403 :: Ghi cả QAC và BO
- [ ] Lọc theo AM ở BFF, có ca gọi thẳng API
- [ ] Cờ PostHog nào, tắt thì thanh bên ra sao
- [ ] Khi Xem với tư cách: nút ghi ẩn hoặc bị từ chối
- [ ] Nguồn không trả lời thì màn hình báo gì
```

## Kiểm tra

```quiz
? BO gõ thẳng địa chỉ trang Đơn hàng. Kết quả?
- Mở bình thường, BO làm với đơn
+ Trang 403, vai BO thiếu khoá sale_order
- BFF đăng xuất người dùng
! Xem `services/farmhub/internal/modules/auth/domain/rbac.go:106-108`.

? Mục Khối đã ẩn với QAC. Đủ để nói QAC không đọc được số Khối?
- Đủ, không còn đường vào trang
- Đủ, BFF lọc API theo khoá trang
+ Chưa, dữ liệu do BFF kiểm riêng
! `services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts` chỉ cho điều hướng và 403.

? Quản lý xem với tư cách AM, mở đơn chờ AM duyệt. Thấy gì?
+ Như AM thấy, không có nút Duyệt
- Nút Duyệt hiện, ghi tên quản lý
- Đơn bị ẩn với quản lý
! Web ẩn nút (`services/bizapp_next/apps/farmhub-remix/app/features/sale-order-details/components/review-action.tsx:18-19`).

? AM bấm Duyệt hợp đồng trên FarmHub. Bản ghi nào đổi?
- Hợp đồng trong database FarmHub
- Đơn trong tc-services
+ Hợp đồng trong FarmNet
! FarmHub chỉ gửi email người duyệt (`services/farmhub/internal/modules/order/agreements.go:371-392`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `services/farmhub/internal/modules/auth/domain/rbac.go` | Vai, khoá, luật lấy vai |
| `arch:services/farmhub.md` | FarmHub giữ gì |
