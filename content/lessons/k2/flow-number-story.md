---
id: flow-number-story
title: Một con số đi từ Odoo lên dashboard
level: theory
kind: flow
minutes: 8
roles: [all]
prereq: [numbers-story, flow-repayment-story]
scene: number-system
summary: Đi theo một đơn FarmNet vừa xác nhận qua landing, stage, vault, mart tới Superset, để biết dashboard trễ bao lâu, vì sao số lệch màn ứng dụng, và khi nào lệch là lỗi.
owner_team: data
verified: 2026-11-26
goals:
  - Tính được lúc sớm nhất một thay đổi trên FarmNet hiện trên dashboard, kể cả ban đêm
  - Kể theo thứ tự năm lớp một dòng đi qua và lớp nào đặt định nghĩa của con số
  - Phân biệt lệch do trễ với lệch do định nghĩa, và nói được lệch nào phải ghi bug
sources:
  - dwh:warehouse-v2/dagster_wh/definitions.py
  - dwh:warehouse-v2/dlt_odoo/pipeline.py
  - arch:principles.md
---

## Làm

Giờ Việt Nam (UTC+7); lịch trong code viết theo UTC.

```facts
title: Lịch chu kỳ warehouse (giờ VN)
00:30 :: chu kỳ cuối đêm
! 06:00 :: chu kỳ đầu sáng
6 giờ :: landing đọc lùi
```

```reveal
title: 1. AM xác nhận đơn 00:45. Dashboard thấy sớm nhất mấy giờ?
Khoảng 06:10 đến 06:15, vì lịch `*/30 0-17,23 * * *` (UTC) nghỉ từ 00:30 tới 06:00 VN (`dwh:warehouse-v2/dagster_wh/definitions.py:2373-2383`).
```

```reveal
title: 2. Báo giá 8:40, chu kỳ 9:00 chép; xác nhận 9:10, sửa 9:20. Sau 9:30 có mấy phiên bản?
**Hai**: landing chỉ thấy trạng thái lúc đọc, phiên bản 9:10 không chu kỳ nào thấy (`dwh:warehouse-v2/dlt_odoo/pipeline.py:250-266`).
```

```reveal
title: 3. UPDATE 200 đơn bằng SQL, không đổi write_date. Dashboard thấy?
Thường là không, vì landing lọc theo `write_date` (`dwh:models/l1_raw_stage/farmnet/stg_farmnet_sale_order.sql:15-21`); người sửa phải chứng minh warehouse thấy (`arch:verification.md:104`).
```

```reveal
title: 4. PR thêm trạng thái mới cho đơn bán FarmNet. Kiểm đâu ngoài FarmNet?
Warehouse: fact chỉ giữ `state = 'sale'` (`dwh:models/l3_data_mart/fact_table/fact_farmnet_sale_order.sql:89-90`), đơn mới biến khỏi "# SALE ORDERS" (`arch:verification.md:87-92`).
```

## Kiểm tra

```quiz
? Xác nhận đơn 9:10. Dashboard thấy sớm nhất?
- 9:10, Superset đọc thẳng FarmNet
+ Sau chu kỳ 9:30, khoảng 9:40
- 9:15, FarmNet gửi sự kiện
! Chạy phút 0 và 30, mỗi chu kỳ gần 9 phút; không nghe sự kiện.

? Vì sao landing đọc lùi 6 giờ?
- Chép lại cả bảng mỗi ngày
- Bù chênh UTC và giờ VN
+ Không sót dòng commit muộn
! Ghi theo cặp mã, lần sửa cuối nên không trùng (`dwh:warehouse-v2/dlt_odoo/sources.py:17-22`).

? Lớp nào loại báo giá khỏi "# SALE ORDERS"?
+ Mart, fact chỉ giữ sale
- Landing, chỉ chép đơn xác nhận
- Superset, chart lọc khi vẽ
! Landing chép mọi dòng đã đổi.

? FarmHub đọc mart để hiện "số đơn tháng này" được không?
- Được, mart đã có số
- Được, nếu chỉ hiện cho AM
+ Không, vận hành không dựa warehouse
! Nguyên tắc 11 (`arch:principles.md:38-40`).
```

## Đọc thêm

- `dwh:warehouse-v2/dagster_wh/definitions.py:2373-2383`: lịch chu kỳ, vì sao 01:00 tới 06:00 trống.
- `dwh:warehouse-v2/README.md:100-110`: landing lùi 6 giờ, vì sao vẫn sót.
- [Một con số qua từng lớp Data Vault tới Superset](#l-flow-reporting): bản sâu cho Data.
