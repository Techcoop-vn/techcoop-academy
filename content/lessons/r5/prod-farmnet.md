---
id: prod-farmnet
title: FarmNet như một sản phẩm
level: theory
kind: concept
minutes: 7
roles: [pm, qa]
prereq: [flow-repayment-story]
summary: Ai làm việc trên FarmNet qua giao diện Odoo, mỗi ứng dụng xoay quanh bản ghi nào, chuỗi duyệt hợp đồng và khoản giải ngân với vai của từng bước, FarmLink lo tiền đi tiền về, những hành vi người dùng cảm thấy lạ và nguyên nhân, cùng các câu hỏi sản phẩm còn mở.
owner_team: farmnet-farmlink
verified: 2026-12-14
goals:
  - Nói được BO, Credit Ops, OM, AM, Treasury làm việc ở ứng dụng nào của FarmNet và bấm nút nào
  - Đọc giai đoạn của một hợp đồng và nói đang chờ ai
  - Giải thích bốn phàn nàn thường gặp của người dùng FarmNet bằng nguyên nhân trong hệ thống
sources:
  - services/farmnet/src/agreement/models/agreement.py
  - services/farmnet/src/farmnet_sale_order/views/disbursement_views.xml
  - services/farmnet/src/farmnet_user_role/data/farmnet_role.xml
  - services/farmnet/docs/conventions.md
  - arch:services/farmnet.md
---

## Khởi động

Hai câu từ bài [Khách trả nợ](#l-flow-repayment-story).

```reveal
title: Khách chuyển tiền vào tài khoản ảo. Hệ thống nào ghi giao dịch đầu tiên?
FarmLink; dư nợ trên FarmNet là bản chép từ FarmLink.
```

```reveal
title: Khoản giải ngân của đơn nội địa: bản ghi ở đâu, tiền chạy ở đâu?
Bản ghi ở FarmNet, gắn với đơn; tiền và dư nợ ở FarmLink (`arch:system-map.md:67`).
```

## Hiểu

FarmNet là ERP mua bán nông sản nội địa trên Odoo.

```map
focus: ops, am, odoo-ui, farmnet, farmlink, farmhub, bank-service
caption: Vận hành làm trong Odoo của FarmNet; AM duyệt một phần từ FarmHub; tiền qua FarmLink và bank-service.
```

| Mặt | Dùng cho |
|---|---|
| FarmNet (`arch:services/farmnet.md`) | Chủ đơn nội địa; giao diện Odoo hằng ngày |
| Web app `/v2` (`services/farmnet/frontend/README.md:3-5`) | Chỉ quản trị, dữ liệu gốc; khi cờ bật |
| FarmLink (`arch:system-map.md:67`) | Ngân hàng lõi, cũng là Odoo |

### Menu ứng dụng

| Ứng dụng | Dùng cho |
|---|---|
| Agreements (`services/farmnet/src/agreement/views/menus.xml:4`) | Hợp đồng, chuỗi duyệt chính |
| Disbursements (`services/farmnet/src/farmnet_sale_order/views/disbursement_menus.xml:4`) | Khoản giải ngân (DR) |
| Payment Request (`services/farmnet/src/farmnet_payment_request/views/payment_request_menus.xml:5`) | Đề nghị chi khác giải ngân |
| Treasury (`services/farmnet/src/farmnet_treasury/views/menu.xml:3`) | Lệnh chi, nút LẬP LỆNH |
| Repayment (`services/farmnet/src/farmnet_bank_transaction/views/bank_transaction.xml:349`) | Giao dịch chép từ FarmLink |
| Fulfillment (`services/farmnet/src/farmnet_fulfillment/views/menu.xml:4-10`) | Giao hàng, cặp hoá đơn |
| Planning (`services/farmnet/src/farmnet_planning/views/planning_customer.xml:213`) | Kế hoạch khách, màu duyệt |
| Monitoring (`services/farmnet/src/farmnet_report/report/repayment_monitoring_views.xml:10`) | Theo dõi trả nợ |

### Ai dùng (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml`)

| Người | Vai | Làm gì |
|---|---|---|
| BO (Biz Ops) | "09. Biz Ops" (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:253`) | Tạo SO, PO, hợp đồng, DR |
| Credit Ops (CO) | "10. Credit Ops" (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:314`) | Kiểm ở To Check |
| OM (Ops Manager) | "10.5. Operations Manager" (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:378`) | Duyệt To Review; quyết đóng đơn |
| AM | "12. Account Manager" (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:516`) | Duyệt To Approval, Odoo hoặc FarmHub |
| Treasury | "04. Treasury" (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:122`) | Lập lệnh chi tiền |
| Kế toán | "14. Accounting" (`services/farmnet/src/farmnet_user_role/data/farmnet_role.xml:614`) | Hoá đơn, sổ |
| OM = FinOps (`services/farmnet/docs/conventions.md:133-139`) | Ô OM tên `fin_ops` | FarmGate có ghế FinOps riêng |

### Chuỗi duyệt hợp đồng

```states
title: Giai đoạn hợp đồng (services/farmnet/src/agreement/models/agreement.py:737-756)
flow: new > draft > to_review > to_approval > reviewed > active
labels: new=New | draft=To Check | to_review=To Review | to_approval=To Approval | exception=Exception Approval | reviewed=Approved | active=Active | cancelled=Cancelled | terminated=Terminated
notes: draft=BO gửi kiểm; thiếu người duyệt thì báo "Bạn chưa điền thông tin người phê duyệt". CO kiểm rồi đẩy tiếp. | to_review=OM duyệt. | to_approval=AM duyệt, trong Odoo hoặc trên FarmHub. | reviewed=BO đính kèm hợp đồng đã ký. | active=Bản ký được chấp nhận.
side: to_approval > exception = cần duyệt ngoại lệ | exception > reviewed | to_review > cancelled = huỷ | active > terminated
```

| Luật | Chi tiết |
|---|---|
| Ghế duyệt (`services/farmnet/src/agreement/constants.py:26-35`) | OM ở To Review, AM ở To Approval |
| Song song (`services/farmnet/src/agreement/models/agreement.py:1009-1017`) | Cùng giai đoạn giao cùng lúc |
| Màu kế hoạch (`services/farmnet/src/farmnet_planning/models/agreement.py:635-650`) | Mở từng nấc, xanh lên đỏ |
| Đi tắt (`services/farmnet/src/agreement/models/agreement.py:976-979`) | Nguyên tắc, chuyển nợ, factoring, trả hàng |

### Khoản giải ngân và FarmLink

```states
title: Khoản giải ngân (services/farmnet/src/farmnet_sale_order/constants.py:9-20)
flow: draft > to_check > confirmed > approve > disbursed > paid
labels: draft=Draft | to_check=To check | confirmed=Confirmed | approve=Approved | disbursed=Disbursed | paid=Paid | refused=Refused | cancel=Cancel
notes: to_check=BO bấm TO CHECK. | confirmed=Người có quyền bấm CONFIRM; từ đây FarmLink sở hữu khoản. | approve=Thường do FarmLink ghi về. | disbursed=Tiền đã ra khỏi ngân hàng. | paid=Khách trả hết; FarmLink báo về.
side: confirmed > refused = từ chối | to_check > cancel = huỷ có lý do
```

```seq
title: Tiền đi, tiền về qua FarmLink (arch:system-map.md:67)
actors: net=FarmNet | link=FarmLink | bank=bank-service
net -> link: DR đã CONFIRM
link -> bank: Treasury chi từ ngân hàng
bank --> link: Giao dịch về FarmLink
bank -> link: Khách trả vào tài khoản ảo
note link: Phân bổ, giảm dư nợ
link -> net: Báo trạng thái và dư nợ
```

### Người dùng cảm thấy gì

| Người dùng thấy | Vì sao |
|---|---|
| AM duyệt trên FarmHub, SO không đổi | API duyệt hợp đồng gắn đơn (`services/farmnet/src/agreement/controllers/sale_order.py:164-181`) |
| DR tự Approved sau vài phút | Job FarmLink mỗi 2 phút (`services/farmlink/src/farmlink_disbursement/data/ir_cron.xml:25-33`) |
| Một người vừa TO CHECK vừa CONFIRM | Không so người gửi kiểm (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1068`) |
| Lưu giá trị cũ, không "đẩy lại" | Cùng giá trị không phát sự kiện (`services/farmnet/docs/domain/dr.md:90-94`) |
| Thông báo công nợ in tài khoản cũ | DR giữ tài khoản cũ (`services/farmnet/docs/domain/tbcn.md:66-77`) |
| Hướng dẫn có ô, production không | Production có thể chạy bản cũ hơn (`services/farmnet/docs/domain/dr.md:47-49`) |

> [!trap] "DR kẹt ở Approved" sau CONFIRM thường nằm ở FarmLink hoặc đường đồng bộ.

### Câu hỏi sản phẩm còn mở

| Câu hỏi | Vì sao chưa rõ |
|---|---|
| Chặn một người gửi kiểm và xác nhận? | Code chưa kiểm; FarmGate có sau cờ |
| "Chờ duyệt" của FarmLink còn nghĩa? | Job 2 phút bỏ qua (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:575-588`) |
| `/v2` sẽ thay màn nào? | README chỉ nói quản trị, dữ liệu gốc |
| Đọc DPD ở đâu? | FarmNet, FarmHub, Connect do nơi khác nhau tính |

## Làm

### Bài 1: hợp đồng đang chờ ai

| # | Tình huống |
|---|---|
| 1 | Gửi kiểm, báo "Bạn chưa điền thông tin người phê duyệt" |
| 2 | To Review đã ba ngày |
| 3 | AM đã duyệt, hiện Exception Approval |
| 4 | Approved nhưng chưa Active |

```reveal
title: Xem đáp án
1. Vẫn New: thiếu OM, AM hoặc SO chưa xác nhận. 2. Chờ OM. 3. Duyệt ngoại lệ do màu kế hoạch. 4. Chờ BO đính kèm bản ký.
```

### Bài 2: từ phàn nàn tới nguyên nhân

Đối chiếu bảng "Người dùng cảm thấy gì": hệ thống nào sở hữu, lỗi hay hành vi đã biết?

| # | Phàn nàn |
|---|---|
| 1 | "DR tự nhảy sang Approved, mình đâu có bấm." |
| 2 | "Duyệt trên FarmHub rồi mà SO chưa đổi." |
| 3 | "Thông báo công nợ in sai số tài khoản." |

## Kiểm tra

```quiz
? Hợp đồng ở To Review. Ai duyệt tiếp?
- AM, từ FarmHub hoặc Odoo
+ OM của khách hoặc người dự phòng
- Credit Ops, người kiểm hợp đồng
! Xem `services/farmnet/src/agreement/constants.py:32-35`.

? AM bấm Duyệt trên FarmHub. Trên FarmNet cái gì đổi?
+ Dòng duyệt AM trên hợp đồng
- SO sang Sales Order
- DR của đơn sang Confirmed
! SO không đổi (`services/farmnet/src/agreement/controllers/sale_order.py:164-181`).

? "FinOps của khách chưa duyệt": trong FarmNet là ai?
- Người phòng tài chính, khác OM
- Treasury lập lệnh chi
+ OM của khách, ô `fin_ops`
! Xem `services/farmnet/docs/conventions.md:133-139`.

? DR sang Approved vài phút sau CONFIRM, không ai bấm. Là gì?
- Lỗi phân quyền, có người bấm hộ
+ Hành vi đã biết: job FarmLink
- Lỗi đồng bộ, FarmNet tự duyệt
! Job "[Disbursement] Approve New Disbursements" chạy mỗi 2 phút.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `services/farmnet/src/agreement/models/agreement.py` | Docstring: mọi giai đoạn |
| `services/farmnet/docs/domain/dr.md` | DR sau CONFIRM |
