---
id: mong-practice
title: "Business practice: tự tính một thương vụ mới"
level: foundation
kind: lab
minutes: 12
roles: [all]
prereq: [numbers-story, deal-goes-wrong-story, domestic-default-story]
summary: Không khái niệm mới. Tự tính một thương vụ xuất khẩu 8 tấn điều nhân, một đơn nội địa trả chậm và PAR30 của một danh mục ba khoản, rồi mới mở lời giải.
verified: 2026-11-26
goals:
  - Tự tính lãi gộp, lãi ròng, phí tài trợ và phần chia của một thương vụ xuất khẩu, trước và sau một claim
  - Nói được ai chịu phần chênh khi thương vụ xuất khẩu giảm lãi hoặc lỗ, và ai chịu khi khách nội địa không trả
  - Tính khả dụng hạn mức của khách nội địa trước, trong và sau khi quá hạn
  - Tính tỷ lệ bất kỳ quá hạn, PAR30 và PAR90 của một danh mục, và giải thích vì sao PAR30 nhảy hoặc tăng khi có khoản trả
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md
  - dwh:docs/glossary.md
---

## Khởi động

```reveal
title: 1. Bán 1.550, mua 1.500, chi phí 12, phí 18,125. Lãi gộp, lãi ròng, phần chia?
50; 38; 19,875 ([Một thương vụ lãi bao nhiêu](#l-techcoop-earns-story)).
```

```reveal
title: 2. Hạn mức 2.000, nợ 512,5. Khả dụng? Quá hạn thì sao?
1.487,5 (dư nợ gồm phí); quá hạn thì về 0.
```

```reveal
title: 3. PAR30 lấy tử số, mẫu số từ đâu?
Tử: số dư đầy đủ khoản quá hạn trên 30 ngày; mẫu: dư nợ chuẩn (không gồm factoring).
```

## Hiểu

Không thêm khái niệm; mọi phép tính dùng lại công thức các bài trước.

```tree
title: Bộ công thức của phần Business
Một thương vụ hay một đơn | tính từ trên xuống
  Xuất khẩu có bảo lãnh | lô tiêu, lô sầu riêng
    Lãi gộp | doanh thu − giá vốn
    Lãi ròng | lãi gộp − chi phí
    Phí tài trợ | tiền ngoài × mức phí × ngày / 30, từng khoản
    Phần chia | lãi ròng − phí; âm thì bảo lãnh trả
  Nội địa | đơn cà phê, đơn sắn
    Phí | giá bán − giá mua, sẵn trong hoá đơn
    Khả dụng | hạn mức − dư nợ gồm phí; quá hạn về 0
  Danh mục | nhiều khoản
    Tỷ lệ quá hạn | bất kỳ, PAR30, PAR90 trên dư nợ chuẩn
```

## Làm

Số minh hoạ, triệu VND. Viết lời giải ra giấy trước khi mở; câu sai thì ghi lại để ôn.

### Phần A. Một thương vụ xuất khẩu mới

Bán **8 tấn điều nhân** ra nước ngoài, có bên bảo lãnh.

| Mục | Số |
|---|---|
| Giá bán | 8 tấn × 160 = 1.280 |
| Giá mua | 8 tấn × 150 = 1.200 |
| Cọc NCC | 35% giá mua, ngày 0 |
| Phần còn lại | ngày 10, khi giao |
| Chi phí | xe 10, kiểm dịch 4, ngân hàng 2 |
| Người mua trả | ngày 40 |
| Phí tài trợ | 2,5% mỗi 30 ngày |

```reveal
title: A1. Lãi gộp và lãi ròng?
1.280 − 1.200 = **80**; 80 − 16 = **64**.
```

```reveal
title: A2. Phí tài trợ TechCoop giữ?
| Khoản | Ngày | Phí |
|---|---|---|
| Cọc 420 | 0 → 40 | 420 × 2,5% × 40 / 30 = **14** |
| Còn lại 780 | 10 → 40 | 780 × 2,5% × 30 / 30 = **19,5** |
| Tổng | | **33,5** |
```

```reveal
title: A3. Phần chia cho bên bảo lãnh?
64 − 33,5 = **30,5**.
```

```reveal
title: A4. Claim 15 vì vỡ hạt, vẫn trả ngày 40. Ai chịu 15?
Lãi ròng **49**, phí vẫn **33,5**, phần chia **15,5**: bên bảo lãnh chịu đúng 15.
```

```reveal
title: A5. Claim 40: phần chia? Bảo lãnh không trả nổi thì sao?
Lãi ròng 24, phần chia **−9,5**: bảo lãnh trả TechCoop; không trả nổi thì là lỗ thật của TechCoop.
```

### Phần B. Một đơn nội địa mới

| Mục | Số |
|---|---|
| Hạn mức tổng | **1.000** |
| Đang nợ | 300, chưa đến hạn |
| Đơn mới | mua **400**, bán **418**, trả sau 30 ngày |
| Trả NCC | ngày 0, đủ hoá đơn, biên bản |

```reveal
title: B1. Phí của đơn, mấy phần trăm?
**18**, tức **4,5%** cho 30 ngày, sẵn trong hoá đơn.
```

```reveal
title: B2. Khả dụng trước đơn và sau khi trả NCC?
Trước **700**; sau 1.000 − 718 = **282** (tính trên 418, không trên 400).
```

```reveal
title: B3. Ngày 30 chưa trả, ngày 50 trả đủ. Ngày 45 và sau ngày 50?
Ngày 45: quá hạn **15 ngày**, khả dụng **0**; sau ngày 50: khả dụng **700**.
```

```reveal
title: B4. Khách trễ 20 ngày. Mỗi 30 ngày thật sự được bao nhiêu?
Phí vẫn 18 (phạt chậm trả chưa xác minh, đừng giả định): **2,7%** mỗi 30 ngày thay vì 4,5%.
```

```reveal
title: B5. Khách không bao giờ trả, ai chịu?
TechCoop: nội địa không có bảo lãnh, NCC đã nhận 400 từ ngày 0.
```

### Phần C. PAR30 của một danh mục ba khoản

Danh mục một AM ngày 50, trước khi khách phần B trả:

| Khoản | Số dư | Tình trạng |
|---|---|---|
| P | 382 | chưa đến hạn |
| Q | 418 | quá hạn 20 ngày (phần B) |
| R | 200 | quá hạn 45 ngày |

```reveal
title: C1. Tỷ lệ bất kỳ quá hạn, PAR30, PAR90.
Bất kỳ 618 / 1.000 = **61,8%**; PAR30 200 / 1.000 = **20%** (Q mới 20 ngày); PAR90 **0%**.
```

```reveal
title: C2. Khách trả đủ Q ngày 50. PAR30 tăng hay giảm?
200 / 582 ≈ **34%**, tăng vì mẫu số nhỏ lại: đọc tỷ lệ cùng số tuyệt đối.
```

```reveal
title: C3. Q không trả, thêm 11 ngày. PAR30?
Q quá hạn 31 ngày: **61,8%**, nhảy từ 20% trong một ngày.
```

### Tự kiểm trước Business check

```check
title: Trước khi qua Business check
- [ ] Tự tính đúng A1 đến A5 không mở lời giải :: Sai phí thì xem lại cộng phí từng khoản
- [ ] Nói ai chịu phần chênh ở A4, A5 :: Bảo lãnh trước, TechCoop khi bảo lãnh thiếu
- [ ] Tính đúng khả dụng B2, B3 :: Trên dư nợ gồm phí, quá hạn về 0
- [ ] Giải thích PAR30 tăng ở C2 :: Tử giữ nguyên, mẫu giảm
- [ ] Ghi các câu sai để ôn sau vài ngày
```

## Kiểm tra

```quiz
? Bán 900, mua 850, chi phí 10, phí 12. Phần chia?
- 50, bằng lãi gộp
+ 28, lãi ròng 40 trừ 12
- 38, lãi gộp 50 trừ 12
! Bỏ qua chi phí là lỗi hay gặp nhất.

? Phần chia từ 20 xuống −5. Phí TechCoop giữ sao?
+ Nguyên, bảo lãnh trả 5
- Giảm 25, chịu cùng bảo lãnh
- Bằng 0 vì thương vụ lỗ
! Phí theo tiền ngoài và số ngày, không theo lãi lỗ.

? Hạn mức 1.500, nợ 627 và 418, không quá hạn. Khả dụng?
- 1.500, chưa quá hạn
+ 455, trừ dư nợ 1.045
- 0, đang có hai khoản
! Chỉ quá hạn mới về 0.

? Danh mục 800: 160 trễ 40 ngày, 240 trễ 12 ngày. PAR30?
- 50%
- 30%
+ 20%
! 160 / 800; 50% là bất kỳ quá hạn.
```

## Đọc thêm

- [Một con số, năm nghĩa](#l-numbers-story): khi PAR30 phần C ra khác.
- [Khi thương vụ hỏng](#l-deal-goes-wrong-story): phần A khi lỗ nặng.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md`: bối cảnh phần B trước [Business check](#l-cp-mong).
