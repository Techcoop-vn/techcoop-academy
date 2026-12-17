---
id: handbook-vs-code
title: Khi handbook và code khác nhau
level: theory
kind: concept
minutes: 7
roles: [all]
prereq: [flow-export-money-story]
summary: Gom các lần S2 cho thấy chính sách viết một đằng, code làm một nẻo thành một mẫu duy nhất, rồi học ai quyết, viết vào ticket thế nào và test theo đâu trong lúc chờ.
owner_team: farmgate
verified: 2026-11-26
fact_owner: Exim
valid_from: 2026-10-01
review_due: 2027-04-01
goals:
  - Kể được ít nhất bốn chỗ handbook và code khác nhau đã gặp ở S2, mỗi chỗ với citation hai phía
  - Nói được ai quyết từng loại khác biệt (chủ sản phẩm, chủ nghiệp vụ, bản đồ kiến trúc)
  - Viết một câu hỏi vào ticket có đủ hai phía, môi trường, cờ cấu hình và câu hỏi đích
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md
  - services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py
  - arch:system-map.md
---

## Khởi động

```reveal
title: BO vừa submit phiếu chi FarmGate. Tự check được không?
Tuỳ môi trường: tách quyền chỉ chạy khi cờ `farmdigital_buy.enforce_payment_sod` bật, mặc định tắt.
```

```reveal
title: FarmNet: người Confirm giải ngân phải khác người To Check?
Code không kiểm: ghi người confirm nhưng không so với người to_check.
```

## Hiểu

**Handbook** (chính sách thành văn, nguồn của Groot) nói X, **code** làm Y. Ghi đủ hai phía, đưa đúng người quyết.

```seq
title: Thấy khác biệt thì làm gì
actors: you=Bạn | tk=Ticket | po=Chủ sản phẩm | biz=Chủ nghiệp vụ | code=Code
you -> code: đọc citation, cờ, môi trường
you -> tk: ghi cả hai phía, hỏi đích
tk -> po: code có cố ý không?
tk -> biz: chính sách hiện hành?
po --> tk: sửa code hay sửa tài liệu
note you, code: Trong lúc chờ: test theo code đang chạy, ghi câu hỏi mở
you -> code: sửa theo quyết định, kèm test
```

### Những khác biệt đã gặp ở S2

| # | Chuyện | Handbook nói | Code làm |
|---|---|---|---|
| 1 | Người duyệt xuất khẩu | Xanh AM3, Vàng AM2 / Head of Global Sales, Cam CCO, Đỏ CEO (`frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md:92`) | Xanh, Vàng `am2`; Cam thêm `am1`; Đỏ thêm `ceo`; `am3` đã nghỉ (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3226-3231`, `services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:58-59`) |
| 2 | Người kiểm | Fin Ops, Biz Ops, LRC; chỉ Cam, Đỏ; sau AM2 (`frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md:59-68`) | `biz_ops`, `fin_ops`, `credit_ops` mọi màu, song song `am2` (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3225`) |
| 3 | Phủ quyết | LRC khi cấm vận, rửa tiền, gian lận (`frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md:69-70`) | Credit Ops phủ quyết: `returned (Trả về)`, về maker (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:395-398`); luật `blocked` cũ còn, không gọi (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:761-791`) |
| 4 | AM tự duyệt | Người khởi tạo không tự kiểm (`frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/contract-and-order-controls.md:23-24`) | AM đầu đơn vị duyệt `am2` của mình (FARMGATE-163, `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3473-3479`) |
| 5 | Tách quyền phiếu chi | Như dòng 4 | Chỉ khi cờ `farmdigital_buy.enforce_payment_sod` bật; mặc định tắt (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2299-2313`) |
| 6 | Confirm giải ngân FarmNet | Như dòng 4 | Không so với người to_check (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1066`) |
| 7 | Ai chạy tiền xuất khẩu | Chỉ FarmLink (`arch:principles.md:41-44`) | FarmGate tự làm; known deviation 2 (`arch:system-map.md:170-172`) |

### Ai quyết

| Loại khác biệt | Người quyết | Vì sao |
|---|---|---|
| Hành vi sản phẩm: nút, bước, cờ | Chủ sản phẩm (CODEOWNERS, ví dụ `/services/farmgate/`) | Có thể cố ý: dòng 4 có ticket riêng |
| Chính sách: bậc, ngưỡng, phủ quyết | Chủ nghiệp vụ (`facts.owner`; bảng duyệt là LRC, `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md:24-26`) | Khác thì dừng hỏi LRC (`frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md:147-150`) |
| Ranh giới kiến trúc | Bản đồ, người review | Kéo code về phía bản đồ (`arch:system-map.md:164-165`) |

| Trong lúc chờ quyết | Làm | Không làm |
|---|---|---|
| Test, tiêu chí | Theo code đang chạy, kèm giá trị cờ | Test đỏ theo handbook |
| Khác biệt | Câu hỏi mở trong ticket | Tự sửa code |
| Đã quyết | Sửa cả phía còn lại | |

> [!trap] Hàm phủ quyết cũ vẫn còn: đọc rollup đang được gọi (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:373-398`).

### Viết vào ticket thế nào

```check
title: Trước khi gửi câu hỏi "handbook vs code"
- [ ] Trích câu handbook, ghi đường dẫn :: Không diễn đạt bằng trí nhớ
- [ ] Citation code có số dòng :: Hàm đang được gọi
- [ ] Môi trường, giá trị cờ :: Ví dụ cờ tách quyền phiếu chi
- [ ] Hệ quả cho người dùng, cho tiền :: Ai làm được việc handbook không cho
- [ ] Một câu có đích, có người nhận :: Chủ sản phẩm hoặc chủ nghiệp vụ
```

## Làm

Viết câu hỏi theo checklist, rồi so bài mẫu.

```reveal
title: 1. Handbook: Xanh do AM3 duyệt. Code: Xanh qua ba người kiểm và Head of Exim.
| Phần | Gửi LRC, đồng gửi chủ sản phẩm FarmGate |
|---|---|
| Handbook | v0.6.1, hiệu lực 01/10/2026 (`frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md:59-68`, `:92`) |
| Code | Xanh qua bốn người (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3225-3231`) |
| Hệ quả | Thương vụ Xanh chờ bốn người thay vì một |
| Câu hỏi | Luồng Xanh hiện hành theo bên nào? Ai cập nhật handbook? |
```

```reveal
title: 2. Preprod: BO submit phiếu chi rồi tự check được.
| Phần | Gửi chủ sản phẩm FarmGate |
|---|---|
| Môi trường | Preprod, BO tự chuyển sang `review` |
| Câu hỏi | Trên production cờ bật hay tắt, có định bật không? |
| Test tạm | Cờ tắt cho phép, cờ bật từ chối |

Không viết "bug: thiếu tách quyền": cờ tắt có chủ đích.
```

## Kiểm tra

```quiz
? Lúc chờ quyết, QA test theo đâu?
- Handbook, chính sách trên phần mềm
+ Code đang chạy, ghi câu hỏi
- Không test tới khi quyết
! Khác biệt là câu hỏi mở, không phải test đỏ.

? AM tự duyệt bậc am2 của mình. Ai quyết đúng sai?
- Người review PR kế tiếp
- QA, người phát hiện
+ Chủ sản phẩm cùng chủ nghiệp vụ
! Có ticket riêng cho phép (FARMGATE-163).

? Handbook thẩm quyền nói gì khi hệ thống khác trang?
- Làm theo trang, báo lỗi hệ thống
- Chọn ngưỡng chặt hơn
+ Dừng hỏi LRC, không chép từ trí nhớ
! `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md:147-150`.

? Câu nào chủ sản phẩm trả lời được ngay?
- "Tách quyền phiếu chi lỗi, xem giúp"
+ "Cờ tách quyền prod bật hay tắt?"
- "Handbook khác code, theo bên nào?"
! Có đích: cờ nào, môi trường nào.
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md`: bảng duyệt hiện hành, handbook tự đặt mình ở đâu.
- `services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:373-428`: rollup đang được gọi.
- `arch:system-map.md:162-212`: kiến trúc ghi khác biệt đã biết ra sao.
