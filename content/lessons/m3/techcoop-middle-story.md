---
id: techcoop-middle-story
title: "TechCoop đứng giữa: mua, bán, trả trước, thu sau"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [bank-gap-story, books-101-story]
scene: techcoop-middle
summary: Một đơn 10 tấn cà phê giữa HTX Cư M'gar và nhà rang Biên Hoà cho thấy TechCoop tự đứng tên mua và bán, trả HTX khi hàng đã giao, thu nhà rang sau 30 ngày, và gánh rủi ro ở giữa.
verified: 2026-11-26
goals:
  - Kể lại bằng lời của mình vì sao TechCoop ký hai hợp đồng thay vì giới thiệu hai bên cho nhau
  - Chỉ ra ai là khách hàng, ai là nhà cung cấp trong một đơn bất kỳ
  - Giải thích giải ngân và dư nợ bằng con số của đơn ví dụ
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/products-and-services.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/company-history-and-growth.md
---

## Khởi động

```reveal
title: 1. Hoá đơn 1.025 triệu chưa trả: là tiền chưa?
Chưa, đó là **phải thu**; chỉ tiền hiện trên sao kê mới là tiền.
```

```reveal
title: 2. Không vay được ngân hàng, người giữa chuỗi lấy tiền đâu?
Tín dụng ngầm (ứng trước ép giá, giao trước trả sau, bán chịu), thường đắt hơn lãi ngân hàng.
```

## Làm

Kiểm bằng thanh số liệu trên sân khấu.

```reveal
title: 1. Nhà rang trả chậm 9 ngày. Ai trả lãi bên cho vay?
TechCoop: HTX đã nhận đủ 1.000 triệu từ ngày 1, lãi chạy trên sổ TechCoop.
```

```reveal
title: 2. HTX bán cà phê tháng 11, mua phân trả chậm tháng 3. Khách hay nhà cung cấp?
Cả hai: **nhà cung cấp** ở đơn cà phê, **khách hàng** ở đơn phân; vai do đơn quyết định.
```

```reveal
title: 3. Hàng chưa tới, HTX gửi hoá đơn xin trả trước. Trả không?
Không: cần thêm biên bản giao nhận có chữ ký nhà rang.
```

```reveal
title: 4. Nhà rang trả ngày 40 thay vì 31. Thu thêm bao nhiêu?
Vẫn 25 triệu, phần chênh sẵn trong hoá đơn, không cộng theo ngày ([Từ khách lạ tới đơn đầu tiên](#l-credit-layers-story)).
```

## Kiểm tra

```quiz
? Ai ký hợp đồng bán với nhà rang Biên Hoà?
- HTX Cư M'gar, TechCoop bảo đảm
+ TechCoop, đứng tên bên bán
- AM, thay mặt hub Đắk Lắk
! HTX và nhà rang không ký gì với nhau.

? "Khách hàng" của một đơn là bên nào?
+ Bên mua, trả sau, đang nợ
- Bên bán, được phục vụ trước
- Mọi HTX đã ký từ trước
! Bên được trả ngay là nhà cung cấp.

? "Dư nợ" của nhà rang ở ngày 15?
- 1.000 triệu, đã trả HTX
- 25 triệu, phần chênh
+ 1.025 triệu, hoá đơn chưa trả
! 1.000 là khoản giải ngân TechCoop đã trả HTX.

? Vì sao trong nhà nói "giải ngân", "dư nợ"?
- Pháp lý là cho nhà rang vay
+ Tiền ra trước, về sau, có thể trễ
- Bên cho vay bắt dùng từ này
! Pháp lý là hai hoá đơn, nhưng dòng tiền giống khoản vay.
```

## Đọc thêm

```facts
title: Tiền của chủ và tiền đi vay là thật, đã công bố
70 tr USD :: Series A, tháng 2/2025
28 tr USD :: vốn góp
42 tr USD :: nợ
11,75 tr USD :: vay Symbiotics cho FarmNet, 2026
```

| Handbook | Có gì |
|---|---|
| `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/products-and-services.md` | Không phải công ty tài chính; mua bán back-to-back |
| như trên | Bốn dòng BL1–BL4 (có tư vấn 3S) |
| `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/company-overview.md` | Năm nút thắt, ba "đường ray" gỡ |
| `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/company-history-and-growth.md` | Khoản vay Symbiotics |

- [Lịch sử phát triển của TechCoop](https://techcoop.com/news/techcoop-series-a-announcement/): công bố Series A.
