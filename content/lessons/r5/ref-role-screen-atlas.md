---
id: ref-role-screen-atlas
title: Atlas vai trò × việc hằng ngày × màn hình
level: theory
kind: reference
minutes: 15
roles: [pm, frontend, qa]
prereq: [flow-am-day-story, people-roles-story]
summary: Một bảng tra cho mỗi vai trong và ngoài TechCoop: việc hằng ngày, hệ thống, trang họ mở, nút họ bấm để quyết, và con số họ nhìn; kèm bảng "xem như" ở từng hệ thống và các bẫy khi viết ticket theo vai.
owner_team: farmgate
verified: 2026-12-14
goals:
  - Với một việc cụ thể (duyệt hợp đồng nội địa, khớp sao kê, ghi bước QC), chỉ ra vai làm việc đó, hệ thống và trang
  - Với một vai, kể con số họ nhìn hằng ngày và hệ thống tính con số đó
  - Nói được hệ thống nào có "xem như" và nó cho làm gì
  - Phát hiện khi một ticket viết cho sai màn hình hoặc sai vai
sources:
  - services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts
  - services/farmhub/internal/modules/auth/domain/rbac.go
  - services/farmgate/frontend/src/routes.ts
  - services/farmnet/src/farmnet_user_role/data/farmnet_role.xml
  - services/cerify/internal/core/models.go
---

## Hiểu

Bảng tra khi viết ticket: vai nào mở màn hình nào, bấm nút nào, nhìn con số nào. Thứ tự công việc ở [Bao nhiêu bàn tay](#l-people-roles-story), một vai qua code ở [Buổi sáng của AM](#l-flow-am-day-story).

```map
focus: am, ops, customer, cerify-user, farmhub-web, farmgate-web, odoo-ui, bank-dashboard, connect-app, zalo-admin, cerify-web, qc-app
caption: Bốn nhóm người dùng, tám giao diện; một người thường dùng hai, ba giao diện mỗi ngày.
```

### Bảng chính

| Vai | Việc hằng ngày | Hệ thống | Màn hình | Nút quyết định | Con số họ nhìn |
|---|---|---|---|---|---|
| AM nội địa | Gọi khách đến hạn, theo đơn, duyệt hợp đồng | FarmHub web | Bảng điều khiển, Khách hàng, Đơn hàng, Hồ sơ thu nợ | Duyệt, Từ chối; yêu cầu đóng đơn | Doanh thu, công nợ; quá hạn theo DPD |
| AM xuất khẩu | Cơ hội bán tới ký, hợp đồng, lần giao | FarmGate web | Your work, Opportunities, Sales, Contracts, Deliveries | Chuyển giai đoạn (Next) | Doanh thu, dư nợ; màu rủi ro |
| Quản lý vùng | Theo dõi vùng, hỗ trợ AM | FarmHub web | Bảng điều khiển (Khối, Kế hoạch), Tài khoản | Xem với tư cách AM | Doanh thu, công nợ theo vùng, AM |
| Biz Ops (BO) nội địa | Tạo đơn, hợp đồng khung, khoản giải ngân | Odoo FarmNet; FarmHub web | Đơn, hợp đồng, giải ngân; Khách hàng, Hồ sơ thu nợ | TO CHECK | Số tiền, ngày giải ngân; khách mình |
| Credit Ops (CO) | Kiểm tín dụng hợp đồng, giải ngân | Odoo FarmNet; FarmHub web | Thẻ chờ duyệt, khoản giải ngân | Duyệt khi tới lượt CO | Màu rủi ro; khách mình |
| Người giữ vai duyệt giải ngân | Xác nhận, duyệt giải ngân nội địa | Odoo FarmNet | Khoản giải ngân | CONFIRM, rồi APPROVE hoặc REFUSE | Số tiền, nguồn của khoản |
| Operations Manager (OM) | Quyết yêu cầu đóng đơn | Odoo FarmNet; Slack | Yêu cầu đóng đơn | CLOSE SO hoặc KEEP OPEN | Hoá đơn, phiếu chi còn mở |
| Nhân viên Exim | Hợp đồng, giao nhận, đối tác; lập phiếu thanh toán | FarmGate web; Odoo FarmGate | Contracts, Deliveries, Receipts, Purchases, Parties; phiếu (Odoo) | Gửi phiếu đi kiểm | Chứng từ thiếu; phiếu so hạn mức khả dụng |
| FinOps, Kế toán | Kiểm chứng từ, phiếu; khớp giao dịch ngân hàng | Odoo FarmGate, FarmNet, FarmLink | Phiếu thanh toán; giao dịch ngân hàng | Check, gửi duyệt; settle | Phần chưa phân bổ |
| Treasury (ngân quỹ) | Lập lệnh, chi tiền, số dư, đối soát | Odoo FarmNet, FarmGate; bank-dashboard | Lệnh chi; số dư, đối soát, tài khoản ảo | LẬP LỆNH, KIỂM SOÁT; chi tiền | Số dư, giao dịch chưa khớp |
| QC manager | Soạn quy trình, giao việc, xuất báo cáo | Cerify web | QC portal: quy trình, việc, lô, báo cáo | Phát hành, kích hoạt, xuất PDF, hoàn tất | Việc theo trạng thái; vấn đề mở |
| Nhân viên QC | Check-in, ghi bước, chụp ảnh, gộp lô | qc-app; Telegram | Danh sách việc, form bước, đọc số từ ảnh | Check-in, ghi bước, gộp lô, Check-out | Bản ghi chờ đồng bộ; số lô |
| Khách hàng (Connect) | Xem đơn, công nợ; nhận tin giải ngân | App Connect; nhóm Zalo | Đơn, khoản, ô công nợ, tài liệu, hộp thư | Chỉ xem; quản trị thêm, khoá người liên hệ | Còn nợ bốn nhóm DPD; nhãn đơn |
| Nhân viên vận hành Connect | Nhóm Zalo, thông báo, người dùng app | zalo-admin | Channels, Notifications, Users, Dashboard | Chuyển nhóm, bật tắt kênh, khoá user | Lượt gửi theo trạng thái |
| Chủ, admin workspace Cerify | Thành viên, vai, mời người mua, truy xuất | Cerify web | Settings (Members, Roles), lần giao | Mời người mua, tạo link | Hạn của link |
| Người mua (Cerify) | Xem đơn bán, khiếu nại, truy xuất | Cerify web, cổng người mua | Portal: đơn, khiếu nại, truy xuất | Gửi khiếu nại kèm file | Báo cáo truy xuất lần giao |

### Nguồn của từng dòng

| Vai | Nguồn |
|---|---|
| AM nội địa, Quản lý vùng | vai và trang `services/farmhub/internal/modules/auth/domain/rbac.go:79-108`; thanh bên `services/bizapp_next/apps/farmhub-remix/app/components/layouts/main/main-layout-content.tsx:44-153`; duyệt hợp đồng `services/farmhub/internal/modules/order/agreements.go:371-399`; xem với tư cách `services/farmhub/internal/modules/auth/middleware.go:136-178` |
| AM xuất khẩu | route và quyền `services/farmgate/frontend/src/routes.ts:18-73`; Your work theo vai `services/farmgate/frontend/src/routes/your-work-route.tsx:14-22` |
| BO, CO | vai Odoo `services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:253-314`; BO chỉ thấy khách mình `services/farmnet/src/farmnet_sale_order/security/groups_sale_order.xml:116-125`; CO trên FarmHub `services/farmhub/internal/modules/auth/domain/rbac.go:91-94` |
| Duyệt giải ngân | nút và nhóm `services/farmnet/src/farmnet_sale_order/views/disbursement_views.xml:128-136`; vai duyệt `services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:811-820` |
| OM | nút và người quyết `services/farmnet/src/farmnet_sale_order/models/sale_order_close_request.py:368-393` |
| Nhân viên Exim | trang web `services/farmgate/frontend/src/routes.ts:27-64`; người dùng web `services/farmgate/PRODUCT.md:11-13`; vượt hạn mức sang BOD `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3640-3675` |
| FinOps, Kế toán | chuỗi quyền phiếu `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:24-32`; nhóm FarmLink `services/farmlink/src/farmlink_base/security/groups.xml:11-69`; settle cần quyền riêng `services/farmlink/src/farmlink_disbursement/models/bank.py:678-688` |
| Treasury | nút ngân quỹ `services/farmnet/src/farmnet_treasury/views/treasury.xml:8-11`; trang bank-dashboard `services/bizapp_next/apps/bank-dashboard/app/routes.ts:20-36`; thuộc bank-service `arch:services/bank-service.md:9-12` |
| QC manager, Nhân viên QC | trang QC portal `services/bizapp_next/apps/cerify/app/routes/qc-portal.tsx`; thao tác của phiên QC `services/cerify/graph/directives/qc_operations.go:5-23`; kênh Telegram `services/cerify/internal/core/qc_telegram_models.go:43-56` |
| Khách hàng, Vận hành Connect | khối trên app `services/anchor-server/cmd/server/routes.go:660-786`; trang zalo-admin `services/bizapp_next/apps/zalo-admin/app/routes.ts:23-108` |
| Workspace Cerify, Người mua | vai nền `services/cerify/internal/core/models.go:11-14`; cổng người mua `services/cerify/internal/infrastructure/auth/customer_operation_policy.go:11-37` |

### "Xem như" ở từng hệ thống

| Hệ thống | Ai được | Làm gì | Nguồn |
|---|---|---|---|
| FarmHub | Quyền chuyển người dùng, trong phạm vi | Một số ghi bị chặn; log cả hai email | `services/farmhub/internal/modules/auth/middleware.go:136-178` |
| FarmGate | admin | View-as, hết khi admin ngừng hoạt động | `services/farmgate/salefarmgate/farmdigital_farmgate_api/shared/http.py:155-166` |
| bank-dashboard | theo quyền dashboard | trang xem như | `services/bizapp_next/apps/bank-dashboard/app/routes.ts:9` |
| Connect | admin trên zalo-admin | xem thay khách, user; hộp thư từ chối | `services/anchor-server/cmd/server/routes.go:254-256` |
| Cerify | chỉ super admin, khi cờ bật (mặc định tắt) | như một thành viên workspace | `services/cerify/internal/infrastructure/config/config.go:189` |

### Ba bẫy khi viết ticket theo vai

| Bẫy | Thực tế | Ticket phải |
|---|---|---|
| Ẩn menu là chặn dữ liệu | Route chỉ quyết thanh bên, 403; server mới chặn (`services/farmgate/DESIGN.md:299`) | Thêm ca gọi thẳng API bị từ chối |
| Một việc, một hệ thống | Duyệt hợp đồng nội địa trên FarmHub, bản ghi ở FarmNet; phiếu xuất khẩu ở Odoo FarmGate (`services/farmgate/frontend/src/routes.ts:18-73`) | Nói rõ màn hình hệ thống nào |
| Cùng tên vai, cùng nghĩa | "BO" FarmNet bó nhiều nhóm (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:253`); FarmHub `biz_ops` hẹp (`services/farmhub/internal/modules/auth/domain/rbac.go:106-108`) | Ghi tên hệ thống cạnh vai |

## Làm

Tra bảng: mỗi câu một vai, một hệ thống, một trang.

| # | Tình huống |
|---|---|
| 1 | Khách trả xong, FarmHub vẫn báo nợ: ai kiểm khớp, ở đâu? |
| 2 | Bước cân lô sầu riêng ghi sai: ai sửa, thế nào? |
| 3 | Người mua hỏi lô từ vườn nào: ai gửi gì? |
| 4 | Quản lý vùng thấy danh sách gọi của AM trống |

```reveal
title: Xem đáp án
1. FinOps hoặc người có quyền settle trên Odoo FarmLink (`services/farmlink/src/farmlink_disbursement/models/bank.py:678-688`). 2. QC ghi bản đính chính trên qc-app, bản cũ không bị ghi đè ([Cerify như một sản phẩm](#l-prod-cerify)). 3. Thành viên workspace tạo link, hoặc người mua tự mở cổng. 4. Xem với tư cách AM đó, mở Hồ sơ thu nợ.
```

## Kiểm tra

```quiz
? AM xuất khẩu cần thấy hạn mức khi lập phiếu thanh toán. Sửa màn nào?
- Hồ sơ thu nợ trên FarmHub
+ Phiếu thanh toán trong Odoo FarmGate
- Your work trên FarmGate web
! Web chỉ có danh sách và trang duyệt phiếu, chưa có màn lập phiếu (`services/farmgate/frontend/src/routes.ts:28-30`).

? Ai bấm CLOSE SO đóng đơn nội địa?
- AM, trang Đơn hàng FarmHub
- BO, đơn bán trong Odoo
+ OM của khách, FarmNet hoặc Slack
! AM chỉ gửi yêu cầu (`services/farmnet/src/farmnet_sale_order/models/sale_order_close_request.py:368-393`).

? BO mở FarmHub thấy mục nào?
- Mọi mục như AM, trừ Quản trị
+ Khách hàng và Hồ sơ thu nợ
- Đơn hàng và Hồ sơ thu nợ
! Xem `services/farmhub/internal/modules/auth/domain/rbac.go:106-108`.

? "Xem như" thành viên workspace Cerify trên production: điều gì đúng?
- Mọi admin workspace dùng được
- Không hệ thống nào có tính năng này
+ Chỉ super admin, khi cờ bật
! Cờ mặc định tắt (`services/cerify/internal/infrastructure/config/config.go:189`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `services/farmhub/internal/modules/auth/domain/rbac.go` | Vai FarmHub |
| `services/farmgate/frontend/src/routes.ts` | Trang FarmGate web, quyền mở |
| `services/farmnet/src/farmnet_user_role/data/farmnet_role.xml` | Vai Odoo FarmNet |
