---
id: techcoop-earns-story
title: Một thương vụ lãi bao nhiêu, và ai được chia
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [export-basics-story]
scene: techcoop-earns
summary: Đi theo một lô tiêu xuất khẩu qua bậc thang lợi nhuận, để tách margin, phí tài trợ TechCoop giữ và phần chia của bên bảo lãnh, rồi xem điều gì xảy ra khi người mua trả chậm và đòi bồi thường.
owner_team: academy
verified: 2026-11-26
goals:
  - Đi hết bậc thang doanh thu → lãi gộp → lãi ròng → lợi nhuận để chia trên một thương vụ có số
  - Tính phí tài trợ theo từng khoản tiền nằm ngoài và số ngày của khoản đó
  - Nói được bên bảo lãnh là ai, cam kết gì, vì sao có hạn mức và được gì
  - Chỉ ra ai chịu khi phần chia âm, và vì sao TechCoop vẫn giữ phí
sources:
  - https://www.trade.gov/methods-payment
---

## Làm

Phí 2,5% mỗi 30 ngày.

```reveal
title: 1. Cọc 50% thay vì 30%, người mua vẫn trả ngày 25. Phí và phần chia?
750 triệu × 2,5% × 25/30 + 750 triệu × 2,5% × 10/30 = **21,875 triệu**, phần chia **16,125 triệu**: cọc càng cao, phần chia càng mỏng.
```

```reveal
title: 2. Người mua trả ngày 45, không claim. Phần chia?
Phí 16,875 triệu + 26,25 triệu = **43,125 triệu**, phần chia **−5,125 triệu**: bên bảo lãnh bù TechCoop 5,125 triệu.
```

```reveal
title: 3. "Lô này TechCoop lãi 38 triệu." Sai ở đâu?
38 triệu là lãi ròng chưa chia: TechCoop giữ phí 18,125 triệu, bên bảo lãnh 19,875 triệu.
```

```reveal
title: 4. Bảo lãnh hạn mức 5 tỷ, đã dùng 4,8 tỷ; lô cần 1,5 tỷ?
Còn 200 triệu không đủ: thương vụ phải chờ hoặc xin cấp duyệt cao hơn.
```

## Kiểm tra

```quiz
? Doanh thu 1,55 tỷ, giá vốn 1,5 tỷ, chi phí 12 triệu. Lãi ròng?
- 50 triệu
+ 38 triệu
- 19,875 triệu
! Lãi gộp 50 triệu − chi phí 12 triệu; trừ tiếp phí mới ra phần chia.

? Vì sao phí tính riêng cho cọc 450 triệu và khoản 1,05 tỷ?
+ Mỗi khoản nằm ngoài số ngày khác
- Cọc chịu phí cao hơn
- NCC xuất hai hoá đơn
! Cọc ra ngày 0, phần còn ra ngày 15, cùng về ngày 25.

? Bên bảo lãnh cam kết gì với TechCoop?
- Đứng tên thay người mua
+ Bù lỗ, trong hạn mức
- Cho mượn uy tín, không trả tiền
! Đổi lại họ hưởng phần lãi sau phí.

? Sau claim 20 triệu, lãi ròng 18 triệu, phí 30,625 triệu. Ai trả 12,625 triệu?
- TechCoop tự chịu
- Người mua trả thêm
+ Bên bảo lãnh, theo cam kết
! Bảo lãnh không trả nổi thì mới thành lỗ của TechCoop.
```

## Đọc thêm

- [trade.gov: Methods of Payment](https://www.trade.gov/methods-payment): khoảng trống tạo ra phí tài trợ.
- [Một đơn hàng nội địa](#l-domestic-financing-story): phí nội địa sẵn trong giá bán.
