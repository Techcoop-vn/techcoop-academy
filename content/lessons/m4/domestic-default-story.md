---
id: domestic-default-story
title: "Khi đơn nội địa hỏng: khách không trả"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [credit-layers-story]
scene: domestic-default
summary: Cơ sở sấy sắn lấy đơn thứ hai rồi không trả. Đi theo từng ngày từ lúc hồ sơ thu nợ tự mở tới ngày quá hạn thứ 91, để thấy việc đòi nợ leo cấp thế nào và vì sao ở nội địa TechCoop là người chịu.
owner_team: people-platform
verified: 2026-11-26
goals:
  - Tính được dư nợ, số ngày quá hạn và khả dụng của khách ở một ngày bất kỳ sau một lần trả một phần
  - Kể được bốn nấc của việc thu nợ - hồ sơ mở trước hạn, AM báo cáo hằng tuần, cấp quản lý vào cuộc, hội đồng - và cái gì kích hoạt mỗi nấc
  - Giải thích vì sao ở đơn nội địa khoản không thu được nằm trên sổ TechCoop, và vì sao ngày quá hạn thứ 91 là một mốc
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/governance-and-committees.md
  - dwh:docs/glossary.md
  - https://english.luatvietnam.vn/tai-chinh/circular-31-2024-tt-nhnn-classification-of-assets-in-the-operation-of-commercial-banks-359315-d1.html
---

## Làm

Hạn mức 1 tỷ.

```reveal
title: 1. Ngày 45, chưa trả 300 triệu: dư nợ, DPD, khả dụng?
Dư nợ **836 triệu**, DPD **15**, khả dụng **0**; quá hạn không đổi trần, chỉ khoá phần dùng được.
```

```reveal
title: 2. Ngày 50 trả 300 triệu. "DPD về 0, mở khả dụng 464 triệu đi"?
Sai: 536 triệu còn lại vẫn quá hạn từ ngày 31, DPD **20**, khả dụng **0**.
```

```reveal
title: 3. Trả đủ 536 triệu ở ngày 80. Hồ sơ thu nợ cần gì?
Khả dụng về **1 tỷ**; hệ thống quét mỗi sáng và tự đóng hồ sơ hết quá hạn.
```

```reveal
title: 4. Xếp theo thời gian năm việc thu nợ.
| Việc | Khi nào | Ai |
|---|---|---|
| Hồ sơ tự mở | Ngày 20 (còn 10 ngày) | theo ngày |
| Khả dụng về 0 | Ngày 31 | theo ngày |
| AM ghi báo cáo cuộc gọi | Tuần đầu quá hạn | người |
| Quản lý vùng vào cuộc | Ngày 70 (ví dụ) | người |
| Hồ sơ lên hội đồng | sau đó | người |
```

```reveal
title: 5. Người mua không trả: ai chịu trước, xuất khẩu và đơn sắn?
Xuất khẩu: bên bảo lãnh, trong hạn mức; đơn sắn: TechCoop.
```

## Kiểm tra

```quiz
? Hồ sơ thu nợ tự mở lúc nào?
- Ngày 31, quá hạn đầu tiên
+ Ngày 20, còn 10 ngày tới hạn
- Ngày 40, quá hạn đủ 10 ngày
! Hoặc khi đã quá hạn.

? Ngày 50 trả 300 triệu trên 836 triệu hạn ngày 30. Đúng là?
+ Dư nợ 536 triệu, DPD 20, khả dụng 0
- Dư nợ 536 triệu, DPD 0, khả dụng 464 triệu
- Dư nợ 836 triệu, DPD 20, khả dụng 0
! Phần còn lại vẫn quá hạn từ ngày 31.

? Quá hạn 91 ngày: ngân hàng Việt Nam xếp nhóm nào?
- Nhóm 2, chưa đủ 180 ngày
+ Nhóm 3, đã là nợ xấu
- Nhóm 61–90 nội bộ
! Thông tư 31/2024/TT-NHNN: 91–180 ngày là nhóm 3.

? Khách không bao giờ trả 536 triệu. Ai chịu?
- NCC, hoàn tiền hàng
- Bên bảo lãnh, như mọi đơn
+ TechCoop, nợ nằm trên sổ
! Nội địa không có bảo lãnh; TechCoop vẫn trả lãi vốn vay.
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md`: không cấp khoản mới né quá hạn.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/governance-and-committees.md`: Hội đồng Thu hồi nợ (từ 2/2026).
- [Thông tư 31/2024/TT-NHNN, Điều 10](https://english.luatvietnam.vn/tai-chinh/circular-31-2024-tt-nhnn-classification-of-assets-in-the-operation-of-commercial-banks-359315-d1.html): năm nhóm nợ.
- [Từ điển Business](#l-glossary-mong): bảng nối ba bộ nhóm.
