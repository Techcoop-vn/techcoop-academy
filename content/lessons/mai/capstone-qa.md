---
id: capstone-qa
title: "Capstone QA: kế hoạch kiểm thử theo rủi ro"
level: mastery
kind: checkpoint
minutes: 75
roles: [qa]
prereq: [adv-money-correctness, adv-cross-service-change, cp-day60]
summary: Capstone là một ticket thật mentor chọn quanh ngày 60 và bạn ship trước ngày 90 với design doc, PR, bằng chứng smoke và ghi chú rollback. Bài cho khung kế hoạch kiểm thử theo bảng rủi ro của verification.md, rubric có chiều cấu hình và thứ bậc oracle, và một đề dự phòng về PR chạm tiền và phân quyền phiếu chi FarmGate.
owner_team: platform
verified: 2026-12-03
goals:
  - Viết kế hoạch kiểm thử cho một PR chạm tiền và quyền, mỗi rủi ro có điều phải giữ, setup, đường chạy, kết quả mong đợi, oracle và cách sửa hoặc lùi
  - Ghi giá trị cờ như điều kiện tiên quyết của từng kịch bản và nói kịch bản đổi kết quả thế nào khi cờ đổi
  - Viết ít nhất một kịch bản từ chối cho mỗi vai trò sai và kiểm nó ở server, không ở giao diện
  - Ghi mỗi kết quả là passed, failed, blocked hoặc not run kèm mức bằng chứng
sources:
  - arch:verification.md
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md
---

## Khởi động

```reveal
title: 1. Người tạo phiếu chi tự duyệt được phiếu mình. Lỗi chưa?
Chưa: cờ `farmdigital_buy.enforce_payment_sod` tắt mặc định thì tự duyệt là đúng (`services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:269-273`, [Mô hình kiểm thử](#l-qa-test-model)).
```

```reveal
title: 2. FarmHub và mart cùng ra một số dư nợ. Đã đúng chưa?
Chưa chắc: hai view dẫn xuất khớp nhau chỉ chứng minh đọc cùng chỗ; oracle là hệ thống sở hữu ([Mô hình kiểm thử](#l-qa-test-model)).
```

```reveal
title: 3. PR 120 dòng chỉ đổi điều kiện duyệt phiếu chi. Trivial?
Không: chạm tiền hoặc auth không bao giờ là trivial, dù nhỏ (`arch:verification.md:15-25`, [Thay đổi xuyên service](#l-adv-cross-service-change)).
```

## Hiểu

```facts
title: Capstone QA
Ngày 60 :: ticket rủi ro tiền, quyền, dữ liệu
Ngày 90 :: ticket đã lên production
4 thứ nộp :: doc, PR, smoke, rollback
```

Phần của QA là kế hoạch kiểm thử trong design doc và kết quả chạy nó. Đề ở mục Làm chỉ dùng khi không có ticket phù hợp.

```tree
title: Kế hoạch kiểm thử của một PR
PR | một thay đổi, một Job đã chốt
  Phân loại | trivial hay cần alignment
  Hàng rủi ro áp dụng | từ bảng verification.md
    Điều phải giữ | câu khẳng định đo được
    Setup | persona, dữ liệu, giá trị cờ
    Đường chạy | giao diện, RPC, API, job
    Kết quả mong đợi | kèm oracle độc lập
    Sửa hoặc lùi | khi sai trên production
  Hàng không áp dụng | nói vì sao bỏ
  Kết quả | bốn trạng thái, mức bằng chứng
```

| Khái niệm | Dùng trong kế hoạch | Nguồn |
|---|---|---|
| Hàng rủi ro | Tiền: trùng, lỗi một phần. Quyền: sai người, sai vai | `arch:verification.md:100-112` |
| Ma trận vai × hành động | Sai vai thì server từ chối | [Quyền và chuỗi duyệt](#l-adv-odoo-access-approvals) |
| Mức bằng chứng | Đọc code < CI < tự chạy < đã deploy | `arch:verification.md:128-140` |

| Rủi ro nghiệp vụ | Ví dụ kịch bản | Hàng trong bảng |
|---|---|---|
| Tiền | Duyệt hai lần, vượt hạn mức | Money, credit or financial metrics |
| Thời gian | Quá hạn nửa đêm, job chạy chồng | Money; Hooks, scheduled jobs |
| Quyền | Tự duyệt, gọi RPC vượt nút ẩn | Identity, permissions or tenant data |
| Dữ liệu | Tổng lệch, migration mất dòng | Persisted data or migrations |

| Luật | Vì sao | Nguồn |
|---|---|---|
| Mỗi kịch bản ghi giá trị cờ | Kết quả đổi theo cờ | [Cờ đổi hành vi theo môi trường](#l-config-flags-per-environment) |
| Setup hỏng là chưa chạy | Không phải qua | `arch:verification.md:128-140` |
| Chỉ chấm chỗ ticket chạm | Hàng bỏ ghi một dòng lý do | `arch:verification.md:74-77` |

## Làm

### Bước với ticket thật

```check
title: Từ ngày 60 tới ngày 90
- [ ] Ngày 60: nhận ticket, đọc Job và Approach đã chốt :: Chưa chốt thì dừng ở design-loop
- [ ] Viết kế hoạch kiểm thử vào design doc :: Mỗi hàng áp dụng đủ sáu cột
- [ ] Mentor review kế hoạch trước khi có code
- [ ] Chạy kịch bản, ghi kết quả và mức bằng chứng :: Theo skill smoke-test
- [ ] Ghi chú rollback cho phần tiền, dữ liệu :: Lùi image có lùi dữ liệu không
- [ ] Sau deploy: kiểm lại kịch bản rủi ro cao nhất :: Ghi môi trường và phiên bản
- [ ] Ngày 90: làm khảo sát mentor gửi
```

| Dữ liệu thử | Lệnh | Nguồn |
|---|---|---|
| Seed e2e FarmNet, FarmLink, FarmHub | `make e2e-up` | `Makefile:242` |
| Test Odoo của FarmGate | `make test-module MOD=<module>` | `services/farmgate/Makefile:550` |
| Dump production có dữ liệu cá nhân | Không mang lên laptop | |

### Đề dự phòng (PR giả định, không có trong repo)

| PR giả định | |
|---|---|
| Tính năng | FarmGate v2 thêm nút "Duyệt nhiều phiếu" |
| Server | Endpoint và method gom mới, confirm từng phiếu |
| Migration | Không có |

| Có thật trong code | Nguồn |
|---|---|
| `action_confirm` cần `payment.approve` hoặc `payment.approve_bod` ở server; `groups=` chỉ ẩn nút | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:19-30` |
| Tách quyền chạy khi `farmdigital_buy.enforce_payment_sod` là `1`, `true`, `yes`, `on`; sudo và `base.group_system` bỏ qua | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2394` |
| Lối vào mới giữ kiểm quyền, test ca từ chối | `arch:verification.md:107` |

```check
title: Bài nộp
- [ ] Phân loại PR và lý do
- [ ] Bảng kế hoạch: rủi ro, điều giữ, setup, đường chạy, mong đợi, oracle, lùi
- [ ] Ít nhất ba kịch bản từ chối, kiểm ở server
- [ ] Hàng không áp dụng và vì sao
- [ ] Bảng kết quả rỗng có trạng thái và mức bằng chứng
```

### Rubric

Đạt khi mọi dòng bắt buộc ở mức Đạt và ít nhất hai dòng còn lại ở mức Đạt.

| Tiêu chí | Bắt buộc | Chưa đạt | Đạt |
|---|---|---|---|
| Phân loại | Có | Gọi trivial hoặc không nói | Cần alignment, vì tiền và quyền |
| Chiều cấu hình | Có | Không ghi cờ | Ghi cờ và giá trị; có cặp bật, tắt |
| Kịch bản từ chối | Có | Chỉ kiểm nút ẩn | Ba ca sai vai, gọi thẳng server |
| Thứ bậc oracle | Có | So hai view dẫn xuất | Hệ thống sở hữu hoặc bằng chứng ngoài |
| Tiền | Có, nếu ticket chạm tiền | Chỉ đường thuận | Trùng, lỗi một phần, đồng tiền |
| Dữ liệu và migration | Chỉ khi ticket chạm | Bỏ qua không giải thích | Tổng trước sau, idempotent, bản trước đọc được |
| Sự kiện và job | Chỉ khi ticket chạm | Bỏ qua không giải thích | Giao trùng, giao lỗi, chạy chồng |
| Kết quả và bằng chứng | Có | Chỉ ghi "OK" | Trạng thái, mức bằng chứng; setup hỏng là blocked |
| Rollback | Có | Không có | Lùi thế nào, dữ liệu sai còn không |

### Lời giải mẫu

```reveal
title: Lời giải mẫu (mentor; người học mở sau khi nộp)
**Phân loại.** Cần alignment vì chạm tiền và auth, dù dưới 500 dòng (`arch:verification.md:15-25`).

| # | Rủi ro | Setup | Kết quả mong đợi |
|---|---|---|---|
| 1 | Quyền | Chỉ quyền tạo; SoD tắt | Server từ chối, không phiếu nào đổi |
| 2 | Quyền | Duyệt phiếu mình tạo; SoD `1` | Từ chối "Separation of duties" |
| 3 | Quyền, cấu hình | Như ca 2, cờ chưa đặt | Cả hai được duyệt |
| 4 | Quyền | `base.group_system`, cờ `1` | Được duyệt; lối tắt đã biết |
| 5 | Tiền | Gửi cùng yêu cầu hai lần | Lần hai bị từ chối, không trả lần hai |
| 6 | Tiền | Ba phiếu, phiếu giữa bị từ chối | Báo từng phiếu, hoặc cả lô không đổi |
| 7 | Quyền | Phiếu đang ở bước kiểm | Bị từ chối |

Oracle mọi ca: trạng thái từng phiếu đọc lại trên FarmGate; ca 5 thêm số bản ghi thanh toán.

| Phần | Bài mẫu |
|---|---|
| Không áp dụng | Migration: không field lưu mới. Sự kiện: ghi rõ nếu không phát |
| Dữ liệu thử | `make test-module MOD=farmdigital_buy` (`services/farmgate/Makefile:550`); mẫu `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py` |
| Rollback | Lùi image gỡ endpoint; phiếu đã duyệt giữ nguyên; sửa theo nghiệp vụ, không SQL |
```

### Mentor kiểm gì

```check
title: Mentor kiểm khi chấm
- [ ] Kịch bản từ chối gọi thẳng server, có bằng chứng
- [ ] Mọi kịch bản ghi cờ, có cặp bật và tắt
- [ ] Không lấy view dẫn xuất làm oracle cho view khác
- [ ] Đúng bốn trạng thái; setup hỏng không ghi "pass"
- [ ] Không dữ liệu khách hay bí mật trong bằng chứng
- [ ] Chỉ chấm tiền, migration, sự kiện khi ticket chạm
```

## Kiểm tra

```quiz
? Người tạo tự duyệt được. Ghi gì trước?
- Ghi failed, mở lỗi mức cao
+ Ghi giá trị cờ tách quyền lúc chạy
- Ghi blocked vì local khác production
! Cờ `farmdigital_buy.enforce_payment_sod` tắt thì tự duyệt là đúng (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2394`).

? Endpoint duyệt nhiều phiếu. Kịch bản quyền nào bắt buộc?
+ Thiếu permission gọi thẳng, server từ chối
- Thiếu permission không thấy nút v2
- Đủ permission duyệt được cả lô
! Lối vào mới test ca từ chối ở server (`arch:verification.md:107`).

? Stack e2e không lên. Ghi kết quả gì?
- Passed, vì code trông đúng
- Failed, vì không ra kết quả
+ Blocked, kèm lý do và bước đã thử
! Setup hỏng là chưa chạy (`arch:verification.md:138-140`).

? Ticket không có migration. Hàng migration thì sao?
- Thêm vài kịch bản cho chắc
+ Ghi một dòng không áp dụng, nói vì sao
- Bỏ hẳn, không nhắc tới
! Giải thích chỗ bỏ thay vì chạy mọi hàng (`arch:verification.md:74-77`).

? Dư nợ FarmHub khác hệ thống cho vay. Oracle là gì?
- FarmHub, AM dùng hằng ngày
- Mart, gom mọi hệ thống
+ Hệ thống cho vay sở hữu dư nợ
! Hệ thống sở hữu đứng trên view dẫn xuất ([Mô hình kiểm thử](#l-qa-test-model)).
```

## Đọc thêm

- `arch:verification.md`: bảng rủi ro gốc, mục Choose checks.
- `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md`: kế hoạch kiểm thử nằm trong design doc.
- `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md`: chạy kịch bản trên stack thật.
