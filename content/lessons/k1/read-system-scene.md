---
id: read-system-scene
title: "Đọc một scene hệ thống: nghiệp vụ trước, code khi cần"
level: theory
kind: concept
minutes: 4
roles: [all]
prereq: [odoo-records-101]
summary: Mỗi bước ở S2 có lớp nghiệp vụ hiện sẵn và lớp code gập lại; Product đọc lớp nghiệp vụ và thẻ Product, kỹ sư mở lớp code; cách mở đúng dòng từ một citation và làm gì khi dòng đã trôi.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Tách một bước hệ thống thành lớp nghiệp vụ (đổi gì, ai làm, người dùng thấy gì) và lớp code
  - Mở đúng file và dòng từ một citation, và tìm lại được khi số dòng đã trôi
  - Biết vai trò của mình đọc lớp nào và thẻ nào ở cuối scene
sources:
  - services/farmnet/src/agreement/models/agreement.py
  - services/farmnet/src/farmnet_sale_order/models/disbursement.py
---

## Khởi động

```reveal
title: Viết trạng thái hợp đồng chờ kiểm theo quy ước.
draft (To Check): key để grep, nhãn để khớp màn hình.
```

```reveal
title: Người dùng không thấy nút. Hai nguyên nhân?
Không thuộc group của nút, hoặc record chưa ở trạng thái hiện nút.
```

## Hiểu

Mỗi bước S2 chia hai lớp.

```layers
title: Giải phẫu một bước S2
Lớp nghiệp vụ (hiện sẵn) :: Đổi gì ~ một câu | Ai làm ~ vai trò | Người dùng thấy ~ màn hình, nút | Một định danh ~ tối đa một key (Nhãn)
Lớp code (gập) :: Citation ~ file và dòng | Hàm, field ~ action_* | Cờ ~ cấu hình đổi hành vi
Cuối scene :: Thẻ tổng kết ~ mọi người | Thẻ Product ~ chủ hệ thống, lỗi, chỉ số
```

| Vai trò | Đọc mặc định | Mở khi cần |
|---|---|---|
| Product | Lớp nghiệp vụ, thẻ Product | Hiếm; hỏi kỹ sư |
| QA | Lớp nghiệp vụ, đúng chữ màn hình | Lớp code: điều kiện, cờ, mã lỗi |
| Kỹ sư | Cả hai lớp | File theo citation |

### Bước mẫu: "Điều kiện" trong [Đơn nội địa đi qua FarmNet](#l-flow-domestic-order-story)

| Lớp | Bước TO CHECK | Nguồn |
|---|---|---|
| Nghiệp vụ | BO bấm TO CHECK trên hợp đồng khung | |
| Nghiệp vụ | Đã xác nhận: draft (To Check); chưa: lỗi | |
| Code | `action_to_check`, chỉ group `agreement.user` thấy | `services/farmnet/src/agreement/views/agreement_views.xml:70` |
| Code | Kiểm SO ở `sale`, PO ở `purchase`, ghi `stage = draft` | `services/farmnet/src/agreement/models/agreement.py:883-908` |
| Code | Người kiểm lấy từ `biz_ops_2` của khách | `services/farmnet/src/agreement/models/agreement.py:910-932` |

### Đọc citation

| `services/farmnet/src/agreement/models/agreement.py:883-908` | |
|---|---|
| Repo | `tc-api` khi không tiền tố; `arch:`, `infra:`, `dwh:` là repo khác ([Học ở TechCoop Academy thế nào](#l-welcome)) |
| Dòng | 883 tới 908, trên nhánh `main` |
| Số dòng trôi | Tìm theo tên hàm, ví dụ `def action_to_check`; bấm **Báo bài này sai** |

## Làm

Xếp từng dòng vào lớp rồi mới mở đáp án.

| Bước CONFIRM giải ngân | Nguồn |
|---|---|
| Group `disbursement_approve` (hoặc group khoản Fast) bấm CONFIRM | `services/farmnet/src/farmnet_sale_order/views/disbursement_views.xml:128` |
| Khoản đang ở `to_check` | |
| `action_confirm` kiểm nguồn vốn, ngày giải ngân | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1072` |
| Ghi `state = confirmed`, người, giờ | |
| Có thể ghi `farmlink_outstanding = repayment_amount` | |
| Server không kiểm người xác nhận khác người TO CHECK | |

```reveal
title: 1. Lớp nghiệp vụ, tối đa một key (Nhãn)?
Người có quyền duyệt xác nhận, khoản sang confirmed (Confirmed); thiếu nguồn vốn hoặc ngày thì báo lỗi (`services/farmnet/src/farmnet_sale_order/constants.py:9-20`).
```

```reveal
title: 2. Gì vào lớp code, gì lên thẻ Product?
Group, `action_confirm`, `farmlink_outstanding` vào lớp code; "một người vừa đẩy vừa duyệt" lên thẻ Product như rủi ro.
```

## Kiểm tra

```quiz
? Lớp nghiệp vụ được tối đa mấy định danh code?
- Không giới hạn, miễn có citation
+ Một, dạng key (Nhãn)
- Ba, theo luật ba khái niệm
! Còn lại nằm trong lớp "Xem code" gập lại.

? Product đọc phần nào của scene S2?
- Lớp code, để kiểm kỹ sư
- Chỉ thẻ tổng kết
+ Lớp nghiệp vụ và thẻ Product
! Product mặc định ẩn lớp code.

? QA viết ca kiểm thử CONFIRM. Khi nào mở lớp code?
- Không bao giờ, nghiệp vụ là đủ
- Luôn luôn, nghiệp vụ hay sót
+ Khi cần điều kiện, quyền, cờ
! Điều kiện `action_confirm` chính là ca kiểm thử (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1072`).
```

## Đọc thêm

- `services/farmnet/src/agreement/models/agreement.py`: đọc trọn `action_to_check`.
- [Đơn nội địa đi qua FarmNet](#l-flow-domestic-order-story): scene S2 đầu tiên.
