---
id: svc-farmlink-bank
title: "FarmLink và bank-service: core banking"
level: theory
kind: concept
minutes: 15
roles: [odoo, backend, devops, qa, data]
prereq: [svc-tc-services, flow-repayment-story]
summary: FarmLink là core banking giữ khoản vay, tài khoản ảo và thực thi chi, thu; bank-service là cổng ngân hàng bên dưới nó. Vòng đời khoản giải ngân và giao dịch ngân hàng, cách FarmLink đồng bộ với FarmNet, và một lab chạy bộ test ngân hàng DEMO của bank-service.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Vẽ ba tầng FarmNet, FarmLink, bank-service và nói tầng nào ghi đơn, tầng nào thực thi, tầng nào nói chuyện với ngân hàng
  - Kể trạng thái của khoản giải ngân và giao dịch ngân hàng ở FarmLink, và bước nào làm dư nợ giảm
  - Chỉ ra hai chiều đồng bộ FarmNet và FarmLink (sự kiện vào, XML-RPC và sự kiện ra) và file code của mỗi chiều
  - Chạy bộ test conformance của ngân hàng DEMO và đọc một ca để đoán mã trả lời
sources:
  - arch:services/farmlink.md
  - arch:services/bank-service.md
  - arch:principles.md
  - services/bank-service/CLAUDE.md
  - services/farmlink/src/farmlink_disbursement/models/disbursement.py
---

## Khởi động

```reveal
title: Bước nào ở FarmLink làm dư nợ giảm?
Post giao dịch ngân hàng: FarmLink gọi `_update()`, dư nợ về 0 thì closed ([Khách trả nợ](#l-flow-repayment-story)).
```

```reveal
title: Ai sở hữu chấm điểm tín dụng?
tc-services, không dự phòng ở đâu khác (`arch:system-map.md:68`).
```

## Hiểu

```layers
title: Tiền nội địa đi qua ba tầng
Ghi đơn :: FarmNet ~ DR, đề nghị thanh toán
Core banking :: FarmLink ~ tín dụng, khoản giải ngân, tài khoản ảo, chi và thu
Cổng ngân hàng :: bank-service ~ webhook, sao kê, SFTP, đối soát | bank-dashboard ~ UI quản trị
Bên ngoài :: Ngân hàng ~ VPBank, VietinBank, MB, VCB, BIDV
```

> [!rule] Nguyên tắc 12: ghi ở chủ đơn, chuyển tiền chỉ ở FarmLink (`arch:principles.md:41-44`); FarmGate chưa theo (`arch:system-map.md:170-172`).

### 1. Bản ghi và vòng đời ở FarmLink

| Bản ghi | Trạng thái | Nguồn |
|---|---|---|
| Hồ sơ tín dụng | new, returned, pending_approval (Check), first_underwriting, second_underwriting, active, rejected | `services/farmlink/src/farmlink_credit/models/credit.py:66-77` |
| Khoản giải ngân | new, pending, active, overdue, canceled, closed | `services/farmlink/src/farmlink_disbursement/models/disbursement.py:126-140` |
| Giao dịch ngân hàng | new, settled, posted, canceled | `services/farmlink/src/farmlink_disbursement/models/bank.py:135-140` |
| Đề nghị thanh toán | new, pending, active, cancel, close | `services/farmlink/src/farmlink_payment_request/constants.py:3-22` |

```states
title: farmlink_disbursement.disbursement.status
flow: new > active > closed
labels: new=New | active=Active | closed=Closed
notes: new=Tạo khi nhận DR confirmed. | active=Cron mỗi 2 phút đổi mọi new sang active. | closed=Dư nợ về 0, loại chi trước phải chi đủ.
side: active > overdue = đổi tay | active > canceled = FarmNet huỷ khi chưa chi
```

| Khác điều hay nghĩ | Code |
|---|---|
| pending không dùng; cron ghi active | `services/farmlink/src/farmlink_disbursement/models/disbursement.py:575-586` |
| overdue chỉ đổi tay | `services/farmlink/docs/modules/disbursement.md:117` |
| FarmLink vẫn tự chấm điểm | `services/farmlink/src/farmlink_customer/models/customer.py:108-111` |

> [!trap] Chấm điểm FarmLink lệch bản đồ, chưa là known deviation: hỏi trước khi sửa hạn mức.

### 2. Đồng bộ hai chiều với FarmNet

```seq
title: DR giữa FarmNet và FarmLink
actors: fn=FarmNet | fl=FarmLink
fn ->> fl: order.disbursement.updated @ services/farmlink/src/azure_integration/models/disbursement_event_handler.py:22-42 :: Khi DR vào confirmed; tạo hoặc cập nhật khoản.
fl -> fn: XML-RPC write sale.disbursement @ services/farmlink/src/farmnet/models/integration.py:385-470 :: active → approve/disbursed, closed → paid, canceled → refused, kèm farmlink_outstanding.
fl ->> fn: order.disbursement.settled @ services/farmlink/src/azure_integration/models/disbursement.py :: Chỉ áp khi FARMNET_DISBURSEMENT_APPLY bật.
fl ->> fn: bank.transaction.updated @ services/farmnet/src/farmnet_event_bus/models/bank_transaction_event_handler.py
fn -> fl: JSON-RPC: tài khoản ảo, giao dịch @ services/farmnet/src/farmlink_res_partner/models/farmlink_integration.py:97-103
```

### 3. bank-service: cổng duy nhất ra ngân hàng

Gateway Go, schema `gateway`, cho MB, VPB, VTB và ngân hàng `demo` (`services/bank-service/CLAUDE.md:3`); chỉ FarmLink được gọi (`arch:services/bank-service.md:7-8`).

```map
focus: farmlink, bank-service, banks, bank-dashboard, service-bus, farmnet
caption: FarmLink gọi bank-service qua HTTP; bank-service nói với ngân hàng, phát sự kiện lên Service Bus.
```

| Việc | Cách làm | Code |
|---|---|---|
| Tiền vào | Webhook, xác thực chữ ký | `services/bank-service/internal/adapters/banks/vpb/notification.go:21` |
| Báo FarmLink | `bank.movement.recorded`, `bank.va_payment.received` | `services/bank-service/internal/core/services/events.go:17-23` |
| Ghi sổ | Vào tài khoản ảo thành `payment` | `services/farmlink/docs/modules/bank.md:23-24` |
| Đối soát | SFTP cuối ngày, VietinBank 07:00 | `services/bank-service/docs/vtb-settlement.md:3` |
| Cấp tài khoản ảo | Gateway tự cấp số | `services/bank-service/internal/adapters/http/vaapi.go:191-195` |

> [!trap] Với MB, mã trả lời `01` làm ngân hàng hoàn tiền cho người trả (`services/bank-service/CLAUDE.md:30-32`).

| Chưa khớp "chỉ FarmLink gọi" | Nguồn |
|---|---|
| Mẫu cấu hình khai nguồn `farmnet` | `services/bank-service/config/gateway.example.yml:84-87` |
| bank-service gọi ngược FarmLink | `services/bank-service/internal/adapters/farmlink/ledger.go:48` |
| Nguồn gọi ở production | Chưa xác minh |

## Làm

```lab
title: Chạy bộ test ngân hàng DEMO của bank-service
env: Đã clone `tc-api`, có Go; không cần secret hay database (`services/bank-service/internal/tests/dbrole/dbrole_test.go:35`)
1. Chạy test bank-service từ gốc monorepo
$ make test TARGET=bank-service
= Một dòng ==> Testing cho bank-service, rồi mỗi package in ok; test cần Postgres tự bỏ qua, không làm đỏ
? Lỗi phiên bản Go: so `go version` với services/bank-service/go.mod.
2. Đọc một ca conformance của DEMO
$ cat services/bank-service/internal/adapters/banks/demo/testdata/conformance/notification/valid_credit/case.json
= Thấy request POST /webhook/demo, khối decode và danh sách replies theo từng ack
3. Chạy ngân hàng giả
$ cd services/bank-service && make fakebank
= Ngân hàng giả DEMO nghe ở 127.0.0.1:9090 (mặc định ADDR trong Makefile); Ctrl+C để dừng
```


| Nguồn | |
|---|---|
| Lệnh | `services/bank-service/README.md:18`, `:24`, `services/bank-service/Makefile:19`, `:54` |
| Chạy các ca | `services/bank-service/internal/adapters/banks/demo/demo_test.go:95` |

```reveal
title: 1. valid_credit: mã cho accepted và duplicate?
accepted `00`, duplicate `01`, cả hai HTTP 200, để ngân hàng gửi lại không ghi hai lần.
```

```reveal
title: 2. Movement không gắn tài khoản ảo: FarmLink nhận gì?
Chỉ `bank.movement.recorded` (`services/bank-service/internal/core/services/events.go:17-23`).
```

```reveal
title: 3. Team khác xin API key gọi thẳng bank-service?
Không; đi qua FarmLink (`arch:services/bank-service.md:7-8`).
```

## Kiểm tra

```quiz
? Khoản giải ngân new sang active nhờ gì?
- Người duyệt bấm ở pending
+ Cron mỗi 2 phút
- FarmNet ghi approve vào DR
! `_cron_approve` ghi active cho mọi new (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:575-586`).

? Khoản chuyển closed khi nào?
- Người vận hành đóng tay
- Ngân hàng báo va_payment
+ Post giao dịch, dư nợ về 0
! Post gọi `_update()` (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:558-567`).

? FarmLink báo trạng thái DR về FarmNet thế nào?
+ XML-RPC write lên sale.disbursement
- FarmNet đọc database FarmLink
- tc-services gọi gRPC sang FarmNet
! Write-back ở `services/farmlink/src/farmnet/models/integration.py:385-470`.

? FarmGate tự gọi VPBank để chi tiền?
- Đúng, FarmGate sở hữu đơn
- Đúng, nếu dùng adapter VPB
+ Sai, chuyển tiền là việc FarmLink
! Đó là known deviation 2 (`arch:principles.md:41-44`).
```

## Đọc thêm

- `services/bank-service/CLAUDE.md`: trước khi sửa bank-service.
- `services/farmlink/docs/modules/bank.md`: sự kiện ngân hàng thành giao dịch.
