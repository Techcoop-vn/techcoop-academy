---
id: products-needs-story
title: "Mỗi nỗi đau một công cụ: các sản phẩm của TechCoop"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [people-roles-story]
scene: products-needs
summary: Từ Excel, Zalo và giấy tới sáu hệ thống chính, mỗi hệ thống trả lời một câu hỏi nghiệp vụ; bốn công cụ phụ và bảng tra câu hỏi → hệ thống.
owner_team: academy
verified: 2026-11-26
goals:
  - Ghép đúng sáu hệ thống chính (FarmNet, FarmLink, tc-services, FarmHub, FarmGate, Cerify) với nhu cầu nghiệp vụ mỗi hệ thống phục vụ
  - Với một câu hỏi nghiệp vụ, nói được nên mở hệ thống nào trước khi đi hỏi người
  - Kể tên bốn nhóm sản phẩm và bốn công cụ phụ, và nói vì sao công cụ phụ không mang nghiệp vụ riêng
sources:
  - arch:system-map.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/company-overview.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/business-lines-and-growth-programs.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/how-techcoop-secures-supply.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/fda-3s-advisory-services.md
---

## Làm

Gặp câu hỏi nghiệp vụ, đoán hệ thống nào giữ câu trả lời trước khi hỏi người.

### Ghép câu hỏi với hệ thống

```reveal
title: 1. Khoản giải ngân tháng trước đến hạn ngày nào: AM xem đâu, khách xem đâu?
AM xem **FarmHub**, số gốc ở **FarmLink**; khách tự xem trên **TechCoop Connect**.
```

```reveal
title: 2. Người mua hỏi lô điều từ vùng trồng nào, QC ra sao?
**Cerify**: QC ghi bằng qc-app, Cerify nối lô với vùng trồng.
```

```reveal
title: 3. Đơn bán nội địa đã có hoá đơn, đã giao chưa?
**FarmNet**: hợp đồng, đơn bán, đơn mua, giao hàng, hoá đơn nội địa.
```

```reveal
title: 4. Khách mới trên FarmHub: có gõ lại vào FarmNet?
Không: **tc-services** giữ danh sách khách gốc, cả hai trỏ về một bản ghi.
```

```reveal
title: 5. Tổng doanh thu tháng theo vùng, nội địa lẫn xuất khẩu?
**Kho dữ liệu**: gom số từ FarmNet, FarmGate và hệ thống khác.
```

### Vì sao không dồn hết vào một hệ thống

```reveal
title: 6. "Sao không làm một phần mềm duy nhất?" Hai lý do.
| Lý do | Ví dụ |
|---|---|
| Nghiệp vụ khác nhau | Xuất khẩu có hải quan, ngoại tệ, bảo lãnh |
| Người dùng khác nhau | AM, Treasury, khách cần màn hình riêng |

Chỗ dùng chung (khách, điểm chấm, màu rủi ro) gom về tc-services.
```

## Kiểm tra

```quiz
? "Tôi còn nợ bao nhiêu?": hệ thống nào giữ số gốc?
- FarmNet, giữ hoá đơn nội địa
+ FarmLink, giải ngân và nhận trả nợ
- FarmHub, AM xem mỗi sáng
! FarmHub chỉ hiển thị lại cho AM.

? Vì sao mọi hệ thống nối về tc-services?
- Chỉ nó được chuyển tiền
- Nó là bàn làm việc của AM
+ Giữ khách gốc, điểm chấm, màu rủi ro
! Chuyển tiền là FarmLink, bàn AM là FarmHub.

? Lô tiêu cần chứng từ vận tải và chia lợi nhuận. Hệ thống nào?
- FarmNet, cũng giữ đơn bán
- Cerify, dùng cho xuất khẩu
+ FarmGate, giữ thương vụ tới quyết toán
! Cerify lo chất lượng; FarmNet chỉ cho nội địa.

? Vì sao kho dữ liệu, Frappe People, Groot, TechCoop Connect không lên sân khấu?
- Sản phẩm cũ, đang bị FarmHub thay
+ Đọc hoặc phục vụ quanh sáu hệ thống
- Chỉ dùng cho mảng xuất khẩu thôi
! Chúng không tự mang nghiệp vụ mua bán hay chuyển tiền.
```

## Đọc thêm

### Bức tranh rộng hơn

Chỉ cần nhận ra khi gặp trong tài liệu nội bộ.

| Khái niệm | Nghĩa ngắn |
|---|---|
| Năm nút thắt xuất khẩu | Sản lượng · chuẩn · chứng nhận · giao trễ · lệch ngày trả |
| Ba "đường ray" | Kiểm nguồn · thực hiện đơn · vốn đúng thương vụ |
| Bốn dòng kinh doanh | BL1 nội địa · BL2 xuất nhập khẩu · BL3 OEM · BL4 công nghệ, dịch vụ |
| OEM | Thuê nhà máy đối tác chế biến theo quy cách |
| 3S (còn gọi FDA) | Tư vấn kiểu thuê giám đốc theo việc |

### Nguồn

- `arch:system-map.md`: "Products and the systems behind them"; đầy đủ ở [Bản đồ hệ thống](#l-system-map).
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/company-overview.md`: năm nút thắt, ba đường ray.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/business-lines-and-growth-programs.md`: bốn dòng kinh doanh, kiểm soát OEM.
