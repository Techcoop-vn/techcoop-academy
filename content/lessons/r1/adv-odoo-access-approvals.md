---
id: adv-odoo-access-approvals
title: Quyền và chuỗi duyệt trong hai ERP
level: advanced
kind: concept
minutes: 15
roles: [odoo, qa]
prereq: [money-controls-story, odoo-framework-primer, svc-farmgate]
summary: FarmNet phân quyền bằng chuỗi group và record rule đánh số; FarmGate phân quyền bằng permission (rbac.capability) và một guard chạy trên server cho mỗi chuyển trạng thái phiếu chi. Bài đặt hai mô hình cạnh nhau, chỉ ra các lối đi tắt có thật (group_system, sudo, cờ tách quyền tắt mặc định, nút Revise Admin, DR FarmNet không kiểm người confirm) và cho bạn dựng ma trận vai trò × hành động làm đầu vào cho capstone QA.
owner_team: farmnet-farmlink
verified: 2026-12-02
goals:
  - Với một nút trên phiếu chi FarmGate, nói được permission nào cho phép, từ trạng thái nào, và ba điều kiện guard kiểm
  - Nói được ở đâu FarmNet chỉ ẩn nút mà server không kiểm, và hệ quả cho người bấm qua RPC
  - Viết một test quyền đúng bằng with_user và giải thích vì sao sudo trên hành động đang test không chứng minh gì
  - Điền ma trận vai trò × hành động cho phiếu chi FarmGate và DR FarmNet, mỗi ô có kỳ vọng, cờ, trạng thái nguồn và một dòng test
sources:
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - services/farmgate/salefarmgate/farmdigital_buy/data/rbac_payment_capabilities.xml
  - services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml
  - services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py
  - services/farmnet/docs/conventions.md
  - services/farmnet/src/farmnet_sale_order/models/disbursement.py
---

## Khởi động

```reveal
title: Phiếu chi 800 triệu: bốn khâu nào phải bốn người?
Đề nghị (BO), kiểm (FinOps, Kế toán), duyệt, chuyển tiền (Treasury) ([Ổ khoá tiền](#l-money-controls-story)).
```

```reveal
title: groups= trên nút XML có chặn gọi method không?
Không: chỉ ẩn nút, RPC vẫn gọi được (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:19-23`).
```

```reveal
title: TransactionCase không đổi user chạy dưới quyền ai?
Superuser, bỏ qua ACL và record rule; test quyền dùng `with_user(...)` (`services/farmnet/REVIEW.md:17-23`).
```

## Hiểu

FarmGate kiểm trên server ở mỗi chuyển trạng thái:

```seq
title: Người duyệt bấm Approve trên một phiếu chi FarmGate
actors: ui=Form phiếu chi | m=action_confirm | g=_guard_transition | w=_write_status
ui -> m: nút Approve, ẩn nếu thiếu group @ services/farmgate/salefarmgate/farmdigital_buy/views/payment.xml:135-149
m -> g: kiểm trước khi làm gì @ services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3589-3590
note g: 1. Có permission cho (chuyển, trạng thái) không
g --> m: AccessError nếu thiếu permission @ services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2327-2361
note g: 2. Tách quyền, chỉ khi cờ bật
g --> m: AccessError nếu đã làm khâu trước @ services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2394 :: Cờ farmdigital_buy.enforce_payment_sod mặc định tắt.
note g: 3. Trạng thái nguồn còn đúng không
g --> m: UserError nếu phiếu đã đi tiếp @ services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2396-2424
note g: sudo và group_system bỏ qua cả ba
m -> w: done, hoặc bod_approve nếu vượt hạn mức @ services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3640-3643
w --> ui: tracking ghi đúng người bấm @ services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2431-2438
```

### 1. Hai mô hình quyền

| | FarmNet | FarmGate |
|---|---|---|
| Đơn vị quyền | Chuỗi group `<module>.read` → `<module>.write` → `<module>.restrict_for_bo` (`services/farmnet/docs/conventions.md:215-222`) | Permission `rbac.capability` (`services/farmgate/salefarmgate/farmdigital_buy/data/rbac_payment_capabilities.xml:4-11`) |
| Ai có gì | Gán group cho user | Vai trò `rbac.role` + permission riêng (`services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml:3-7`) |
| Phạm vi dữ liệu | `ir.rule` đánh số (`services/farmnet/docs/conventions.md:224`) | ACL theo model |
| Kiểm khi bấm | Tuỳ method, nhiều chỗ chỉ view | `_guard_transition` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2426-2429`) |

### 2. Bảng quyền phiếu chi FarmGate

| Chuyển | Từ | Permission | Nguồn |
|---|---|---|---|
| `action_to_check` | draft, reject | payment.submit | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:24-25` |
| `action_to_review` | tocheck | payment.check | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:26` |
| `action_to_confirm` | review | payment.send_approval | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:27` |
| `action_confirm` | toconfirm | approve hoặc approve_bod | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:28` |
| `action_confirm` | bod_approve | chỉ approve_bod | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:42` |
| `action_reject` | tocheck, review | payment.reject | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:29` |
| `action_cancel` | draft, reject / toconfirm / bod_approve | submit / approve, approve_bod / approve_bod | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:43-46` |
| `action_paid` | | Chỉ ngân hàng, dưới sudo | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3305-3311` |

| Vai trò (`services/farmgate/salefarmgate/farmdigital_farmgate_api/data/rbac_role_catalogue.xml:10-51`) | Permission phiếu chi |
|---|---|
| BizOps | read, edit, submit |
| FinOps | read, check, reject |
| Accountant | read, reject, send_approval |
| Treasury | read, disburse |
| Executive (CCO / CEO) | chỉ read |
| Không vai trò nào | approve, approve_bod: cấp từng người |

### 3. Các lối đi tắt có thật

| Lối tắt | Bỏ qua gì | Nguồn |
|---|---|---|
| `sudo()` | Cả ba kiểm tra | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2337-2342` |
| `base.group_system` | Cả ba; `has_capability` vẫn trả không | `services/farmgate/salefarmgate/farmdigital_rbac/models/res_users.py:62-77` |
| Nút Revise (Admin) | Reject từ mọi trạng thái, cả done, paid | `services/farmgate/salefarmgate/farmdigital_buy/views/payment.xml:231-237` |
| Cờ `enforce_payment_sod` | Tắt mặc định; "0" là tắt | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2394` |
| FarmNet DR `action_confirm` | Không kiểm trạng thái, người confirm | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1039` |
| FarmNet DR `action_approve`, `action_refused` | Không kiểm gì; chỉ view gắn group | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1011-1019` |

| Test | Chứng minh | Nguồn |
|---|---|---|
| `with_user(plain_user).sudo()` qua guard | Chỉ rằng sudo bỏ qua | `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:202-206` |
| Sudo dựng dữ liệu, bước kiểm `with_user(user)` | Quyền thật | `services/farmnet/src/farmnet_interaction/tests/test_interaction_security.py:96-112` |

## Làm

### Ma trận vai trò × hành động (30 phút)

Mỗi ô: kỳ vọng, cờ, một dòng test `with_user`. User mẫu ở `setUpClass` (`services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:19-38`).

Phần A, phiếu chi FarmGate, cờ tắt:

| Vai trò | to_check (draft) | to_review (tocheck) | to_confirm (review) | confirm (toconfirm) | confirm (bod_approve) | reject (review) | reject (done) | paid |
|---|---|---|---|---|---|---|---|---|
| BizOps | ? | ? | ? | ? | ? | ? | ? | ? |
| FinOps | ? | ? | ? | ? | ? | ? | ? | ? |
| Accountant | ? | ? | ? | ? | ? | ? | ? | ? |
| Người duyệt | ? | ? | ? | ? | ? | ? | ? | ? |
| BOD | ? | ? | ? | ? | ? | ? | ? | ? |
| Treasury | ? | ? | ? | ? | ? | ? | ? | ? |
| Admin | ? | ? | ? | ? | ? | ? | ? | ? |

| Phần | Ô cần điền |
|---|---|
| B, cờ bật | Người duyệt confirm phiếu chính họ gửi duyệt |
| B, cờ bật | BizOps huỷ phiếu nháp chính họ lập |
| C, DR FarmNet | BO gọi `action_confirm` qua RPC, DR ở draft |
| C, DR FarmNet | FAST confirm DR `kind = fast` họ vừa TO CHECK |

```reveal
title: Đáp án phần A
C = cho, T = AccessError (thiếu permission), S = UserError (sai trạng thái nguồn).

| Vai trò | to_check (draft) | to_review (tocheck) | to_confirm (review) | confirm (toconfirm) | confirm (bod_approve) | reject (review) | reject (done) | paid |
|---|---|---|---|---|---|---|---|---|
| BizOps | C | T | T | T | T | T | T | T |
| FinOps | T | C | T | T | T | C | S | T |
| Accountant | T | T | C | T | T | C | S | T |
| Người duyệt | T | T | T | C | T | T | T | T |
| BOD | T | T | T | C | C | T | T | T |
| Treasury | T | T | T | T | T | T | T | T |
| Admin | C | C | C | C | C | C | C | T |

| Ô | Vì sao | Nguồn |
|---|---|---|
| Người duyệt, bod_approve: T | Chỉ nhận approve_bod | `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:108` |
| FinOps reject ở done: S | done ngoài (tocheck, review) | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:76` |
| Admin reject ở done: C | Nút Revise (Admin) | `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:259-266` |
| paid: T kể cả admin | Đòi `env.su` | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3310-3311` |
| Treasury: T cả dòng | Chi tiền kiểm ở chỗ khác | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:1983` |

    payment.with_user(self.checker)._guard_transition("action_to_review")          # C
    with self.assertRaises(AccessError):
        payment.with_user(self.approver)._guard_transition("action_confirm")       # T, payment ở bod_approve
    with self.assertRaises(UserError):
        payment.with_user(self.checker)._guard_transition("action_reject")         # S, payment ở done
```

```reveal
title: Đáp án phần B và C
| Ô | Kết quả | Nguồn |
|---|---|---|
| Duyệt phiếu mình gửi, cờ "1" | T "Separation of duties"; cờ tắt thì C | `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:276-281` |
| BizOps huỷ nháp mình, cờ "1" | C: được miễn tách quyền | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:105-112` |
| BO confirm DR draft | Chính sách từ chối, code cho qua | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1078` |
| FAST confirm DR mình to_check | C: không so `to_check_uid` | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1146-1152` |
```

```check
title: Xong bài khi
- [ ] Phần A đối chiếu đáp án, ghi ô sai
- [ ] Phần B ghi rõ giá trị cờ
- [ ] Phần C ghi cả chính sách lẫn code
- [ ] Lưu ma trận cho [Capstone QA](#l-capstone-qa)
```

## Kiểm tra

```quiz
? FinOps gọi action_confirm qua RPC, phiếu đang toconfirm?
- Thành công, nút chỉ bị ẩn
+ AccessError, thiếu approve
- UserError, sai trạng thái nguồn
! Guard chạy trên server (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2327-2354`).

? Chưa đặt cờ sod, một người giữ đủ permission tự đi hết chuỗi?
+ Được, tách quyền đang tắt
- Không, guard so với người lập
- Không, rbac.role cấm hai khâu
! Cờ tắt thì trả về ngay (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2375-2377`).

? Test nào chứng minh checker không approve được?
- `sudo().with_user(checker)` trong assertRaises
+ `with_user(checker)` trong assertRaises
- Gọi guard dưới user mặc định
! sudo bỏ qua guard (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2341-2342`).

? FarmNet thêm nút có groups=. Đủ chặn chưa?
- Đủ, Odoo kiểm groups= ở server
+ Chưa, phải kiểm trong method
- Đủ nếu thêm một ir.rule
! `services/farmnet/AGENTS.md:20`.
```

## Đọc thêm

- `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py`: mẫu gọi guard.
- `services/farmnet/src/farmnet_interaction/tests/test_interaction_security.py`: mẫu test record rule.
