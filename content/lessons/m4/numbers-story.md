---
id: numbers-story
title: "Một con số, năm nghĩa: dư nợ, quá hạn, doanh thu"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [products-needs-story, export-deal-story]
scene: numbers
summary: CEO hỏi dư nợ và nhận 1.100, 700, 500; thêm 5.300 theo bên bảo lãnh. Ba tỷ lệ quá hạn, bốn bộ bucket, ba cơ sở doanh thu, và năm câu hỏi trước khi dùng một con số.
verified: 2026-11-26
goals:
  - Từ một danh mục khoản giải ngân, tính được dư nợ sổ cho vay, dư nợ chuẩn, phần quá hạn, tỷ lệ bất kỳ quá hạn, PAR30 và PAR90
  - Đặt một khoản quá hạn vào đúng nhóm của bộ bucket nội bộ và nói vì sao nhóm 0–10 của phải thu xuất khẩu không phải nhóm quá hạn
  - Phân biệt lệch số do độ trễ cập nhật với lệch số do định nghĩa khác, và nói cái nào là lỗi
  - Hỏi lại đủ năm câu trước khi so hai con số
sources:
  - dwh:docs/metrics.md
  - dwh:docs/glossary.md
---

## Làm

### Một danh mục mới

Ngày 31/07, một khách khác có năm khoản (minh hoạ, triệu VND).

| Khoản | Số dư | Tình trạng |
|---|---|---|
| K1 | 250 | chưa đến hạn |
| K2 | 150 | quá hạn 5 ngày |
| K3 | 80 | quá hạn 35 ngày |
| K4 | 20 | quá hạn 95 ngày |
| K5 | 300 | loại factoring |

```reveal
title: 1. Dư nợ sổ cho vay, dư nợ chuẩn, phần quá hạn?
Sổ cho vay **800**; chuẩn (bỏ factoring) **500**; quá hạn K2 + K3 + K4 = **250**.
```

```reveal
title: 2. Bất kỳ quá hạn, PAR30, PAR90?
Trên 500: bất kỳ **50%**; PAR30 (K3 + K4) **20%**; PAR90 (K4) **4%**.
```

```reveal
title: 3. Bucket nội bộ (1–10, 11–30, 31–60, 61–90, >90): khoản nào ở đâu?
K2 **1–10**, K3 **31–60**, K4 **>90**; K1 chưa đến hạn, K5 ngoài theo dõi quá hạn chuẩn.
```

```reveal
title: 4. Không trả gì thêm, 26 ngày sau PAR30? Vì sao nhảy?
**50%**: K2 qua mốc 30 ngày, cả số dư của nó vào tử số.
```

```reveal
title: 5. Một bảng tính ra PAR30 = 12,5%. Lệch do trễ hay định nghĩa?
100 / 800, lấy cả factoring làm mẫu: **lệch do định nghĩa**, không bao giờ tự hết.
```

```reveal
title: 6. Cộng 1.550 triệu VND với 60.000 USD thành "61.550"?
Chưa quy đổi: quy về một đồng theo tỷ giá ghi rõ rồi mới cộng.
```

## Kiểm tra

```quiz
? Danh mục 700: C 150 trễ 51 ngày, D 50 trễ 121 ngày. PAR30?
- 50 / 700 ≈ 7%
- 500 / 700 ≈ 71%
+ 200 / 700 ≈ 29%
! 7% là PAR90, 71% là bất kỳ quá hạn.

? Phải thu xuất khẩu có nhóm 0–10 rất lớn. Đọc sao?
- Phần lớn quá hạn dưới 10 ngày
+ Gồm cả chưa đến hạn, thiếu ngày hạn
- Bằng nhóm 1–10 nội bộ
! Không phải nhóm quá hạn, không ánh xạ sang bộ nội bộ.

? Dashboard 71%, FarmHub 67% lúc 9:15, khách trả 9:10?
- Lỗi định nghĩa, sửa ngay
- Cả hai đúng, chọn số nào cũng được
+ Lệch do trễ, sẽ tự khớp
! Kho dữ liệu cập nhật khoảng 30 phút một lần.

? Dư nợ theo bảo lãnh 5.300 cộng 1.100 của khách nội địa?
- Được, đều là tiền chờ thu
+ Không, khác "của ai"
- Được, nếu cùng triệu VND
! Cùng đơn vị chưa đủ, phải cùng định nghĩa.
```

## Đọc thêm

- `dwh:docs/metrics.md`: mục 1 (nhiều số "dư nợ"), mục 4.2 (bucket phải thu xuất khẩu); số từ dữ liệu thử, chỉ để thấy hình dạng.
- `dwh:docs/glossary.md`: mục "outstanding / os", "Three DPD bucket schemes".
- [Từ điển Business](#l-glossary-mong), [Từ điển chỉ số](#l-ref-metrics-dictionary): ba bộ nhóm, PAR30, PAR90.
