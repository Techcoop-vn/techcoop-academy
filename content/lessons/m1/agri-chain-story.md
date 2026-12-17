---
id: agri-chain-story
title: Một hạt cà phê đi từ Đắk Lắk ra thế giới
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [welcome]
scene: agri-chain
summary: Đi theo 3 tấn cà phê nhân của anh Ba qua thương lái, đại lý, nhà xuất khẩu, cảng, tới nhà rang ở Ý, để thấy hàng, tiền và giấy chạy lệch nhau và ai phải ôm khoảng chờ 65 ngày.
owner_team: academy
verified: 2026-11-26
goals:
  - Kể tên các trung gian giữa nông hộ và người mua cuối, và việc mỗi người làm
  - Vẽ ba dòng hàng, tiền, giấy cho một lô hàng và chỉ ra chỗ chúng lệch nhau
  - Tính được ai ôm bao nhiêu tiền, trong bao nhiêu ngày, khi biết ngày trả và ngày được trả
sources:
  - https://vnexpress.net/thay-doi-cai-nhin-ve-thuong-lai-2676070.html
  - https://www.trade.gov/methods-payment
---

## Làm

### Vẽ ba dòng cho một lô sầu riêng

```seq
title: Lô sầu riêng Krông Pắc
actors: v=Nhà vườn | tl=Thương lái | dg=Cơ sở đóng gói | xk=Công ty xuất khẩu | mua=Người mua Trung Quốc
tl -> v: Một tháng trước mùa: **đặt cọc** giữ 10 tấn
tl -> dg: Tới mùa: cắt trái, chở về
dg -> xk: Phân loại, đóng thùng
xk -> mua: Xe lạnh ra cửa khẩu
mua --> xk: Trả tiền sau khi nhận hàng
```

Vẽ ba hàng: hàng, tiền, giấy; rồi mở đáp án.

```reveal
title: 1. Đơn vị hàng đổi thế nào?
Trái → kg → thùng → xe lạnh; không bán kịp thì cấp đông thành mặt hàng khác.
```

```reveal
title: 2. Dòng tiền khác lô cà phê anh Ba chỗ nào?
Đầu chuỗi tiền đi **trước** hàng (đặt cọc), cuối chuỗi đi **sau**; người ôm lâu nhất vẫn là thương lái và công ty xuất khẩu.
```

```reveal
title: 3. Dòng giấy dày lên ở đâu?
Từ cơ sở đóng gói: phân loại, hợp đồng, tờ khai, kiểm dịch; đầu chuỗi gần như không giấy.
```

```reveal
title: 4. Nhà rang ở Ý trả ngày 85 thay vì 65. Nhà xuất khẩu ôm 13,8 tỷ bao lâu?
Từ ngày 27 tới 85: **58 ngày** thay vì 38, thêm 20 ngày lãi trên biên chưa tới 2%.
```

## Kiểm tra

```quiz
? Mua 112.000 đ/kg, nhà rang trả ≈119.600. Chênh ở đâu?
- Phần lớn ở thương lái
+ Ba trung gian, mỗi người khoảng 1–2%
- Phần lớn ở nhà xuất khẩu
! 112.000 → 113.500 → 115.000 → ≈119.600, còn trừ tiền sàng, phân loại.

? Vì sao nhà xuất khẩu ôm tiền lâu nhất?
+ Trả ngày 27, ngày 65 mới được trả
- Giữ hàng trong kho lâu nhất
- Trả thuê tàu trước khi rời Cát Lái
! 38 ngày với 13,8 tỷ; thương lái 2 ngày, đại lý 24.

? Kho "đã nhận 120", bán hàng "đã giao 6". Hỏi gì trước?
- Ai nhập sai số
+ Hai số tính theo đơn vị nào
- 114 đơn vị mất trên đường?
! 120 tấn ở kho, 6 container ở cảng: có thể cùng đúng.
```

## Đọc thêm

- [Bộ Thương mại Mỹ, Methods of Payment](https://www.trade.gov/methods-payment): ai chịu rủi ro.
- [Vietnam+, giá cà phê](https://en.vietnamplus.vn/coffee-prices-hit-record-highs-heightening-speculation-risks-post309812.vnp): giá theo robusta London.
