---
id: flow-export-op-story
title: "Thương vụ xuất khẩu trên FarmGate: chấm màu, duyệt, Won"
level: theory
kind: flow
minutes: 12
roles: [all]
prereq: [export-deal-story, read-system-scene]
scene: export-op-system
summary: Đi theo cơ hội lô tiêu từ Negotiation tới Won trên FarmGate - màu lấy từ tc-services và dừng khi lỗi, hai cờ quyết cổng duyệt, ba người kiểm và chuỗi theo màu, Credit Ops trả về người lập, Won tạo gì - và ba chỗ code khác handbook.
owner_team: farmgate
verified: 2026-11-26
fact_owner: Exim
valid_from: 2026-10-01
review_due: 2027-04-01
goals:
  - Giải thích vì sao một đơn không có request duyệt trên một môi trường, bằng hai cờ cấu hình
  - Kể được ba ghế kiểm, chuỗi duyệt theo màu và kết quả khi Credit Ops bấm Return
  - Nói được Won tạo những bản ghi nào và vì sao không có PO
  - Chỉ ra ba hàng khác nhau giữa handbook duyệt đơn và code
sources:
  - services/farmgate/salefarmgate/farmdigital_crm/models/crm.py
  - services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py
  - services/farmgate/docs/farmgate-sync-events.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md
---

## Làm

`crm.py` dài hơn 9.000 dòng: tìm theo tên hàm.

| Bước | Hàm trong code |
|---|---|
| Next qua API | `advance` (`services/farmgate/salefarmgate/farmdigital_farmgate_api/features/crm/commands.py:112-145`) |
| Chấm màu, dừng khi lỗi | `_fetch_order_lane`, `action_score_order` (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2837-2948`) |
| Chấm màu cục bộ | `score_order` (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_simulation.py`) |
| Hai cờ | `_order_approval_display_only`, `_order_approval_gate_enabled` (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3245-3259`) |
| Ghế kiểm, chuỗi theo màu | `_CHECKERS`, `_LANE_CHAIN` (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3234-3240`) |
| Trạng thái request | `_sync_state_from_lines` (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:373-428`) |
| Won | `_create_sale_and_purchase_orders` (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:6494-6592`) |

```reveal
title: 1. Test: Next ở Negotiation nhảy thẳng Contract, không request. Đọc gì trước?
`farmdigital_crm.order_approval_display_only`, `farmdigital_crm.order_risk_pull_enabled` (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:82`), rồi biến môi trường tắt tc-services (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:552-561`).
```

```reveal
title: 2. Kéo màu bật, tc-services không có kết quả cho đơn?
Raise `UserError` và dừng; chỉ rơi về bản cục bộ khi đường kéo tắt (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2858-2860`).
```

```reveal
title: 3. Đơn vàng: mấy ghế, ai duyệt?
Bốn: `biz_ops`, `fin_ops`, `credit_ops` và `am2` (Head of Exim); handbook cho vàng do AM2 duyệt, không kiểm chéo (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3234-3240`).
```

```reveal
title: 4. "Credit Ops phủ quyết thì chặn vĩnh viễn ở bậc CEO." Đúng không?
Sai: veto trả request về returned ở mọi bậc, đơn về Negotiation, nộp lại được (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:373-399`).
```

## Kiểm tra

```quiz
? Kéo màu bật, tc-services quá giờ khi bấm Next?
- Chấm cục bộ, xấu nhất thắng
+ Báo lỗi, đứng ở Negotiation
- Cho đi tiếp, chấm sau
! Fail closed (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2840-2860`).

? Cờ order_approval_display_only bật, AM bấm Next?
- Request mở, không gửi Slack
- Bị chặn tới khi tắt cờ
+ Chấm màu rồi sang Contract
! Không request, không Slack, không cổng (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:6358-6361`).

? Đơn đỏ gửi duyệt có những ghế nào?
- Head of Exim, Head of Global Trade, CEO
- Ba ghế kiểm và CEO
+ Ba ghế kiểm, Head of Exim, Head of Global Trade, CEO
! `_LANE_CHAIN` đỏ là am2, am1, ceo (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3234-3240`).

? Won tạo những bản ghi nào?
- Đơn bán, đơn mua, phiếu xuất nháp
+ Đơn bán quote, phiếu xuất nháp, không PO
- Chỉ đơn bán đã xác nhận
! Việc mua làm tay (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:6569-6592`).
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md`: bảng duyệt từ 1/10/2026, đọc cạnh `_LANE_CHAIN`.
- `services/farmgate/docs/farmgate-sync-events.md`: hai topic FarmGate phát, vì sao chỉ có ID.
- [Khi handbook và code khác nhau](#l-handbook-vs-code): viết ticket khi chính sách lệch hành vi.
