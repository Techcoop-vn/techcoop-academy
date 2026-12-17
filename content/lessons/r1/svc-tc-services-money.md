---
id: svc-tc-services-money
title: "tc-services (3): các domain tiền"
level: theory
kind: concept
minutes: 15
roles: [backend, odoo, data, qa]
prereq: [svc-tc-services, flow-repayment-story, numbers-story]
summary: Bốn domain tc-services giữ con số tiền và rủi ro - disbursement (DPD và bucket), orderrisk (chấm màu worst-wins, policy có phiên bản, khoá, fail closed), scoring (tier) và collectioncase - cùng bẫy múi giờ và bẫy float64.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Tính DPD và bucket của một khoản cho trước theo đúng luật của dpd.go, kể cả quanh nửa đêm giờ Việt Nam
  - Nói được ba chỗ đang định nghĩa số ngày quá hạn khác nhau và chỗ nào là nguồn
  - Giải thích worst-wins, policy có phiên bản, sự kiện khoá và fail closed của orderrisk bằng một ví dụ
  - Viết một table test cho mốc 16:59 và 17:01 UTC và so tổng tiền có dung sai
sources:
  - services/tc-services/internal/disbursement/domain/dpd.go
  - services/tc-services/internal/disbursement/application/dpd_buckets.go
  - services/tc-services/internal/orderrisk/domain/risk_level.go
  - services/tc-services/internal/scoring/domain/tier.go
---

## Khởi động

```reveal
title: Khoản quá hạn đúng 30 ngày có nằm trong PAR30?
Không: PAR30 chỉ gồm khoản quá hạn **trên** 30 ngày ([Một con số, năm nghĩa](#l-numbers-story)).
```

```reveal
title: FarmNet nói quá hạn 10 ngày, Connect nói 11. Ai sở hữu con số?
tc-services, tính theo lịch Việt Nam ([bài trả nợ](#l-flow-repayment-story), bước "Lệch 1 ngày").
```

## Hiểu

Bài trả lời: tc-services tính số ngày quá hạn, màu rủi ro và tiền theo luật nào.

```tree
title: Các domain tiền và rủi ro trong tc-services
tc-services | services/tc-services/internal
  disbursement | DPD, bucket dư nợ
    domain/dpd.go | luật DPD, bucket
    application/dpd_buckets.go | lọc, bỏ factoring, cộng dư nợ
  orderrisk | chấm màu đơn trước duyệt
    domain | worst-wins, policy, snapshot; không I/O
    application | chọn policy, khoá, mở khoá
  scoring | điểm khách, tier, ghi đè tier
  collectioncase | hồ sơ thu nợ
```

| Domain | Giữ | Ai gọi |
|---|---|---|
| disbursement | Quá hạn, bucket | FarmHub (`services/farmhub/internal/modules/payment/dpd.go`), anchor-server cho Connect |
| orderrisk | Bốn màu | FarmNet (`services/farmnet/src/grpc/adapters/orderrisk_adapter.py`), FarmGate (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py`) |
| scoring | Hạng khách | FarmHub, FarmGate |
| collectioncase | Hồ sơ thu nợ | Job thu nợ hằng ngày của FarmHub |

### 1. DPD và bucket

```facts
title: DPD = hôm nay − ngày đến hạn, cả hai theo lịch Asia/Ho_Chi_Minh
17:00 UTC :: nửa đêm giờ Việt Nam
+ DPD > 0 :: quá hạn; âm là chưa tới hạn
! [From, To) :: bucket gồm From, không gồm To
```

| Luật `ListCustomerDPDBuckets` | Code |
|---|---|
| Thiếu dữ liệu múi giờ: UTC+7 cố định | `services/tc-services/internal/disbursement/domain/dpd.go:16-22` |
| Bên gọi tự định nghĩa bucket | `services/tc-services/proto/disbursement/v1/disbursement.proto:224-237` |
| Thiếu `From`/`To`: không chặn | `services/tc-services/internal/disbursement/domain/dpd.go:55-61` |
| Bucket liền nhau; khoản ngoài bị bỏ, không lỗi | `services/tc-services/internal/disbursement/domain/dpd.go:121-160` |
| Chỉ DR `approve`, `disbursed` | `services/tc-services/internal/disbursement/domain/dpd.go:10-12` |
| Dư nợ dương; không hạn vào `UndatedCount` | `services/tc-services/internal/disbursement/application/dpd_buckets.go:90-104` |
| **Factoring luôn bị loại** | `services/tc-services/internal/disbursement/application/dpd_buckets.go:26-29` |

Ví dụ ngày 8/7 giờ Việt Nam (bucket từ `services/tc-services/internal/disbursement/application/dpd_buckets_test.go:14-21`):

| Khoản | Hạn | Trạng thái | Dư nợ (tr) | DPD | Bucket |
|---|---|---|---|---|---|
| A | 18/7 | disbursed | 100 | −10 | due_soon (-∞, 1) |
| B | 1/7 | disbursed | 50 | 7 | 1-10 [1, 11) |
| C | 27/6 | approve | 30 | 11 | overdue_11p [11, +∞) |
| D | 1/7 | disbursed, factoring | 40 | 7 | bị loại |
| E | 1/7 | disbursed | 0 | | bỏ, đã trả hết |
| **Tổng** | | | **180** | | |

Ba định nghĩa quá hạn chạy cùng lúc; nguồn là tc-services.

| Chỗ tính | Lấy ngày theo | Code |
|---|---|---|
| FarmNet `disbursement_overdue_days`, chỉ `disbursed` | ngày người xem | `services/farmnet/src/farmnet_sale_order/models/disbursement.py:1660-1676` |
| tc-services `DPD()` | lịch Việt Nam, từ hôm nay | `services/tc-services/internal/disbursement/domain/dpd.go:98-100` |
| tc-services cột SQL `Aging` | đóng băng ở ngày trả cuối | `services/tc-services/internal/disbursement/repository/disbursement_repository.go:18-30` |

### 2. orderrisk, scoring, collectioncase

| Ý | Luật | Code |
|---|---|---|
| **Worst-wins** | Lấy màu xấu nhất: `green < yellow < orange < red` | `services/tc-services/internal/orderrisk/domain/spec.go:37-48` |
| **Fail closed** | Không màu hợp lệ: `red`; không policy: lỗi | `services/tc-services/internal/orderrisk/domain/risk_level.go:30-43`, `services/tc-services/internal/orderrisk/application/classify_orders.go:79-111` |
| **Policy có phiên bản** | FarmNet theo ngày, FarmGate theo giây công bố | `services/tc-services/internal/orderrisk/domain/policy.go:108-113` |
| **Sự kiện khoá** | Gửi duyệt ghi snapshot; đổi policy thì từ chối | `services/tc-services/internal/orderrisk/infrastructure/repository/lock_event_repository.go:15`, `services/tc-services/internal/orderrisk/application/order_classification_lock_service.go:44-75` |
| FarmGate, cờ kéo kết quả bật | Lỗi gọi chặn thao tác, không tự chấm | `services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:18-29` |
| **Scoring** | Chưa có điểm: không tier; `B100`, `VIP MANUFACTURING` chỉ ghi đè tay | `services/tc-services/internal/scoring/domain/tier.go:15-22`, `services/tc-services/internal/scoring/domain/tier.go:100-131` |
| **Collectioncase** | `active`/`closed`; `soft`/`medium`/`hard` | `services/tc-services/internal/collectioncase/domain/collection_case.go:5-16` |

| Chưa xác minh | Vì sao |
|---|---|
| Cờ kéo kết quả bật trên production? | Bản đồ vẫn ghi known deviation 1 |
| Cron thu nợ chạy mấy giờ VN? | `0 0 * * *` nhưng scheduler không đặt múi giờ (`services/farmhub/cmd/scheduler/main.go:66`, `services/farmhub/internal/infra/scheduler/scheduler.go:25-28`) |

### 3. Tiền là float64

| Chỗ | Hệ quả | Code |
|---|---|---|
| Wire `double`, domain `float64` | Tổng lệch chữ số rất nhỏ | `services/tc-services/internal/disbursement/domain/models.go:23-34` |
| Test | `InDelta`, không so bằng | `services/tc-services/internal/order/application/service_test.go:899` |
| Bucket: dư nợ `<= 0` là trả hết | Vài phần nghìn đồng vẫn là nợ | `services/tc-services/internal/disbursement/application/dpd_buckets.go:95-97` |

> [!rule] So tổng tiền bằng dung sai, không bằng `==`.

## Làm

### Table test quanh nửa đêm giờ Việt Nam

| Viết `TestAggregateDPDBucketsVNMidnight` | |
|---|---|
| Hàm test | `aggregateDPDBuckets` nhận `now` (`services/tc-services/internal/disbursement/application/dpd_buckets_test.go:73-118`) |
| Bucket, khách | `testSpecs()`, `c1`, VND |
| R1 | hạn 2026-07-08, dư nợ 100 |
| R2 | hạn 2026-07-07, dư nợ 40 |
| `now` | 2026-07-08 16:59 UTC và 17:01 UTC |

Tự điền trước: tiền từng bucket và `MaxDPDDays` của bucket `1-10`.

```lab
title: Chạy test DPD trong runner của stack e2e
env: Đã xong [Dựng máy (2/3)](#l-lab-setup-e2e), đứng ở gốc `tc-api`; lệnh từ `services/tc-services/Makefile:41-43`, `integration/e2e/README.md:14-17`
1. Dựng stack nếu chưa chạy
$ make e2e-up
= Lệnh thoát không lỗi
2. Vào runner (workspace ở /workspace)
$ make e2e-shell
= Dấu nhắc bash bên trong container e2e-runner
3. Chạy test application của disbursement
$ cd /workspace/services/tc-services && go test -v -run TestAggregateDPDBuckets ./internal/disbursement/application/
= Các test TestAggregateDPDBuckets... cũ và test mới của bạn đều PASS
? FAIL ở 17:01: tạo now bằng time.UTC chưa? DPD của R1 lúc đó là 1.
```

```reveal
title: Đáp án bảng
| Ca | due_soon | 1-10 | overdue_11p | Max DPD 1-10 |
|---|---|---|---|---|
| 16:59 UTC (23:59 8/7 VN) | 100 (R1, DPD 0) | 40 (R2, DPD 1) | 0 | 1 |
| 17:01 UTC (00:01 9/7 VN) | 0 | 140 (R1 DPD 1, R2 DPD 2) | 0 | 2 |
```

### Hai câu đọc code

```reveal
title: Bên gọi gửi bucket [0, 10) và [11, +∞). tc-services trả gì?
Lỗi tham số vì hở một ngày; `ValidateBuckets` từ chối trước khi đọc database (`services/tc-services/internal/disbursement/domain/dpd.go:138-145`).
```

```reveal
title: Đơn đã khoá, rồi policy mới công bố. Màu có đổi?
Không, tc-services đọc lại snapshot khoá; chỉ đổi sau khi mở khoá rồi chấm lại.
```

## Kiểm tra

```quiz
? DPD đúng 11 nằm ở bucket nào?
- 1-10, vì 11 là đầu trên
+ Bucket kế tiếp, từ 11
- Ngoài mọi bucket, bị bỏ
! Bucket gồm `From`, không gồm `To` (`services/tc-services/internal/disbursement/domain/dpd.go:153-160`).

? Hạn 8/7. Lúc 17:30 UTC ngày 8/7, DPD bao nhiêu?
- 0, theo UTC vẫn là 8/7
- −1, còn trước hạn
+ 1, giờ Việt Nam đã là 9/7
! DPD theo lịch `Asia/Ho_Chi_Minh` (`services/tc-services/internal/disbursement/domain/dpd.go:101-110`).

? Nhánh duyệt không có màu hợp lệ. Màu gì?
- Xanh, không tiêu chí nào báo rủi ro
+ Đỏ, thiếu bằng chứng không được xanh
- Không màu, duyệt theo nhánh khác
! `worst` trả `red` khi không có màu hợp lệ (`services/tc-services/internal/orderrisk/domain/risk_level.go:30-43`).

? So tổng dư nợ với 180 thế nào?
- `==` vì dư nợ là số nguyên đồng
- Ép về int rồi so `==`
+ So chênh lệch với một dung sai
! Tiền là `float64` (`services/tc-services/internal/order/application/service_test.go:899`).
```

## Đọc thêm

- `services/tc-services/internal/disbursement/domain/dpd.go`: mọi luật DPD và bucket.
- [Bài trả nợ](#l-flow-repayment-story): ba định nghĩa DPD theo một khoản.
