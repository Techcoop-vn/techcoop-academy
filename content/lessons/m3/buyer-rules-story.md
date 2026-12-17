---
id: buyer-rules-story
title: Người mua cuối đặt luật cho cả chuỗi
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [coops-traders-story, domestic-financing-story]
scene: buyer-rules
summary: Theo hai container sầu riêng từ Krông Pắc ra cửa khẩu Hữu Nghị, để thấy bốn điều kiện để vào Trung Quốc, một điều kiện để được giá, và vì sao lỗi phải bắt ở nơi đóng gói.
owner_team: academy
verified: 2026-11-26
review_due: 2027-03-31
goals:
  - Kể được bốn điều kiện để sầu riêng tươi vào Trung Quốc và điều kiện để được giá
  - Giải thích vì sao một mã vườn sai đe doạ cả container chứ không chỉ phần trái của vườn đó
  - Tính thiệt hại của một lô khi xe chờ hoặc khi một container bị giữ
sources:
  - https://vietnamnews.vn/economy/1337081/customs-clears-first-two-containers-of-vietnamese-durians-officially-exported-to-china.html
  - https://vietnamnews.vn/economy/1784947/37-testing-facilities-approved-for-durian-jackfruit-exports-to-china.html
  - https://e.vnexpress.net/news/business/economy/use-of-fake-codes-in-durian-exports-to-china-reported-4833070.html
---

## Làm

```reveal
title: 1. Đủ giấy tờ, nhưng mẫu trái kiểm ở phòng ngoài danh sách công nhận. Vào được không?
Không: chỉ tính kết quả đạt từ phòng được phía Trung Quốc công nhận.
```

```reveal
title: 2. Thiếu giấy xuất xứ, đủ bốn điều kiện còn lại?
Vẫn thông quan, nhưng người mua mất thuế ưu đãi nên đòi giảm giá.
```

```reveal
title: 3. Xe chờ 4 ngày thay vì 6, bị ép giảm 10%. Lô còn bao nhiêu?
3,6 tỷ × 10% = **360 triệu**, lô còn **3,24 tỷ**, mỗi container 1,62 tỷ.
```

```reveal
title: 4. Nơi đóng gói nhận trái 12 vườn. Mỗi xe ghi tối thiểu gì?
Mã vườn, phiếu cân, ảnh xe, giờ nhận, để lần thùng về đúng vườn.
```

## Kiểm tra

```quiz
? Điều nào không thuộc bốn điều kiện vào Trung Quốc?
- Giấy kiểm dịch thực vật
- Mã vùng trồng từng vườn
+ Giấy chứng nhận xuất xứ
! Thiếu giấy xuất xứ lô vẫn qua, nhưng bị ép giá.

? Vườn mượn mã bị bắt ở cửa khẩu?
- Chỉ loại trái của vườn đó
+ Cả container bị giữ hoặc trả về
- Người mua trừ tiền phần vườn đó
! Kiểm dịch cấp cả lô; nơi đóng gói có thể mất mã.

? Vì sao bắt lỗi mã vườn ở nơi đóng gói?
- Cửa khẩu không ai kiểm mã
- Chỉ ở đó có giấy kiểm dịch
+ Ở đó còn tách được từng vườn
! Trước khi đóng container, loại 2 tấn vườn sai là xong.

? Hai container 3,6 tỷ, bị ép giảm 15%. Lô mất bao nhiêu?
- 1,08 tỷ
+ 540 triệu
- 270 triệu
! 3,6 tỷ × 15% = 540 triệu, lô còn 3,06 tỷ.
```

## Đọc thêm

| Từ | Nghĩa |
|---|---|
| Thông quan | Hải quan nước nhập cho hàng qua |
| **GACC** | Hải quan Trung Quốc, cấp mã vùng trồng, đóng gói |
| **C/O mẫu E** | Giấy xuất xứ ASEAN–Trung Quốc, thuế ưu đãi |
| **MRL** (maximum residue level) | Dư lượng thuốc tối đa cho phép |

| | **Chính ngạch** (lô trong bài) | **Tiểu ngạch** |
|---|---|---|
| Là gì | Hợp đồng, kiểm dịch, mã vùng | Cư dân biên giới mua bán |
| Được | Ổn định, có hợp đồng đòi tiền | Nhanh, ít giấy |
| Mất | Chậm, nhiều giấy | Dễ bị siết, không hợp đồng |

Sầu riêng tươi đi chính ngạch từ năm 2022, qua cửa khẩu Hữu Nghị.

- [Việt Nam News: hai container chính ngạch đầu tiên](https://vietnamnews.vn/economy/1337081/customs-clears-first-two-containers-of-vietnamese-durians-officially-exported-to-china.html): lô đầu ở Đắk Lắk.
- [Việt Nam News: 37 phòng kiểm nghiệm được duyệt](https://vietnamnews.vn/economy/1784947/37-testing-facilities-approved-for-durian-jackfruit-exports-to-china.html): danh sách phòng được công nhận.
- [Nghị định 14/2018/NĐ-CP về thương mại biên giới](https://thuvienphapluat.vn/van-ban/thuong-mai/decree-14-2018-nd-cp-on-border-trade-397487.aspx): định nghĩa tiểu ngạch.
