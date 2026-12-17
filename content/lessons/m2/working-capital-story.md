---
id: working-capital-story
title: "Khoảng trống vốn: vì sao người đứng giữa luôn thiếu tiền"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [agri-chain-story, coops-traders-story]
scene: working-capital
summary: Một HTX cà phê bán có lãi mà vẫn chỉ mua nổi 23% hàng của xã viên. Đếm số ngày tiền bị kẹt, thử ba cách rút ngắn, rồi xem tài trợ thương mại chuyển khoảng trống sang ai.
owner_team: academy
verified: 2026-11-26
goals:
  - Phân biệt vốn lưu động với vốn đầu tư bằng một ví dụ của mình
  - Tính số ngày tiền bị kẹt (CCC = DIO + DSO − DPO) và số vốn bị giam cho một cơ sở thu mua
  - Giải thích vì sao ba cách rút ngắn có giới hạn và tài trợ thương mại chuyển rủi ro sang ai
sources:
  - https://corporatefinanceinstitute.com/resources/accounting/cash-conversion-cycle/
  - https://ico.org/documents/cy2018-19/pj-134e-vietnam-farmers-access-finance.pdf
---

## Làm

Cơ sở sấy sắn ở Tây Ninh (số liệu minh hoạ):

```facts
60 triệu :: mua sắn mỗi ngày
5 ngày :: nông hộ cho nợ
10 ngày :: sấy, chờ đủ chuyến
30 ngày :: nhà máy trả sau
1,5 tỷ :: tiền mặt của cơ sở
```

```reveal
title: 1. Số ngày tiền bị kẹt?
DIO 10 + DSO 30 − DPO 5 = **35 ngày**.
```

```reveal
title: 2. Cần bao nhiêu vốn? 1,5 tỷ mua nổi mấy phần?
60 triệu × 35 = **2,1 tỷ**; 1,5 / 2,1 ≈ **71%**; còn lại phải bán chỗ khác.
```

```reveal
title: 3. Bên có vốn trả ngay rồi chờ nhà máy. Ai kẹt?
Cơ sở còn **5 ngày** (giam 300 triệu); bên có vốn ôm **1,8 tỷ** phải thu.
```

```reveal
title: 4. Xin nông hộ cho nợ 20 ngày được không?
Nông hộ cũng thiếu tiền: họ sẽ đòi giá cao hơn hoặc bán cho người trả ngay.
```

## Kiểm tra

```quiz
? Khoản nào là vốn lưu động?
- Máy sấy dùng mười năm
+ Tiền cà phê cân tuần này
- Kho chứa 500 tấn
! Máy sấy, kho là vốn đầu tư.

? Hàng nằm 15 ngày, khách trả sau 30, được nợ 10. Kẹt?
- 55 ngày
- 25 ngày
+ 35 ngày
! CCC = DIO + DSO − DPO.

? Nhà máy từ chối trả sau 30 ngày thay vì 45. Vì sao?
- Muốn ép giá HTX
+ Cũng đang chờ người mua trả
- Không tin chất lượng
! Rút ngắn cho HTX là kéo dài khoảng trống của nhà máy.

? Bên có vốn trả HTX ngay, chờ nhà máy 45 ngày. Khoảng trống đi đâu?
- Biến mất, HTX đã nhận đủ
- Vẫn ở HTX, lãi thấp hơn
+ Sang bên có vốn, kèm rủi ro
! Nên cần phí, thẩm định người mua và hạn mức.
```

## Đọc thêm

- [Corporate Finance Institute: CCC](https://corporatefinanceinstitute.com/resources/accounting/cash-conversion-cycle/): công thức CCC.
- [ICO: Vietnam farmers' access to finance](https://ico.org/documents/cy2018-19/pj-134e-vietnam-farmers-access-finance.pdf): nông dân cà phê thiếu tín dụng.
