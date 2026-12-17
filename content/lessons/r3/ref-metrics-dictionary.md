---
id: ref-metrics-dictionary
title: "Từ điển chỉ số: mỗi con số một định nghĩa"
level: theory
kind: reference
minutes: 15
roles: [all]
prereq: [numbers-story, flow-number-story]
summary: Bảng tra các chỉ số TechCoop báo cáo, dựng theo từng mục của docs/metrics.md trong repo warehouse - dư nợ, giải ngân, phí, tỷ lệ thu, ba bộ bucket quá hạn và bucket phải thu xuất khẩu, NPL với hai mẫu số, tập trung, số khách, biên lãi gộp, bốn cơ sở doanh thu, kế hoạch so thực tế - mỗi chỉ số kèm nguồn, độ hạt, đơn vị và bẫy. Bài tập viết bản ghi nhớ quyết định.
owner_team: data
verified: 2026-12-02
goals:
  - Với một con số được hỏi, chọn đúng bảng có thẩm quyền, bộ lọc bắt buộc, độ hạt và đơn vị theo docs/metrics.md
  - Nói mẫu số của một tỷ lệ (NPL, tỷ lệ thu, biên lãi gộp) trước khi đọc giá trị của nó
  - Đặt một con số doanh thu vào đúng một trong bốn cơ sở và nói vì sao không cộng hai cơ sở
  - Viết bản ghi nhớ quyết định cho một mục chưa quyết của metrics.md - phương án, người quyết, báo cáo bị đổi
sources:
  - dwh:docs/metrics.md
  - dwh:docs/glossary.md
  - dwh:docs/key-conformance.md
  - dwh:scripts/check_revenue_basis.py
---

## Khởi động

```reveal
title: CEO hỏi "dư nợ hôm nay" và nhận ba con số. Vì sao?
Ba bảng trả lời ba câu khác nhau chung một tên: sổ đang mở, biến động tháng, quá hạn cuối tháng (`dwh:docs/metrics.md:36-40`).
```

```reveal
title: Nhóm 0–10 ngày của phải thu xuất khẩu là quá hạn?
Không: gồm cả khoản chưa đến hạn và thiếu ngày đến hạn (`dwh:docs/metrics.md:339-344`).
```

## Hiểu

| Nguồn của bài | Bằng chứng |
|---|---|
| `dwh:docs/metrics.md`: mỗi chỉ số một định nghĩa | `dwh:docs/metrics.md:3-6` |
| Không chép số trong file; chạy SQL trên warehouse | `dwh:docs/metrics.md:15-20` |

```tree
title: Các họ chỉ số trong metrics.md
Chỉ số TechCoop | mỗi mục một định nghĩa
  Cho vay (FarmLink) | §1 tới §3
    Dư nợ | §1: bốn bảng, một có thẩm quyền
    Giải ngân | §2
    Phí và tỷ lệ thu | §3
  Quá hạn | §4
    Bucket FarmLink | §4.1: chuẩn nội bộ
    Bucket phải thu xuất khẩu | §4.2: không quy đổi
    NPL và số khoản quá hạn | §4.3, §4.4
  Danh mục | §5 tập trung, §6 số khách
  Thương mại (FarmGate, kế toán) | §7, §8, §12
    Biên lãi gộp | §7: sáu công thức
    Doanh thu | §8: bốn cơ sở
    Kế hoạch so thực tế | §12
  Chưa quyết | §10, §11: việc của người
```

| Từ | Nghĩa | Hỏi gì |
|---|---|---|
| **Độ hạt** (grain) | Một dòng là gì | Cộng, ghép có đếm trùng không |
| **Mẫu số** (denominator) | Phần chia của tỷ lệ | Quá hạn hay cả sổ |
| **Cơ sở** (basis) | ERP, hoá đơn điện tử, sổ kế toán | So, cộng được không |

Bảng nguồn đều ở schema `public_l3_data_mart`.

### Cho vay

| Chỉ số | Định nghĩa | Nguồn, độ hạt | Bẫy | Mục |
|---|---|---|---|---|
| **Dư nợ** (outstanding, OS) | `outstanding = repayment − paid` trên khoản mở | `b_farmlink_disbursement_customer`, `status = 'active'`; VND | Thiếu `status` là cộng cả khoản đã trả | `dwh:docs/metrics.md:51-86` |
| Ba bảng "dư nợ" khác | Biến động tháng; quá hạn cuối tháng; theo ngày, đã cũ | `b_farmlink_outstanding_detail_by_month`, `b_farmlink_aging`, `b_farmlink_dpd_outstanding_detail_by_date_v1` | So hai thời điểm khác nhau | `dwh:docs/metrics.md:42-49` |
| Phải thu thương mại (trade AR) | Người mua nợ trên lô xuất khẩu | `b_sale_farmgate_arap_aging`; một deal | Không cộng vào sổ cho vay; `outstanding_override` đổi tổng | `dwh:docs/metrics.md:152-178` |
| **Giải ngân** (disbursement) | Gốc đã cho vay, chưa phí | `b_farmlink_disbursement_customer.amount`; VND | `amount` khác `repayment`; chín loại | `dwh:docs/metrics.md:182-214` |
| **Thu phí** (fee income) | Phí tài trợ mỗi khoản | `.fee`; khoản; VND | Ghi nhận khi giải ngân, chưa phải đã thu | `dwh:docs/metrics.md:220-238` |
| **Tỷ lệ thu** (collection rate) | `paid / repayment` | cùng bảng; tỷ lệ | Khoản đóng luôn là 1; xem sổ mở | `dwh:docs/metrics.md:240-265` |

### Quá hạn

DPD (days past due) chia theo ba bộ, cộng bộ phải thu xuất khẩu: **không gộp, không quy đổi** (`dwh:docs/glossary.md:886-938`).

| Bộ | Nhóm | Dùng cho | Code |
|---|---|---|---|
| FarmLink, chuẩn nội bộ | `1 - 10`, `11 - 30`, `31 - 60`, `61 - 90`, `> 90` | Sổ cho vay; từ s04 hạn mức về 0 | `dwh:models/l3_data_mart/business_logic/farmlink/b_farmlink_aging.sql:170-177` |
| Báo cáo nhà đầu tư | Current, `1 - 30`, `31 - 60`, `61 - 90`, `> 90` DPD | Gộp từ bộ FarmLink | `dwh:models/l4_data_report/31_symbiotics/v_symbiotics_dpd_bucket_css.sql:13-16` |
| Phải thu xuất khẩu | `0-10 (incl. not yet due)`, `11-59`, `60-89`, `90+` | Trade AR FarmGate | `dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_arap_aging.sql:112-115` |

> [!trap] Bảng đầu §4.2 còn mốc 14/15–59; code dùng 10/11–59/60–89/90+ (`dwh:docs/metrics.md:339-344`). Tin code.

| Chỉ số | Định nghĩa | Nguồn, độ hạt | Bẫy | Mục |
|---|---|---|---|---|
| Dư nợ theo nhóm quá hạn | Phần quá hạn tại ngày chốt cuối tháng | `b_farmlink_aging`; khoản trong một `cutoffdate` | Ghim `cutoffdate`; dưới 1.000 VND coi như xong | `dwh:docs/metrics.md:271-318` |
| **NPL** (nợ xấu) | Dư nợ nhóm `61 - 90` và `> 90` | `b_farmlink_aging` tại ngày chốt | Không phải tỷ lệ theo luật; **luôn ghi mẫu số** | `dwh:docs/metrics.md:346-363` |
| Số khoản, số khách quá hạn | Khoản mở đã qua ngày đến hạn | `status = 'active'` và `due_date < CURRENT_DATE` | Không cần khớp aging | `dwh:docs/metrics.md:365-383` |

### Danh mục

| Chỉ số | Định nghĩa | Nguồn, độ hạt | Bẫy | Mục |
|---|---|---|---|---|
| **Tập trung** (concentration) | Phần sổ mở ở N khách lớn nhất | Gộp theo `tax_id_number`, `status = 'active'` | Gộp về khách **trước** khi xếp hạng | `dwh:docs/metrics.md:387-412` |
| **Số khách** | Số người vay khác nhau | `COUNT(DISTINCT tax_id_number)` | Không đếm tên | `dwh:docs/metrics.md:416-437` |

### Thương mại và doanh thu

| Chỉ số | Định nghĩa | Nguồn, độ hạt | Bẫy | Mục |
|---|---|---|---|---|
| **Biên lãi gộp** (gross margin) | (doanh thu − giá vốn) / doanh thu | `b_sale_farmgate_sale_invoice_cog`; hoá đơn | Biên âm ép về 0; ít nhất sáu công thức | `dwh:docs/metrics.md:441-501` |
| **Doanh thu xuất khẩu** | Trước thuế, hoá đơn FarmGate | cùng bảng; USD và VND | Không cộng `_usd` với `_vnd` | `dwh:docs/metrics.md:507-521` |
| **Doanh thu sổ sách** | `gross_revenue` báo cáo CFO, từ NetSuite | `b_cfo_pl_monthly`; công ty × tháng | Mốc so kế hoạch | `dwh:docs/metrics.md:523-541` |
| **Kế hoạch so thực tế** | Mục tiêu tháng so doanh thu trước thuế | `fact_planning_plan_vs_actual_month` | `revenue` l4 cũ gồm thuế; ghép email AM | `dwh:docs/metrics.md:643-680` |

| Cơ sở doanh thu (`dwh:scripts/check_revenue_basis.py:4-12`) | Hệ thống ghi | Ví dụ |
|---|---|---|
| `ops` | ERP: Odoo và Frappe | doanh thu hoá đơn FarmGate |
| `einvoice` | Viettel S-Invoice | "thực tế" của kế hoạch so thực tế |
| `book` | NetSuite, sổ kế toán | `b_cfo_pl_monthly` |
| `reconciliation` | Model so các cơ sở | mart đối soát hoá đơn |
| Vì sao chặn trộn | Đối soát cần cơ sở độc lập | |

> [!rule] Con số nào cũng kèm chỉ số, bảng, bộ lọc, độ hạt, đơn vị, ngày chốt, mẫu số
> Vùng là cột nào trong `level_2_name`, `region`, `bu` (`dwh:docs/metrics.md:549-560`).

## Làm

### Bản ghi nhớ quyết định

§11 liệt kê sáu việc người phải quyết (`dwh:docs/metrics.md:612-639`); mục 2 đã quyết. Chọn một trong năm mục còn lại, viết một trang, gửi mentor trước người quyết.

| Phần | Viết gì |
|---|---|
| 1. Quyết định cần có | Một câu hỏi có/không hoặc chọn một |
| 2. Phương án | Ít nhất hai, số nào đổi |
| 3. Ai quyết | Vai nghiệp vụ, không phải kỹ sư (`dwh:docs/key-conformance.md:690-698`) |
| 4. Cái gì đổi | Model, l4, dashboard, Genie |
| 5. Ghi lại ở đâu | Đoạn metrics.md phải sửa |

```reveal
title: Ví dụ đã làm - mục 6, mẫu số của NPL
| Phần | Nội dung |
|---|---|
| Quyết định | Tỷ lệ NPL lấy mẫu số nào? |
| Phương án | (A) dư nợ quá hạn; (B) cả sổ mở; (C) cả hai, ghi nhãn |
| Ai quyết | Chủ báo cáo rủi ro tín dụng, cùng Tài chính |
| Cái gì đổi | Hơn 60 file có `'61 - 90'`; Genie (`dwh:databricks/README.md:11`) |
| Ghi lại | Sửa §4.3, xoá mục 6 ở §11 |
```

```reveal
title: Gợi ý cho các mục khác
| Mục | Gợi ý |
|---|---|
| 1. Bảng quá hạn theo ngày đã cũ | Người lên lịch nó quyết (`dwh:docs/key-conformance.md:690`) |
| 3. Hai lớp chặn biên lãi gộp | Chọn công thức chung là việc Tài chính |
| 4. `outstanding_override` | Ai được bật, có là xoá nợ không (`services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/sales/fields_counts.py:182`) |
| 5. Nhóm đầu phải thu xuất khẩu | Tách "chưa đến hạn" hay đọc kèm `due_date_quality` |
```

## Kiểm tra

```quiz
? "Dư nợ hiện tại" lấy từ đâu?
- Tổng amount của b_farmlink_disbursement_customer
+ Tổng outstanding bảng đó, status active
- Tổng outstanding của b_farmlink_aging
! `amount` là gốc chưa phí; `b_farmlink_aging` chỉ có phần quá hạn.

? Báo cáo nói "NPL là 2,3%". Hỏi gì đầu tiên?
- Ngày chốt là ngày nào
+ Mẫu số là quá hạn hay cả sổ
- Lấy từ Superset hay Databricks
! Cùng tử số, hai mẫu số chênh nhiều lần.

? Doanh thu tháng để so kế hoạch lấy cơ sở nào?
- Hoá đơn FarmGate, cơ sở ops
- Cộng ops và einvoice cho đủ
+ Sổ sách báo cáo CFO, cơ sở book
! Cộng hai cơ sở là đếm một hoá đơn hai lần.

? Phải thu 40 ngày và khoản vay 40 ngày quá hạn. Gộp một biểu đồ?
- Được, cùng nhóm 31 tới 60 ngày
+ Không, hai bộ nhóm khác ranh giới
- Được, nếu đổi sang VND trước
! Xuất khẩu dùng 11–59, FarmLink dùng 31–60.
```

## Đọc thêm

- `dwh:docs/metrics.md`: mọi thẻ trên, có SQL chạy được.
- `dwh:docs/glossary.md`: nghĩa cột, trạng thái, hậu tố bảng.
- `dwh:scripts/check_revenue_basis.py`: bốn cơ sở và lỗi CI.
