---
id: lab-reconcile-outstanding
title: Đối chiếu một khoản dư nợ qua bốn nơi
level: practice
kind: lab
minutes: 30
roles: [odoo, backend, data, qa]
prereq: [svc-farmlink-bank, lab-grpcurl, ref-erp-record-atlas]
recommended: [lab-odoo-data-checks]
summary: Trên stack e2e, lấy ba khoản giải ngân của một khách seed (hai dòng có sẵn, một dòng factoring bạn tự thêm), gọi ListCustomerDPDBuckets bằng grpcurl, rồi so với dòng FarmLink và dòng mart đã xuất sẵn. Kết quả là bảng bốn cột, mỗi chênh lệch được giải thích bằng một định nghĩa - factoring, trạng thái, múi giờ, độ trễ - chứ không bằng "hệ thống sai".
owner_team: farmnet-farmlink
verified: 2026-12-02
goals:
  - Đọc dư nợ của cùng một khoản giải ngân ở FarmNet, FarmLink, tc-services và warehouse, và nói mỗi nơi lấy số từ đâu
  - Gọi ListCustomerDPDBuckets với bucket tự định nghĩa và đọc được total, count, max DPD, undated
  - Giải thích từng chênh lệch bằng đúng một trong bốn định nghĩa, có dòng code làm chứng
  - Viết lại bảng đối chiếu thành một câu trả lời cho người hỏi "sao số không khớp"
sources:
  - services/tc-services/proto/disbursement/v1/disbursement.proto
  - services/tc-services/internal/disbursement/application/dpd_buckets.go
  - services/tc-services/internal/disbursement/repository/disbursement_repository.go
  - integration/seed/demo_org.go
  - services/farmlink/src/farmlink_disbursement/models/disbursement.py
  - dwh:models/l3_data_mart/business_logic/farmlink/b_farmlink_disbursement_customer.sql
---

| Dữ liệu | Ở đâu |
|---|---|
| FarmNet, tc-services | Postgres stack e2e |
| FarmLink, warehouse | Bảng giả lập đưa sẵn |

## Hiểu

```tour
title: Dư nợ của một khoản giải ngân qua bốn nơi
1. farmlink > farmnet : FarmLink tính outstanding @ services/farmlink/src/farmlink_disbursement/models/disbursement.py:485-490 :: repayment trừ paid trừ adjust, từ giao dịch đã posted.
2. farmnet > db : FarmNet lưu bản chép farmlink_outstanding @ services/farmnet/src/farmnet_sale_order/models/disbursement.py:1348 :: Chỉ áp khi FARMNET_DISBURSEMENT_APPLY bật.
3. db > tc-services : tc-services đọc thẳng, chia bucket DPD @ services/tc-services/internal/disbursement/application/dpd_buckets.go:14-35
4. farmlink > dwh : Warehouse dựng sổ mỗi 30 phút @ dwh:models/l3_data_mart/business_logic/farmlink/b_farmlink_disbursement_customer.sql:13-44 :: Sổ sống là status = 'active'.
```

| Định nghĩa | Khác nhau | Bằng chứng |
|---|---|---|
| Factoring | tc-services bỏ, warehouse giữ | `services/tc-services/internal/disbursement/application/dpd_buckets.go:26-29` |
| Trạng thái | tc-services `approve`, `disbursed`; warehouse `active` | `dwh:docs/metrics.md:51-62` |
| Múi giờ | DPD theo ngày Việt Nam | `services/tc-services/internal/disbursement/domain/dpd.go:101-110` |
| Độ trễ | Chờ sự kiện; warehouse 30 phút | `services/farmnet/src/farmnet_event_bus/models/disbursement_event_handler.py:193` |
| Khoá khách | UUID FarmLink, nối theo mã số thuế | `services/tc-services/internal/disbursement/repository/disbursement_repository.go:336-344` |
| Khoá khoản | `farmlink_ref` = `name` FarmLink | `services/farmlink/src/azure_integration/models/disbursement.py:31` |

## Làm

Khách seed D2: DR 700010 `disbursed` 300 triệu quá hạn 5 ngày; DR 800010 `paid` còn 77 triệu (`integration/seed/demo_org.go:1495-1503`); DR 790010 factoring 50 triệu do bạn thêm.

```lab
title: Bốn cột dư nợ cho khách D2
env: Stack e2e chạy, grpcurl trong runner ([lab grpcurl](#l-lab-grpcurl)), ở gốc `tc-api`
1. Vào runner, chạy lại seed
$ make e2e-shell
$ cd /workspace/integration && go test -count=1 -run TestE2E_GetSwitchableUsers_AdminSeesAllSeededUsers ./...
= ok github.com/Techcoop-vn/tc-api/integration
2. Thêm dòng factoring, gắn farmlink_ref (SQL bước 2)
$ psql "$E2E_DB_URL" -f /tmp/reconcile.sql
= UPDATE 1, UPDATE 1, INSERT 0 1
? Chưa có file: cat > /tmp/reconcile.sql, dán SQL, Ctrl-D.
3. Đọc cột FarmNet, lấy UUID khách
$ psql "$E2E_DB_URL" -c "SELECT sd.id, sd.state, sd.type, sd.due_date, sd.farmlink_outstanding, sd.farmlink_ref, m.uuid FROM public.sale_disbursement sd LEFT JOIN dataservice.farmlink_customer_farmnet_customer_mappings m ON m.farmnet_id = sd.customer_id WHERE sd.customer_id = 300010 ORDER BY sd.id"
= Ba dòng 700010, 790010, 800010 cùng một uuid; ghi uuid lại
4. Gọi bằng id FarmNet thay UUID
$ /tmp/bin/grpcurl -plaintext -d '{"filter":{"customer_ids":["300010"]},"buckets":[{"key":"all"}]}' tc-services:50051 disbursement.v1.DisbursementService/ListCustomerDPDBuckets
= Code: InvalidArgument, Message: customer_ids contains invalid UUID: 300010
5. Gọi đúng, ba bucket
$ /tmp/bin/grpcurl -plaintext -d '{"filter":{"customer_ids":["<uuid>"]},"buckets":[{"key":"current","to":1},{"key":"dpd_1_30","from":1,"to":31},{"key":"dpd_31_plus","from":31}]}' tc-services:50051 disbursement.v1.DisbursementService/ListCustomerDPDBuckets
= Một summary; totalOutstanding 300000000 (grpcurl có thể in 3e+08); bucket dpd_1_30 có count 1, maxDpdDays 5; hai bucket kia không có số
? maxDpdDays 6: gọi sau 17:00 UTC; đó là định nghĩa múi giờ.
6. Gọi lại, thêm trạng thái paid
$ /tmp/bin/grpcurl -plaintext -d '{"filter":{"customer_ids":["<uuid>"],"payment_statuses":["DISBURSEMENT_RECORD_PAYMENT_STATUS_DISBURSED","DISBURSEMENT_RECORD_PAYMENT_STATUS_PAID"]},"buckets":[{"key":"current","to":1},{"key":"dpd_1_30","from":1,"to":31},{"key":"dpd_31_plus","from":31}]}' tc-services:50051 disbursement.v1.DisbursementService/ListCustomerDPDBuckets
= totalOutstanding 377000000; dpd_1_30 count 2, maxDpdDays 7; dòng factoring vẫn không có
7. Điền bảng bốn cột từ hai bảng xuất sẵn, so đáp án
= Mỗi ô lệch có đúng một định nghĩa giải thích
```


| Nguồn | |
|---|---|
| `make e2e-shell` | `tc-api:Makefile:252-253` |
| RPC và field | `services/tc-services/proto/disbursement/v1/disbursement.proto:223-271` |
| Bảng stub | `integration/e2e/farmhub/compose/init-farmnet-stubs.sql:17-50` |

```sql
-- SQL bước 2
UPDATE public.sale_disbursement SET farmlink_ref = 'FL-LAB-A' WHERE id = 700010;
UPDATE public.sale_disbursement SET farmlink_ref = 'FL-LAB-B' WHERE id = 800010;
INSERT INTO public.sale_disbursement
    (id, customer_id, name, state, type, due_date, disbursement_date,
     farmlink_outstanding, disbursement_amount, customer_currency, farmlink_ref)
VALUES (790010, 300010, 'DIS-790010', 'disbursed', 'factoring', CURRENT_DATE - 3, CURRENT_DATE,
        50000000, 50000000, 'VND', 'FL-LAB-C')
ON CONFLICT (id) DO UPDATE SET
    state = EXCLUDED.state, type = EXCLUDED.type,
    farmlink_outstanding = EXCLUDED.farmlink_outstanding, farmlink_ref = EXCLUDED.farmlink_ref;
```


FarmLink giả lập, xuất 10:00; khách trả 20.000.000 cho FL-LAB-A lúc 09:50:

| name | type | status | outstanding |
|---|---|---|---|
| FL-LAB-A | trading | active | 280.000.000 |
| FL-LAB-B | trading | closed | 0 |
| FL-LAB-C | factor | active | 50.000.000 |

Warehouse giả lập, dựng 09:30:

| name | type | status | outstanding |
|---|---|---|---|
| FL-LAB-A | trading | active | 300.000.000 |
| FL-LAB-B | trading | closed | 0 |
| FL-LAB-C | factor | active | 50.000.000 |

| Điền (triệu) | FarmNet | FarmLink | tc-services | Warehouse | Vì sao lệch |
|---|---|---|---|---|---|
| 700010 / A | ? | ? | ? | ? | ? |
| 800010 / B | ? | ? | ? | ? | ? |
| 790010 / C | ? | ? | ? | ? | ? |
| Tổng D2 | ? | ? | ? | ? | |

```reveal
title: Đáp án
| Khoản | FarmNet | FarmLink | tc-services | Warehouse | Vì sao |
|---|---|---|---|---|---|
| 700010 / A | 300 | 280 | 300, DPD 5 | 300 | Độ trễ |
| 800010 / B | 77 | 0 | không tính | 0 | Trạng thái |
| 790010 / C | 50 | 50 | không tính | 50 | Factoring |
| Tổng D2 | 427 | 330 | 300 | 350 | |

FarmLink là sổ gốc; lệch 20 triệu ở A là khoản trả 09:50 chưa tới FarmNet và warehouse.
```

```check
title: Xong lab khi
- [ ] Có output bước 3, 4, 5, 6
- [ ] Bảng bốn cột đủ, mỗi ô lệch có một định nghĩa
```

## Kiểm tra

```quiz
? DR factoring 50 triệu đang disbursed. Bucket DPD tính bao nhiêu?
- 50 triệu, vì không có exclude_kinds
+ 0, tc-services luôn bỏ factoring
- 50 triệu trong undated
! Application luôn thêm `factoring` vào `ExcludeTypes` (`services/tc-services/internal/disbursement/application/dpd_buckets.go:26-29`).

? Gọi với customer_ids là id FarmNet?
- Danh sách rỗng
- Handler tự đổi sang UUID
+ InvalidArgument ở handler
! Handler parse từng id thành UUID (`services/tc-services/internal/disbursement/ports/grpc/handler.go:292-298`).

? 23:30 giờ Việt Nam, DR đến hạn hôm qua. DPD bao nhiêu?
- 0, chưa đủ 24 giờ từ hạn
+ 1, hiệu hai ngày Việt Nam
- 2, vì server chạy giờ UTC
! Trừ theo ngày Asia/Ho_Chi_Minh, không theo giờ (`services/tc-services/internal/disbursement/domain/dpd.go:101-110`).

? Trả 20 triệu lúc 09:50, 10:00 tc-services vẫn số cũ. Kiểm đâu trước?
- Bảng sổ dư nợ warehouse
- Cache dư nợ của FarmHub
+ Bản chép dư nợ ở FarmNet
! tc-services đọc `sd.farmlink_outstanding` (`services/tc-services/internal/disbursement/repository/disbursement_repository.go:22-29`).
```

## Đọc thêm

- `dwh:docs/metrics.md`: Outstanding, bốn bảng đo bốn thứ.
- `services/tc-services/internal/disbursement/application/dpd_buckets.go`: luật bucket.
