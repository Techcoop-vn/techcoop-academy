---
id: capstone-data
title: "Capstone data: một chỉ số khớp với ứng dụng"
level: mastery
kind: checkpoint
minutes: 110
roles: [data]
prereq: [adv-data-consumers, adv-money-correctness, cp-day60]
summary: Capstone ngày 90 của data là một ticket thật mentor chọn khoảng ngày 60 và bạn ship trước ngày 90. Đề dự phòng - chọn một chỉ số trong docs/metrics.md, truy nguồn tới bảng Odoo, viết truy vấn đối chiếu tổng với ứng dụng, giải thích chênh lệch hợp lệ.
owner_team: data
verified: 2026-12-03
goals:
  - Truy một chỉ số từ dashboard qua các tầng dbt về bảng nguồn của ứng dụng
  - Viết truy vấn đối chiếu tổng của warehouse với tổng của ứng dụng và giải thích từng phần chênh
  - Phân biệt chênh lệch hợp lệ (định nghĩa, thời điểm, phạm vi) với lỗi
  - Nộp design doc, PR, bằng chứng chạy và ghi chú rollback cho thay đổi của mình
sources:
  - dwh:docs/metrics.md
  - dwh:README.md
  - arch:principles.md
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
---

## Khởi động

```reveal
title: 1. Ứng dụng có được đọc warehouse để chạy nghiệp vụ?
Không: warehouse chỉ để báo cáo (`arch:principles.md:39-41`).
```

```reveal
title: 2. Vì sao "dư nợ" có bốn con số?
Bốn chỉ số chung một từ (`dwh:docs/metrics.md:36-49`); xem [Từ điển chỉ số](#l-ref-metrics-dictionary).
```

```reveal
title: 3. Trên máy, bạn làm việc với dữ liệu nào?
Bản sao warehouse đêm trước do `make dev-pull` tải (`dwh:README.md:49-59`); quy tắc ở [Truy cập và xử lý dữ liệu](#l-data-access-and-handling).
```

## Hiểu

### Một chỉ số đi qua những tầng nào

```tree
title: Từ ứng dụng tới con số trên dashboard
Ứng dụng (Odoo, tc-services) | nguồn đúng của nghiệp vụ
  public | bản chép thô
    l1_raw_stage, l2 | làm sạch, đổi tên
      l3_data_mart | định nghĩa chỉ số ở đây
        l4_data_report | bảng trình bày, không grain chung
          Dashboard | con số người dùng thấy
```

Nguồn: `dwh:README.md:15`, `dwh:README.md:31`, `dwh:docs/metrics.md:22-25`.

| Khái niệm | Nghĩa |
|---|---|
| **Grain** | Một dòng là gì (`dwh:docs/metrics.md:67`) |
| **Đối chiếu** | Cùng tổng hai phía, giải thích từng phần chênh |
| **Chênh lệch hợp lệ** | Định nghĩa, thời điểm, phạm vi có chủ ý; còn lại là lỗi |

| Loại chênh lệch | Ví dụ | Hợp lệ? |
|---|---|---|
| Định nghĩa | `amount` (gốc) với `repayment` (gốc cộng phí) | Nếu ghi rõ, không gọi cùng tên |
| Thời điểm | dbt ghi đè, ứng dụng đổi giữa hai lần | Hợp lệ, nêu độ trễ |
| Phạm vi | Thiếu lọc `status`, thiếu loại | Lỗi, trừ khi định nghĩa vậy |
| Dữ liệu | Nguồn sai chính tả, lọc không khớp | Lỗi, ghi và báo |

> [!rule] Rubric chỉ chấm phần ticket chạm tới; không đụng tiền, migration hay sự kiện thì ghi "không áp dụng".

### Rubric

| Tiêu chí | Đạt | Chưa đạt |
|---|---|---|
| Định nghĩa | Định nghĩa, đơn vị, grain, bộ lọc; khớp `dwh:docs/metrics.md` | Tên chỉ số không định nghĩa |
| Truy nguồn | Chuỗi model tới bảng ứng dụng, có đường dẫn | Dừng ở `l4` |
| Truy vấn đối chiếu | Chạy được, cùng kỳ, cùng phạm vi | So khác kỳ |
| Giải thích chênh | Mỗi phần có lý do, con số; còn lại báo lỗi | "Chênh do đồng bộ" không số |
| Thay đổi dbt | `make dev-build`, `make dev-diff MODEL=<model>` trong PR | Không chạy diff |
| Dữ liệu trên máy | Theo quy tắc; không số khách vào PR công khai | Dán dòng có tên khách |
| Rollback | Revert thì bảng về cũ lần sau; nêu ai đọc | Không nêu consumer |
| Tiền (nếu chạm) | Tách đơn vị, tỷ giá, phí | Cộng VND với USD |

## Làm

### Đề dự phòng (bài tập, chỉ dùng khi không có ticket thật)

> [!note] Tình huống giả định trên bản sao local; số trong `dwh:docs/metrics.md` tính trên replica, không phải production, không đem ra ngoài (`dwh:docs/metrics.md:15-20`).

Tổng giải ngân trên dashboard khác số trong ứng dụng. Chọn "Disbursed amount" (`dwh:docs/metrics.md:182`) hoặc chỉ số mentor chỉ định.

| Yêu cầu | |
|---|---|
| 1. Design doc ngắn | Câu hỏi, chỉ số, kỳ, phạm vi |
| 2. Truy nguồn | `b_farmlink_disbursement_customer` về bảng ứng dụng; SQL qua `make dbt-compile` (`dwh:README.md:74`) |
| 3. Truy vấn | Tổng cùng kỳ hai phía |
| 4. Giải thích chênh | Dùng bẫy trong `dwh:docs/metrics.md` |
| 5. Lỗi model | Sửa, `make dev-build`, `make dev-diff MODEL=<model>` (`dwh:README.md:56-59`), PR có diff |
| 6. Rollback | Ghi chú, dashboard đọc bảng |

```reveal
title: Lời giải mẫu (chỉ mentor xem)
Giải ngân là gốc trước phí, cột `amount`, một giải ngân, VND (`dwh:docs/metrics.md:184-198`); lọc `interest_date` cùng khoảng hai phía.

| Phần chênh hay gặp | Giải thích |
|---|---|
| Phía kia dùng `repayment` | Chênh bằng phí, cỡ 6,4% |
| Lọc `status='active'` | Chỉ khoản đang mở |
| Chỉ hai loại giải ngân | Thiếu bảy loại còn lại |
| Lọc `vendor_advance_settlement` | Nguồn viết `vendor_advence_settlement` |
| Bảng ghi đè mỗi lần dbt | Chênh thời điểm |
| Phần còn lại | Lỗi: ghi truy vấn, báo chủ model |
| Rollback | Revert PR model; liệt kê dashboard trước merge |

Lỗi hay gặp: so khác kỳ, gọi `repayment` là giải ngân, dừng ở `l4`, dán dữ liệu khách vào PR.
```

### Mentor kiểm gì

```check
title: Việc của mentor
- [ ] Ticket ngày 60 chạm chỉ số người dùng thật đang đọc
- [ ] Đọc design doc: câu hỏi, chỉ số, kỳ, phạm vi
- [ ] Chạy lại truy vấn trên bản sao của mình
- [ ] Mỗi phần chênh có con số, phần còn lại được báo
- [ ] Chấm từng dòng rubric, "không áp dụng" khi không chạm
- [ ] Gửi khảo sát ngày 90 :: Theo mentor-guide
```

## Kiểm tra

```quiz
? Dashboard dùng repayment, ứng dụng dùng amount. Chênh là gì?
- Lỗi đồng bộ Odoo và warehouse
+ Phần phí trong repayment
- Chênh tỷ giá hai lần tính
! `repayment = amount + fee` (`dwh:docs/metrics.md:79-80`).
```

```quiz
? Lọc bắt buộc khi tính dư nợ đang mở?
+ status = 'active'
- interest_date trong tháng này
- disbursement_type = 'trading'
! Không lọc là cộng cả khoản đã trả xong (`dwh:docs/metrics.md:65-66`).
```

```quiz
? Chỉ số chỉ có ở l4_data_report. Làm sao?
- Join hai bảng l4 cho đủ cột
- Dùng thẳng vì gần dashboard
+ Ghi lỗi định nghĩa, tìm nguồn ở l3
! `l4` không có grain chung, join có thể đếm đôi (`dwh:docs/metrics.md:22-25`).
```

```quiz
? Trừ mọi lý do đã biết vẫn còn chênh?
- Ghi là chênh do đồng bộ
+ Coi là lỗi, ghi truy vấn, báo
- Làm tròn cho hai tổng khớp
! Chênh không giải thích được là lỗi tới khi chứng minh khác.
```

```quiz
? Job vận hành có được đọc warehouse?
- Được, nếu cập nhật mỗi 30 phút
- Được, nếu chỉ đọc
+ Không, nghiệp vụ không phụ thuộc nó
! Warehouse chỉ để báo cáo (`arch:principles.md:39-41`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `dwh:docs/metrics.md` | Định nghĩa, bộ lọc, bẫy |
| `dwh:README.md` | `dev-pull`, `dev-build`, `dev-diff` |
| `arch:principles.md` | Nguyên tắc 11, quyền đọc database |
