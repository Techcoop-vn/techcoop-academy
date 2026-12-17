---
id: cast-story
title: Ai là ai quanh một đơn
level: foundation
kind: story
minutes: 7
roles: [all]
prereq: [techcoop-middle-story]
scene: cast
summary: Đi lại đơn 10 tấn cà phê 1 tỷ để gặp bảy vai chạm vào nó trước khi tiền đi, và xem chuyện gì xảy ra khi một người vừa lập vừa duyệt.
owner_team: people-platform
verified: 2026-11-26
goals:
  - Viết đầy đủ tên của AM, BO, CO, OM, QC, FinOps, Treasury và nói mỗi vai làm gì cho một đơn
  - Chọn đúng vai để hỏi khi cần một thông tin về đơn
  - Giải thích vì sao người lập đề nghị chi không được tự duyệt nó
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md
---

## Khởi động

```reveal
title: 1. Đơn 10 tấn cà phê: ai là khách, ai là nhà cung cấp?
Nhà rang Biên Hoà là **khách hàng** (nợ 1,025 tỷ); HTX Cư M'gar là **nhà cung cấp** (nhận 1 tỷ khi đã giao).
```

```reveal
title: 2. Hai giấy gì trước khi trả HTX?
Hoá đơn HTX xuất cho TechCoop, và biên bản giao nhận có chữ ký nhà rang.
```

## Làm

```reveal
title: 1. BO là "back office"?
Không: **Biz Ops**, người lên đơn và lập đề nghị chi.
```

```reveal
title: 2. Xếp theo thứ tự chạm đơn: Treasury, CO, AM, FinOps, BO, OM.
AM → BO → CO → OM → FinOps → Treasury; QC chen giữa duyệt đơn và FinOps.
```

```reveal
title: 3. "Hai mũ": bước nào lẽ ra chặn 1 tỷ đi sai?
FinOps: kiểm tài khoản đúng tên HTX, khớp chứng từ.
```

```reveal
title: 4. Một người được kiêm cặp nào? (a) lập + duyệt chi; (b) duyệt chi + chuyển tiền; (c) mang đơn + đòi nợ.
Chỉ (c); (a), (b) phải hai người theo chính sách công ty.
```

## Kiểm tra

```quiz
? Nhà rang còn được nợ bao nhiêu, có trễ hạn không. Hỏi ai?
- AM, gặp khách mỗi ngày
+ CO, kiểm hạn mức và quá hạn
- Treasury, nắm tiền vào
! CO là Credit Ops.

? HTX hỏi tiền đã chuyển chưa. Ai chắc nhất?
- FinOps, đã duyệt chứng từ
- BO, người lập đề nghị chi
+ Treasury, bấm lệnh và khớp sao kê
! Duyệt chi chưa phải tiền đã đi.

? Cà phê ẩm hơn hợp đồng. Ai bắt, lúc nào?
- FinOps, khi kiểm hoá đơn
+ QC, tại kho HTX trước khi xe chạy
- Nhà rang, khi ký biên bản giao
! Lúc đó chưa hàng, chưa tiền nào đi.

? Vì sao BO không tự duyệt đề nghị chi của mình?
- Không đủ cấp duyệt trên 1 tỷ
- Hệ thống chặn bấm liền hai nút
+ Không còn ai kiểm độc lập
! Chính sách tách người đề nghị và người duyệt; hệ thống ép tới đâu thì đọc code.
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/domestic-trade-operations.md`: chuyển giao giữa các vai.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md`: tên đầy đủ các vai.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md`: luật tách vai.
- Tiếp: [Ổ khoá tiền](#l-money-controls-story), [Một đơn hàng chuyền qua bao nhiêu bàn tay](#l-people-roles-story).
