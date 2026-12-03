---
id: deal-goes-wrong-story
title: "Khi thương vụ hỏng: ai chịu, chịu bao nhiêu"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [export-deal-story, buyer-rules-story]
scene: deal-goes-wrong
summary: Lô sầu riêng 36 tấn, 3.600 triệu có một container bị kiểm dịch trả về. Lỗ đi xuống bậc thang lợi nhuận tới bên bảo lãnh, rồi tới TechCoop khi bảo lãnh không đủ; mỗi rủi ro có một công cụ chống.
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
Lãi ròng − phí TechCoop giữ: 38 − 18,125 = 19,875.
```

## Làm

Mọi số là triệu VND; kiểm bằng thanh số liệu trên sân khấu.

```reveal
title: 1. Container 2 bán 1.080 thay vì 720. Lãi ròng và phần chia?
Lãi ròng 2.880 − 3.360 − 132 = **−612**, phí vẫn 168, phần chia **−780**.
```

```reveal
title: 2. Container 2 bị trả vì kim loại nặng, huỷ mất 20. Phần chia?
Lãi ròng **−1.712**, phần chia **−1.880**: kiểm nghiệm phải xong trước khi xe đi.
```

```reveal
title: 3. Bảo lãnh trả 600 trên 1.140. TechCoop hụt bao nhiêu?
**540**: −972 + 600 = −372, cộng phí 168 không thu được.
```

```reveal
title: 4. NCC kiêm bảo lãnh nhận cọc 30% rồi không giao?
Mất cọc **1.008** và cả cam kết bù lỗ; nên cọc trên 20% là Cam, trên 30% là Đỏ.
```

```reveal
title: 5. TechCoop còn giữ 700 tiền hàng của bên bảo lãnh. Xử lý 1.140 sao?
Trừ 700 vào tiền còn nợ họ, họ chuyển thêm **440**.
```

## Kiểm tra

```quiz
? Lãi ròng −972, phí 168. Phần chia?
- −804, phí bù bớt lỗ
+ −1.140, phí đứng trước
- 0, lỗ thì không chia
! −972 − 168; phần âm bên bảo lãnh phải trả.

? Bảo lãnh chỉ trả 240 trên 1.140. TechCoop hụt?
- 240
- 732
+ 900
! −972 + 240 = −732, cộng phí 168 lẽ ra được giữ.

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
