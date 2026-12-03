---
id: credit-layers-story
title: "Từ khách lạ tới đơn đầu tiên: bốn lớp phòng thủ"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [domestic-financing-story, cast-story]
scene: credit-layers
summary: Một cơ sở sấy sắn chưa có lịch sử đi qua bốn lớp (biết khách, hạng, hạn mức, màu từng đơn) trước khi TechCoop trả đồng đầu tiên.
verified: 2026-11-26
goals:
  - Phân biệt E-KYC, F-KYC và nói được khi nào cần F-KYC 2
  - Tính hạn mức theo hai bước, công thức rồi trần của hạng, và tính khả dụng trên dư nợ gồm phí
  - Chấm màu một đơn theo luật "xấu nhất thắng" và giải thích vì sao thiếu bằng chứng không bao giờ là Xanh
  - Nói được vì sao một khách quá hạn không được giải ngân thêm dù hạn mức còn
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/partner-tiers-and-domestic-credit-limits.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md
---

## Làm

Ngưỡng dùng đúng như câu chuyện ở trên.

```reveal
title: 1. Doanh thu 60 tỷ/năm, điểm 50. Hạn mức tối đa? Cần F-KYC 2?
Công thức ra 7,5 tỷ nhưng hạng **Pro** (từ 50 tỷ) trần **3.000 triệu**, là trần chứ không phải quyền; xin trên 1 tỷ nên **cần F-KYC 2**.
```

```reveal
title: 2. Mua 800, bán 830, trả sau 30 ngày, còn lại Xanh. Màu gì?
30/800 = **3,75%** (3% tới dưới 4%) là **Cam**, theo ngày vẫn Xanh; xấu nhất thắng nên **Cam**.
```

```reveal
title: 3. Nợ 627 (HMCN 1.000, chưa quá hạn), xin đơn bán 330?
Trong hạn mức (khả dụng 373), sau đó còn **43**; đơn vẫn phải chấm màu và duyệt riêng.
```

```reveal
title: 4. Thiếu giấy hợp đồng, bốn tiêu chí Xanh. Vì sao không Xanh?
Thiếu dữ liệu tính **Đỏ**; nếu tính Xanh thì không nộp gì là nhanh nhất.
```

## Kiểm tra

```quiz
? Doanh thu 30 tỷ, công thức ra 3,5 tỷ, trần Standard 1 tỷ. HMCN tối đa?
- 3.500 triệu, theo công thức
+ 1.000 triệu, trần chặn lại
- 2.500 triệu, doanh thu một tháng
! Con số trần có thể đổi theo bản chính sách hiện hành.

? HMCN 1.000, trả NCC 600, khách nợ 627. Khả dụng?
- 400, trừ số đã trả NCC
- 1.000, chưa tới hạn
+ 373, trừ số khách nợ
! Dư nợ 627 đã gồm phí 30 ngày.

? Quá hạn 5 ngày, HMCN 1.000, nợ 627. Đơn mới 200?
- Được, vẫn dưới 1.000
+ Không, khả dụng đã về 0
- Được, nếu đơn chấm Xanh
! Trả xong khoản quá hạn thì khả dụng mở lại.

? Khách mới hạng Standard, qua E-KYC. Đã được nợ 1 tỷ?
- Rồi, hạng cho tới 1 tỷ
- Rồi, sau F-KYC 2
+ Chưa, HMCN phải được duyệt trước
! Trần là giới hạn, không phải quyền.
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/partner-tiers-and-domestic-credit-limits.md`: hạng, trần HMCN, các mức KYC; hỏi Credit Ops bản hiện hành.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md`: người đề nghị không tự duyệt.
- [Corporate Finance Institute: 5 Cs of Credit](https://corporatefinanceinstitute.com/resources/commercial-lending/5-cs-of-credit/): khung kinh điển để so.
