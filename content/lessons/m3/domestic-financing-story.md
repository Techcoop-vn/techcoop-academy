---
id: domestic-financing-story
title: "Một đơn cà phê nội địa: hạn mức, giải ngân, thu nợ"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [cast-story]
scene: domestic-financing
summary: Đi theo một đơn 5 tấn cà phê từ lúc khách thiếu tiền tới lúc trả xong, để thấy hạn mức tổng và khả dụng, phí nằm trong giá bán, và vì sao quá hạn khoá hạn mức.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Tính được hạn mức khả dụng của một khách từ trần tổng và số khách đang nợ, gồm cả phí
  - Giải thích vì sao phí của đơn nội địa nằm sẵn trong giá bán và không cộng dồn theo ngày
  - Tính số ngày quá hạn và nói được quá hạn làm gì với hạn mức
sources:
  - https://www.adb.org/node/906596
  - https://english.luatvietnam.vn/tai-chinh/circular-31-2024-tt-nhnn-classification-of-assets-in-the-operation-of-commercial-banks-359315-d1.html
---

## Làm

```reveal
title: 1. Khách nợ 512,5 triệu, hạn mức 2 tỷ. Đơn hai bán 1,025 tỷ. Khả dụng còn?
2 tỷ − 512,5 triệu − 1,025 tỷ = **462,5 triệu**; nếu đơn hai bán 1,6 tỷ thì vượt trần, phải chờ khách trả bớt.
```

```reveal
title: 2. Khách trả 512,5 triệu sớm 10 ngày, 750 đồng/triệu/ngày. Phí còn?
512,5 triệu × 750 × 10 ≈ **3,84 triệu**; phí còn 12,5 triệu − 3,84 triệu ≈ **8,66 triệu**.

| Luật chiết khấu | |
|---|---|
| Sớm tối đa (đơn 30 ngày) | 20 ngày |
| Điều kiện | Không khoản nào quá hạn |
| Mức không / có GTGT | 750 / 720 đồng |
```

```reveal
title: 3. "Khách trả chậm càng tốt, phí cứ tăng." Sai ở đâu?
Phí 12,5 triệu cố định từ ngày 0; trả chậm chỉ làm khả dụng về 0, có khi mất cả 500 triệu ([Khi đơn nội địa hỏng](#l-domestic-default-story)).
```

```reveal
title: 4. Đáo hạn ngày 30, hôm nay ngày 41. DPD và khả dụng?
DPD **11 ngày** (tính từ ngày đáo hạn); khả dụng **0** vì đang quá hạn, dù trần vẫn 2 tỷ.
```

## Kiểm tra

```quiz
? Vừa trả HTX 500 triệu ở ngày 0, khách nợ bao nhiêu?
- 500 triệu, phí cộng khi trả
+ 512,5 triệu, phí trong hoá đơn
- 500 triệu + khoảng 0,42 triệu/ngày
! Phí không cộng dồn theo ngày.

? Hạn mức 2 tỷ, khách nợ 512,5 triệu, chưa tới hạn. Khả dụng?
- 1 tỷ 500 triệu
- 2 tỷ, vì chưa tới hạn
+ 1 tỷ 487,5 triệu
! Trừ cả phí: 2 tỷ − 512,5 triệu.

? Đáo hạn ngày 30, hôm nay ngày 45, chưa trả. DPD?
- 45 ngày, từ ngày giải ngân
- 30 ngày, bằng kỳ hạn
+ 15 ngày, từ ngày đáo hạn
! DPD (days past due) = hôm nay trừ ngày đáo hạn.

? Rủi ro lớn nhất của TechCoop trong đơn này?
- Phí 12,5 triệu sai vài trăm nghìn
- HTX giao thiếu vài bao
+ Khách không trả, mất cả 500 triệu
! Nên kiểm khách và theo dõi quá hạn là trung tâm.
```

## Đọc thêm

- [Asian Development Bank, 2023 Trade Finance Gaps Survey](https://www.adb.org/node/906596): ngân hàng từ chối doanh nghiệp nhỏ.
- [Thông tư 31/2024/TT-NHNN, Điều 10](https://english.luatvietnam.vn/tai-chinh/circular-31-2024-tt-nhnn-classification-of-assets-in-the-operation-of-commercial-banks-359315-d1.html): xếp nhóm nợ theo DPD.
- [Từ khách lạ tới đơn đầu tiên](#l-credit-layers-story): kiểm khách và đặt hạn mức.
