---
id: people-roles-story
title: Một đơn hàng chuyền qua bao nhiêu bàn tay
level: foundation
kind: story
minutes: 7
roles: [all]
prereq: [cast-story, credit-layers-story, money-controls-story]
scene: people-roles
summary: Đi theo một đơn 20 tấn sắn lát từ cuộc gọi 8 giờ sáng tới lúc nhà cung cấp được trả chiều hôm sau, để thấy mỗi vai làm gì, vì sao cần nhiều người, và vì sao câu "tới đâu rồi" khó trả lời.
owner_team: people-platform
verified: 2026-11-26
goals:
  - Xếp đúng thứ tự các vai một đơn nội địa đi qua và nói mỗi vai kiểm điều gì
  - Giải thích Max O/S là gì và tính được mức Max O/S tối thiểu AM phải phân cho một khách trước một đơn mới
  - Chỉ ra đơn đang nằm ở bàn nào tại một giờ cho trước, và nói vì sao thiếu một chỗ nhìn chung thì câu hỏi này khó
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md
---

## Làm

Kiểm bằng mốc giờ trên thanh số liệu.

```reveal
title: 1. Ngày 1 lúc 10:00, đơn ở bàn ai? Lúc 14:30?
10:00 ở **Biz Ops** (9:00 tới 11:00); 14:30 ở **OM** (14:00 tới 15:00).
```

```reveal
title: 2. Nợ 300 triệu, Max O/S 380 triệu. Đơn mới 120 triệu đi được?
Chưa: dư nợ 420 vượt 380; AM phải nâng lên ít nhất **420 triệu**, không quá hạn mức tín dụng.
```

```reveal
title: 3. "Treasury trả NCC ngay khi xe rời kho NCC"?
Rủi ro giao thiếu, hỏng, khách từ chối; chỉ trả khi có hoá đơn NCC và **bằng chứng giao hàng** tại kho khách.
```

```reveal
title: 4. Bao nhiêu lần chuyển tay, phê duyệt, giờ?
**5 lần chuyển tay**, **2 phê duyệt** (Credit Ops, OM), **31 giờ** (8:00 ngày 1 tới 15:00 ngày 2).
```

```reveal
title: 5. 13:00 ngày 1, AM cần thấy gì để trả lời khách?
Đơn ở bước nào (Credit Ops), phê duyệt nào (chưa có), ai giữ từ lúc nào (11:00).
```

## Kiểm tra

```quiz
? Max O/S của một khách là gì?
- Hạn mức tín dụng tối đa
+ Trần dư nợ AM phân trong tháng
- Số được trả chậm mỗi đơn
! Max O/S nằm dưới hạn mức tín dụng, không thay nó.

? Nợ 1 tỷ, thêm đơn 500 triệu. Max O/S ít nhất?
- 500 triệu
- 1 tỷ
+ 1,5 tỷ
! Trần cho toàn bộ dư nợ, gồm cả đơn mới.

? Ai kiểm hạn mức và khoản quá hạn?
- AM, hiểu khách nhất
- OM, duyệt cấp quản lý
+ Credit Ops, duyệt tín dụng
! Credit Ops kiểm độc lập với người mang đơn.

? Vì sao 13:00 AM không trả lời khách ngay?
+ Không có chỗ nhìn chung cả chuỗi
- Credit Ops làm chậm quy định
- AM chưa được hỏi bàn khác
! Không bàn nào sai; mỗi bàn chỉ thấy phần mình.
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md`: "Required handoffs", điều kiện trả NCC.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md`: định nghĩa các vai, O/S.
- [Bản đồ tổ chức](#l-org-map): vùng, hub, hội đồng.
