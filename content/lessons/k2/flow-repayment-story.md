---
id: flow-repayment-story
title: Khách trả nợ, quá hạn và thu hồi qua bốn hệ thống
level: theory
kind: flow
minutes: 12
roles: [all]
prereq: [flow-disbursement-story]
scene: repayment-system
summary: Đi theo một khoản trả từ tài khoản ảo qua FarmLink tới FarmNet, rồi xem tc-services tính quá hạn, FarmHub mở hồ sơ thu nợ và Connect báo khách; kèm bẫy ba định nghĩa DPD và cron không đặt múi giờ.
owner_team: farmnet-farmlink
verified: 2026-11-26
goals:
  - Kể được các trạng thái của một giao dịch thu ở FarmLink và bước nào làm dư nợ giảm
  - Chỉ ra hệ thống sở hữu DPD và giải thích vì sao FarmNet có thể lệch một ngày
  - Nói được khi nào hồ sơ thu nợ mở và ai thấy khoản quá hạn ở đâu
sources:
  - services/farmlink/docs/modules/bank.md
  - services/farmlink/src/farmlink_disbursement/models/bank.py
  - services/tc-services/internal/disbursement/domain/dpd.go
  - services/farmhub/internal/modules/collection/link_disbursements.go
---

## Làm

Mở file, tự trả lời trước.

| Bước | Hệ thống | File chính |
|---|---|---|
| Tiền vào tài khoản ảo | bank-service, FarmLink | `services/farmlink/docs/modules/bank.md:9-30` |
| Settle, post | FarmLink | `services/farmlink/src/farmlink_disbursement/models/bank.py:678-780` |
| Dư nợ, closed | FarmLink | `services/farmlink/src/farmlink_disbursement/models/disbursement.py:503-567` |
| Bản chép sang FarmNet | FarmNet | `services/farmnet/src/farmnet_event_bus/models/bank_transaction_event_handler.py:60-71` |
| DPD | tc-services | `services/tc-services/internal/disbursement/domain/dpd.go:98-108` |
| Hồ sơ thu nợ | FarmHub | `services/farmhub/internal/modules/collection/link_disbursements.go:433-480` |
| Khách xem công nợ | anchor-server | `services/anchor-server/internal/adapters/clients/grpc/tcgrpc/client.go:346-359` |

```reveal
title: 1. "Chuyển 400 triệu từ sáng, app vẫn nợ 1,025 tỷ." Vì sao chưa post?
Cron chỉ post khi đủ điều kiện, kể cả **có file đính kèm**; thiếu một điều là đứng ở settled (`services/farmlink/src/farmlink_disbursement/models/bank.py:748-780`).
```

```reveal
title: 2. Khoản approve, dư nợ 0, quá hạn 5 ngày. Vào bucket quá hạn?
Không: dư nợ ≤ 0 bị bỏ trước khi tính DPD (`services/tc-services/internal/disbursement/application/dpd_buckets.go:93-95`).
```

```reveal
title: 3. 06:30 ngày 11/4: FarmNet quá hạn 10 ngày, Connect 11. Vì sao?
FarmNet tính theo giờ người xem hoặc máy chủ, còn 10/4 UTC (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1668-1676`); tc-services tính theo `Asia/Ho_Chi_Minh`.
```

```reveal
title: 4. Đến hạn 31/3, hồ sơ thu nợ mở ngày nào?
Ngày 21/3: job lấy cả khoản đến hạn trong 10 ngày tới (`time.Now().AddDate(0, 0, 10)`).
```

## Kiểm tra

```quiz
? Chuyển 400 triệu, bước nào làm dư nợ 1,025 tỷ xuống 625 triệu?
- bank-service phát sự kiện tiền vào
- Người dùng settle giao dịch
+ Giao dịch được post, tay hoặc cron 3 phút
! Dư nợ trừ tiền thu đã post (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:503-522`).

? Ai sở hữu DPD giải ngân nội địa?
- FarmNet, giữ DR và ngày đến hạn
+ tc-services, theo lịch Việt Nam
- FarmLink, giữ dư nợ
- FarmHub, mở hồ sơ thu nợ
! Bên khác đọc từ tc-services (`services/tc-services/internal/disbursement/domain/dpd.go:98-108`).

? Cấu hình prod: FarmNet áp order.disbursement.settled?
- Có, áp ngay mọi sự kiện
- Có, khi DR đang disbursed
+ Không, cờ áp để false
! FARMNET_DISBURSEMENT_APPLY false, handler bỏ qua (`services/farmnet/.env.prod.example:125`); local bật.

? Trả nốt 625 triệu ngày 12/4. Hồ sơ đóng khi nào?
- Khi bank-service báo tiền vào
- Khi FarmLink sang closed
+ Lần chạy tiếp theo của job hằng ngày
! Chỉ `closeStaleCases` xét đóng (`services/farmhub/internal/modules/collection/link_disbursements.go:527-545`).
```

## Đọc thêm

- `services/farmlink/docs/modules/bank.md`: chống trùng sao kê, đọc trước khi sửa giao dịch.
- `services/tc-services/internal/disbursement/domain/dpd.go`: DPD và bucket nửa mở, cho kỳ vọng test.
- [Cờ đổi hành vi theo môi trường](#l-config-flags-per-environment): cờ áp sự kiện giải ngân.
