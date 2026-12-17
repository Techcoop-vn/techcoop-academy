---
id: odoo-records-101
title: "Odoo cho người không viết Odoo: bản ghi, trạng thái, nút"
level: theory
kind: concept
minutes: 7
roles: [all]
prereq: [data-ownership]
summary: Model là bảng, record là dòng; trạng thái có key và nhãn; nút là một method; group quyết ai thấy nút. Quy ước viết key (Nhãn) cho cả khoá học.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Đọc được key và nhãn của một trạng thái trên một bản ghi Odoo, và viết đúng dạng key (Nhãn)
  - Giải thích vì sao bấm một nút trên form là gọi một method action_* ở server
  - Nói được FarmNet, FarmGate, FarmLink khác nhau thế nào trong cách dùng Odoo
sources:
  - services/farmnet/src/agreement/models/agreement.py
  - services/farmnet/src/agreement/views/agreement_views.xml
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
---

## Khởi động

```reveal
title: Đơn nội địa và xuyên biên giới nằm ở đâu?
Nội địa ở FarmNet, xuyên biên giới ở FarmGate; cả hai là Odoo 16 (`arch:system-map.md`).
```

```reveal
title: FarmNet ghi giải ngân. Ai chuyển tiền?
FarmLink, core banking: cũng Odoo nhưng tự viết.
```

## Hiểu

Bốn trong bảy scene S2 chạy trên Odoo.

```tree
title: Một màn hình Odoo, đọc từ trên xuống
Model | một bảng, ví dụ agreement của FarmNet
  Record | một dòng: một hợp đồng
    Field | một cột: khách, ngày ký
      Field trạng thái | Selection: key lưu DB, nhãn hiện màn hình
  Form | màn hình mở một record
    Nút trên form | gọi method action_* ở server
      Group | quyết ai thấy nút
    Chatter | lịch sử: ai đổi gì, lúc nào
```

### 1. Trạng thái có hai tên: key và nhãn

```states
title: Trạng thái hợp đồng khung (agreement.stage) của FarmNet
flow: new > draft > to_review > to_approval > reviewed > active > terminated
labels: new=New | draft=To Check | to_review=To Review | to_approval=To Approval | reviewed=Approved | active=Active | terminated=Terminated
notes: draft=Key draft, màn hình ghi To Check. | reviewed=Key reviewed, màn hình ghi Approved.
side: to_approval > exception = cần duyệt ngoại lệ | exception > reviewed | draft > cancelled = huỷ
```

Tìm "To Check" trong database ra 0 dòng; tìm `draft` mới thấy (`services/farmnet/src/agreement/models/agreement.py:737-753`).

> [!rule] Cả khoá học viết `key (Nhãn)`, ví dụ draft (To Check); nhãn trùng key thì chỉ viết key, ví dụ active.

| Cùng nhãn "Approved" | Key | Nguồn |
|---|---|---|
| Hợp đồng khung FarmNet | reviewed | `services/farmnet/src/agreement/models/agreement.py:744` |
| Phiếu chi FarmGate | done | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:261-275` |
| Duyệt đơn FarmGate | approved | `services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:967-980` |

> [!trap] "Đơn đã Approved" chưa đủ: hỏi lại model nào.

### 2. Nút là method; method kiểm luật

```seq
title: Bấm TO CHECK
actors: ui=Form | srv=Server Odoo
ui -> srv: action_to_check @ services/farmnet/src/agreement/views/agreement_views.xml:70
srv --> ui: SO chưa ở sale, PO chưa ở purchase: báo "chưa xác nhận" @ services/farmnet/src/agreement/models/agreement.py:883-908
srv --> ui: Qua được: ghi stage = draft, giao người kiểm @ services/farmnet/src/agreement/models/agreement.py:908-917
```

Bấm mà không được: đọc method, không đọc màn hình.

### 3. Group ẩn nút, không chặn

| Không thấy nút vì | Ví dụ | Nguồn |
|---|---|---|
| Không thuộc group trong `groups=` | Vẫn gọi qua API được; FarmGate kiểm ở server | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:19-30` |
| Sai trạng thái (`invisible`) | APPROVE chỉ hiện ở to_review, to_approval, exception | `services/farmnet/src/agreement/views/agreement_views.xml:100` |

### Ba ERP, ba cách dùng Odoo

| Hệ thống | Dựa trên gì | Hệ quả khi đọc |
|---|---|---|
| FarmNet | sale, purchase, stock, account chuẩn (`services/farmnet/src/farmnet_sale_order/__manifest__.py:23-29`) | Trạng thái chuẩn; thêm model như agreement (`services/farmnet/src/agreement/models/agreement.py:147`) |
| FarmGate | Model riêng `farmdigital_*`, chuẩn chỉ crm (`services/farmgate/salefarmgate/farmdigital_crm/__manifest__.py:13-17`) | Phiếu chi là `farmdigital_buy.payment`; tài liệu Odoo ít giúp |
| FarmLink | Tự viết; `farmlink_base` chỉ dựa base, auth_oauth (`services/farmlink/src/farmlink_base/__manifest__.py:17`) | Khoản vay, giải ngân là model riêng |
| Ai dùng Odoo UI | FarmNet, FarmLink: nghiệp vụ; FarmGate: chỉ quản trị (`arch:system-map.md`) | |

## Làm

| Hợp đồng khung trên FarmNet dev | Thấy gì |
|---|---|
| Bật chế độ developer | Thêm `?debug=1`, ví dụ `/web?debug=1`; không production |
| Thanh trạng thái | New · **To Check** · To Review · To Approval · Approved · Active |
| Nút góc trái trên | TO REVIEW, CANCELLED |
| Tooltip "Status" | Field: `stage` · Type: selection · key và nhãn |
| Chatter | "Status: New → To Check", tên người bấm, giờ |

```reveal
title: 1. Viết trạng thái hiện tại theo quy ước.
draft (To Check).
```

```reveal
title: 2. Đồng nghiệp vai khác không thấy TO REVIEW. Hai nguyên nhân?
Không thuộc group của nút (`services/farmnet/src/agreement/views/agreement_views.xml:72-75`), hoặc `invisible` không thoả.
```

## Kiểm tra

```quiz
? Màn hình ghi "Approved". stage lưu gì?
- approved, nhãn viết thường
+ reviewed, key có nhãn Approved
- Approved, đúng chữ màn hình
! Selection lưu key, hiện nhãn (`services/farmnet/src/agreement/models/agreement.py:744`).

? Bấm TO CHECK báo "chưa xác nhận". Lỗi từ đâu?
- Group: người dùng thiếu quyền
- Trình duyệt: form chưa lưu
+ action_to_check kiểm SO ở server
! Method kiểm SO, PO (`services/farmnet/src/agreement/models/agreement.py:890-894`).

? Nút có groups="farmdigital_access.group_payment_submit" bảo đảm gì?
+ Ngoài group không thấy nút; server kiểm thật
- Ngoài group không gọi được method
- Chỉ người trong group mở được form
! Nút ẩn vẫn gọi được qua RPC (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:19-30`).
```

## Đọc thêm

- `services/farmnet/src/agreement/models/agreement.py`: field `stage`, method `action_to_check`.
- `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py`: đầu file, vì sao ẩn nút không đủ.
- [Odoo 16: Developer mode](https://www.odoo.com/documentation/16.0/applications/general/developer_mode.html): cách bật chế độ developer.
