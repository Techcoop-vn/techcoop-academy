---
id: export-deal-story
title: "Một lô tiêu đi Trung Quốc: từ cơ hội tới quyết toán"
level: foundation
kind: story
minutes: 10
roles: [all]
prereq: [export-basics-story, credit-layers-story, money-controls-story]
scene: export-deal
summary: Lô tiêu 1,55 tỷ ở bài lãi lỗ đi thật từ lúc mở cơ hội, chấm màu, duyệt, chi cọc, vượt hạn mức bên bảo lãnh, chứng từ, tiền về tới quyết toán và chia lợi nhuận.
owner_team: academy
verified: 2026-11-26
fact_owner: Exim
valid_from: 2026-10-01
review_due: 2027-04-01
goals:
  - Chấm màu một đơn xuất khẩu theo bốn tiêu chí và nói ai phải kiểm, ai duyệt cuối
  - Theo dõi dư nợ và hạn mức còn lại của bên bảo lãnh qua từng lần chi và thu
  - Giải thích vì sao vượt hạn mức bên bảo lãnh không chặn khoản chi mà đưa nó lên BOD
  - Xếp một khoản tiền người mua trả vào đúng một trong bốn làn theo chính sách thanh toán
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-export-transaction-lifecycle.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-payment-policy.md
---

## Khởi động

```reveal
title: 1. Ba tiêu chí Xanh, Cam, Xanh. Đơn màu gì?
**Cam**: màu xấu nhất thắng.
```

```reveal
title: 2. Treasury đã bấm chuyển 450 triệu. "Đã trả" chưa?
Chưa: chỉ khi dòng trừ tiền trên sao kê khớp phiếu chi.
```

## Hiểu

### Bảy chặng của một thương vụ xuất khẩu

```tree
title: Bảy chặng, ai chịu, thời hạn
Thương vụ xuất khẩu | tin muộn không cho bỏ bước kiểm
  1. Gặp NCC | AM, 1 ngày làm việc
  2. Thu hồ sơ | Kinh doanh, 3 ngày (đơn lặp 1)
  3. Thẩm định, xác nhận hạn mức | Credit Ops, R&C, 5 ngày
  4. Hợp đồng | Vận hành, 3 ngày
  5. QC và giao hàng | Vận hành, QC, theo lịch
  6. Thu tiền | Tài chính, theo hợp đồng
  7. Quyết toán | Tài chính, 8 giờ khi đủ số
```

> [!note] Người mua, NCC, hàng, giá, hạn trả hay kế hoạch giao đổi đáng kể thì quay lại chặng duyệt.

### Ai trả tiền: bốn làn

Làn chấm khi tiền về, khác màu đơn chấm trước khi ký.

| Làn | Ai trả | Điều kiện |
|---|---|---|
| Xanh | Chính người mua | Tên tài khoản trùng |
| Vàng | Công ty cùng nhóm | Ghi trước, có giấy quan hệ |
| Cam | Bên ngoài, đã báo | Có tên trong hợp đồng, phụ lục |
| Đỏ | Bên ngoài, không báo | Bổ sung giấy trong 5 ngày làm việc |

| Luật | |
|---|---|
| Trần | Cam + Đỏ ≤ **10%** tiền nhận 12 tháng, theo nhóm hàng |
| Không bao giờ nhận | Tài khoản cá nhân trả cho tổ chức; tiền mặt; đổi tiền không phép; bị cấm vận |
| Hoàn tiền | Chỉ về đúng tài khoản đã gửi |
| Biên giới xin "người nhà" trả | Dừng lại, hỏi R&C |

### Giá lên xuống khi đang giữ hàng

```facts
25 ngày :: từ trả cọc tới người mua trả
! một nửa :: giá sầu riêng có lúc rớt
! 20 triệu :: claim đủ làm phần chia âm
```

| Mặt hàng | Giá chạy theo |
|---|---|
| Robusta trong nước | Sàn London ([Vietnam+](https://en.vietnamplus.vn/coffee-prices-hit-record-highs-heightening-speculation-risks-post309812.vnp)) |
| Tiêu, sầu riêng | Cung cầu, người mua lớn ([VnExpress](https://vnexpress.net/sau-rieng-rot-gia-mot-nua-4732979.html)) |

Giá rớt thì người mua tìm lỗi để đòi giảm (**claim**) hoặc hoãn nhận, thường sau thông quan, khi TechCoop không còn gì trong tay.

> [!note] Bảo hiểm đường bộ và điểm chuyển rủi ro (ví dụ DAP tại cửa khẩu) chưa có tài liệu xác nhận; hỏi Exim.

## Làm

Kiểm bằng thanh số liệu trên sân khấu.

```reveal
title: 1. NCC chỉ đòi cọc 20%. Đơn còn Đỏ không?
Còn: cọc xuống Vàng, nhưng lãi gộp 3,2% dưới 5% vẫn **Đỏ**.
```

```reveal
title: 2. Dư nợ bảo lãnh giảm 500 triệu trước ngày 15. Phiếu 1,05 tỷ có lên BOD?
Không: 5 tỷ − 3,75 tỷ = **1,25 tỷ** > 1,05 tỷ, đi chuỗi duyệt thường.
```

```reveal
title: 3. Người mua trả ngày 35 thay vì 25. Phần chia còn?
Hạn mức âm **20 ngày**; phí 13,125 triệu + 17,5 triệu = **30,625 triệu**, phần chia **7,375 triệu**.
```

```reveal
title: 4. 1,55 tỷ về từ công ty nước thứ ba, hợp đồng không nhắc. Làn nào?
**Làn Đỏ**: phụ lục và giấy trong 5 ngày làm việc, R&C sàng lọc; tính vào trần 10% của tiêu.
```

```reveal
title: 5. Người mua "chờ kiểm lại hàng"; TechCoop giữ chứng từ đường bộ. Lấy lại hàng được?
Không: chứng từ đường bộ không phải giấy sở hữu, hàng đã thông quan; còn lại cam kết bảo lãnh.
```

## Kiểm tra

```quiz
? Giá trị Xanh, cọc Cam, lãi gộp Đỏ, quá hạn Xanh. Ai duyệt cuối?
- Trưởng cấp trên của AM
+ CEO, một tiêu chí Đỏ là đủ
- FinOps, BO, R&C bỏ phiếu
! FinOps, BO, R&C kiểm chéo, không thay người duyệt.

? Phiếu 1,05 tỷ lớn hơn hạn mức còn 750 triệu. Chuyện gì?
- Bị chặn tới khi thương vụ cũ trả
- Chi 750 triệu trước, 300 triệu chờ sau
+ Gắn cờ vượt, thêm BOD duyệt
! Vượt hạn mức không chặn chi; sau khi chi còn −300 triệu.

? Người mua trả 1,55 tỷ ngày 25. Hạn mức bảo lãnh đổi sao?
+ Từ −300 triệu về 1,2 tỷ
- Từ −300 triệu lên 1,25 tỷ
- Không đổi tới khi chia xong
! Dư nợ giảm đúng 1,5 tỷ đã chi: 5,3 tỷ − 1,5 tỷ = 3,8 tỷ.

? Tiền về từ tài khoản cá nhân giám đốc bên mua?
- Làn Vàng, cùng nhóm
- Làn Đỏ, chờ phụ lục
+ Không nhận, kể cả có phụ lục
! Làn Vàng chỉ cho công ty cùng nhóm.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md` | Bảng duyệt từ 1/10/2026, phủ quyết R&C |
| `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-payment-policy.md` | Bốn làn, trần 10% |
| `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-export-transaction-lifecycle.md` | Bảy chặng, chuyển giao |
| [Thương vụ xuất khẩu trên hệ thống](#l-flow-export-op-story) | Các chặng thành trạng thái nào |
