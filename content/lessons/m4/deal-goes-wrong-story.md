---
id: deal-goes-wrong-story
title: "Khi thương vụ hỏng: ai chịu, chịu bao nhiêu"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [export-deal-story, buyer-rules-story]
scene: deal-goes-wrong
summary: Lô sầu riêng 36 tấn, 3,6 tỷ có một container bị kiểm dịch trả về. Lỗ đi xuống bậc thang lợi nhuận tới bên bảo lãnh, rồi tới TechCoop khi bảo lãnh không đủ; mỗi rủi ro có một công cụ chống.
owner_team: academy
verified: 2026-11-26
goals:
  - Tính lại doanh thu, lãi ròng, phí và phần chia của một thương vụ khi một phần hàng bị trả về
  - Nói được ai trả phần chia âm và TechCoop hụt bao nhiêu khi bên bảo lãnh chỉ trả được một phần
  - Giải thích vì sao NCC kiêm bên bảo lãnh làm rủi ro tăng gấp đôi
  - Ghép tám loại rủi ro với công cụ chống tương ứng
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md
  - https://e.vnexpress.net/news/business/economy/china-returns-30-durian-shipments-for-cadmium-contamination-4729505.html
---

## Khởi động

```reveal
title: 1. Sầu riêng vào Trung Quốc cần mấy điều kiện? Mã vườn sai thì sao?
Bốn (mã vùng trồng, mã đóng gói, kiểm nghiệm, kiểm dịch); mã sai thì cả container bị xử lý.
```

```reveal
title: 2. Lô tiêu: phần chia cho bảo lãnh tính sao?
Lãi ròng − phí TechCoop giữ: 38 triệu − 18,125 triệu = 19,875 triệu.
```

## Làm

Kiểm bằng thanh số liệu trên sân khấu.

```reveal
title: 1. Container 2 bán 1,08 tỷ thay vì 720 triệu. Lãi ròng và phần chia?
Lãi ròng 2,88 tỷ − 3,36 tỷ − 132 triệu = **−612 triệu**, phí vẫn 168 triệu, phần chia **−780 triệu**.
```

```reveal
title: 2. Container 2 bị trả vì kim loại nặng, huỷ mất 20 triệu. Phần chia?
Lãi ròng **−1,712 tỷ**, phần chia **−1,88 tỷ**: kiểm nghiệm phải xong trước khi xe đi.
```

```reveal
title: 3. Bảo lãnh trả 600 triệu trên 1,14 tỷ. TechCoop hụt bao nhiêu?
**540 triệu**: −972 triệu + 600 triệu = −372 triệu, cộng phí 168 triệu không thu được.
```

```reveal
title: 4. NCC kiêm bảo lãnh nhận cọc 30% rồi không giao?
Mất cọc **1,008 tỷ** và cả cam kết bù lỗ; nên cọc trên 20% là Cam, trên 30% là Đỏ.
```

```reveal
title: 5. TechCoop còn giữ 700 triệu tiền hàng của bên bảo lãnh. Xử lý 1,14 tỷ sao?
Trừ 700 triệu vào tiền còn nợ họ, họ chuyển thêm **440 triệu**.
```

## Kiểm tra

```quiz
? Lãi ròng −972 triệu, phí 168 triệu. Phần chia?
- −804 triệu, phí bù bớt lỗ
+ −1,14 tỷ, phí đứng trước
- 0, lỗ thì không chia
! −972 triệu − 168 triệu; phần âm bên bảo lãnh phải trả.

? Bảo lãnh chỉ trả 240 triệu trên 1,14 tỷ. TechCoop hụt?
- 240 triệu
- 732 triệu
+ 900 triệu
! −972 triệu + 240 triệu = −732 triệu, cộng phí 168 triệu lẽ ra được giữ.

? Vì sao cọc cao cho NCC làm màu đơn xấu đi?
- Lãi gộp thấp xuống
+ Không giao là mất cọc
- Người mua phải trả sớm
! NCC kiêm bảo lãnh thì mất cả cọc lẫn bảo lãnh.

? 40% dư nợ ở sầu riêng đi Trung Quốc. Công cụ nào đúng?
- Thêm bậc duyệt phiếu chi lớn
- Kiểm nghiệm kỹ hơn mỗi lô
+ Giới hạn dư nợ theo mặt hàng, thị trường
! Một quy định mới làm nhiều thương vụ hỏng cùng lúc.
```

## Đọc thêm

- [VnExpress: Trung Quốc trả 30 lô sầu riêng vì cadimi](https://e.vnexpress.net/news/business/economy/china-returns-30-durian-shipments-for-cadmium-contamination-4729505.html): đợt trả hàng có thật.
- Người đi trước: [SCMP về eFishery](https://www.scmp.com/news/asia/southeast-asia/article/3295771/indonesias-us14-billion-fish-start-faked-most-sales-report-claims), [GSMA về Apollo Agriculture](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/blog/ai-driven-smallholder-farmer-lending-in-africa-insights-from-apollo-agriculture/), [DealStreetAsia về TaniFund](https://dealstreetasia.com/stories/tanifund-lending-licence-revoked-395195).
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md`: bất thường thì dừng, giữ bằng chứng, báo R&C.
- [Tiền xuất khẩu trên hệ thống](#l-flow-export-money-story): thu phần chia âm.
