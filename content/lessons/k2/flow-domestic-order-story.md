---
id: flow-domestic-order-story
title: "Đơn nội địa đi qua FarmNet: từ hợp đồng khung tới NetSuite"
level: theory
kind: flow
minutes: 12
roles: [all]
prereq: [read-system-scene, domestic-financing-story]
scene: domestic-order-system
summary: Đơn cà phê ở bài Business thành bản ghi trên FarmNet. Đi theo hợp đồng khung qua từng stage, xem AM duyệt từ FarmHub bằng REST, sự kiện báo FarmHub nhắn Slack, rồi đơn sang NetSuite; kèm tình huống từ chối.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Kể được vòng đời stage của hợp đồng khung theo dạng key (Nhãn) và ai đẩy từng bước
  - Giải thích vì sao lời gọi approve của FarmHub duyệt hợp đồng khung chứ không đổi trạng thái SO
  - Nói được FarmNet phát sự kiện nào trong luồng này và farmhub làm gì khi nhận
  - Đoán đúng trạng thái SO và PO sau khi hợp đồng khung bị từ chối ở từng stage
sources:
  - services/farmnet/src/agreement/models/agreement.py:37-145
  - services/farmnet/src/agreement/controllers/sale_order.py:136-241
  - services/farmnet/docs/openapi.yaml:214
---

## Làm

| Bước | Người dùng thấy | File chính |
|---|---|---|
| To Check | Lỗi nếu SO/PO chưa xác nhận | `services/farmnet/src/agreement/models/agreement.py:883-916` |
| To Review, To Approval | Việc duyệt mở đúng vòng | `services/farmnet/src/agreement/models/agreement.py:1531-1562` |
| AM duyệt từ FarmHub | Thành công, hoặc 400/403/404 | `services/farmnet/src/agreement/controllers/sale_order.py:136-241` |
| Báo Slack | Tin cho người duyệt kế | `services/farmhub/internal/api/routes.go:456-458` |
| Từ chối | Lý do trong chatter, SO/PO huỷ | `services/farmnet/src/agreement/wizard/agreement_feedback_wizard.py:41-58` |

Mở file, tự trả lời trước.

```reveal
title: 1. AM duyệt thành công, hợp đồng vẫn To Approval. Vì sao?
Vòng hiện tại còn người chưa duyệt thì chỉ mở người kế rồi dừng (`services/farmnet/src/agreement/models/agreement.py:1531-1545`).
```

```reveal
title: 2. Domain đếm hợp đồng chờ kiểm? Field nào cấm?
`[("stage", "=", "draft")]`; không dùng `stage_id`, đó là liên kết `agreement.stage` (`services/farmnet/src/agreement/models/agreement.py:525-532`).
```

```reveal
title: 3. OM từ chối ở To Review khác AM ở To Approval?
Rời `draft`/`to_review`: SO, PO sang `refused`; từ `to_approval` trở đi: huỷ hẳn (`services/farmnet/src/agreement/models/agreement.py:1084-1115`).
```

## Kiểm tra

```quiz
? POST /api/v1/sale_orders/{id}/approve thành công. Gì đổi?
- State SO sang đã duyệt
+ Lượt duyệt trên hợp đồng khung
- Cả SO và PO cùng hợp đồng
! Gọi `agreement_id.action_approve()`, SO không đổi (`services/farmnet/src/agreement/controllers/sale_order.py:136-241`).

? BO sang To Check bị chặn. Vì sao?
- CO chưa kiểm hạn mức
- AM chưa duyệt trên FarmHub
+ SO chưa sale hoặc PO chưa purchase
! `action_to_check()` kiểm SO, PO đầu tiên (`services/farmnet/src/agreement/models/agreement.py:883-907`).

? farmhub biết tới lượt AM duyệt bằng gì?
+ Nghe order.agreement.updated
- FarmNet gọi REST vào farmhub
- farmhub hỏi FarmNet mỗi phút
! Đăng ký khi bật cờ Slack (`services/farmhub/internal/api/routes.go:456-458`).

? Vòng duyệt exception xảy ra khi nào?
- Đơn trên ngưỡng giá trị cố định
- AM duyệt trễ quá một ngày
+ Màu AM không xanh hoặc OM đỏ
! Ma trận màu AM/OM đã khoá, cộng vượt thẩm quyền người ký (`services/farmnet/src/farmnet_planning/models/agreement.py:1229-1250`).
```

## Đọc thêm

- `services/farmnet/src/agreement/models/agreement.py:37-145`: sơ đồ stage, đọc trước khi sửa duyệt.
- `services/farmnet/docs/openapi.yaml:214`: API approve, refuse và mã lỗi.
- `services/farmnet/REVIEW.md:12-30`: test chứng minh sự kiện duyệt đã phát.
