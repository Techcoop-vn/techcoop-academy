---
id: lab-proto-change
title: Đổi một proto an toàn
level: practice
kind: lab
minutes: 25
roles: [backend]
prereq: [adv-contracts, lab-go-change]
summary: Trên một nhánh nháp, thêm một field vào proto disbursement của tc-services, sinh lại pkg/client, chạy buf breaking bằng tay (CI không chạy, target make hiện hỏng trong monorepo), làm một thay đổi breaking để thấy buf báo gì, rồi tìm consumer gồm cả bản chép Python ở FarmNet, FarmLink, FarmGate. Kết bằng tình huống CI xanh mà lệnh kéo chấm màu của FarmGate vỡ vì bản stub chép chưa sinh lại.
owner_team: tc-services
verified: 2026-12-02
goals:
  - Thêm một field vào proto tc-services đúng luật số field và sinh lại pkg/client
  - Chạy buf breaking cho tc-services ở local, đọc được kết quả của một thay đổi breaking
  - Tìm mọi consumer của một message, kể cả bản chép Python mà CI không kiểm
  - Giải thích vì sao một PR proto có CI xanh vẫn làm vỡ FarmGate, và viết thứ tự deploy an toàn
sources:
  - services/tc-services/Makefile
  - services/tc-services/CLAUDE.md
  - services/tc-services/PATTERNS.md
  - services/ai-service/scripts/ci.sh
  - services/farmgate/Makefile
  - services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py
---

## Khởi động

```reveal
title: Đổi proto tc-services, CI build lại service nào?
FarmHub, anchor-server, Cerify; FarmNet, FarmLink, FarmGate thì không (`scripts/ci/detect-changes.sh:306-318`).
```

## Hiểu

Lab không mở PR: làm trên nhánh nháp rồi xoá.

| Việc | Lệnh | Nguồn |
|---|---|---|
| Sinh client Go | `make generate-protos`, cần mạng | `services/tc-services/Makefile:85-88` |
| Breaking, target cũ | `make buf-breaking`, hỏng trong monorepo | `services/tc-services/Makefile:95-97` |
| Breaking, chạy được | `buf breaking` có `subdir` | `services/ai-service/scripts/ci.sh:13-19` |
| Bản chép FarmNet | `make proto-sync`, `make proto-gen` | `services/farmnet/Makefile:973-980` |
| Stub FarmGate | Chép tay `.proto`, `make gen-proto` | `services/farmgate/Makefile:494-499` |

| Luật số field | Nguồn |
|---|---|
| Số liên tiếp, khoảng trống phải `reserved` | `tc-api:CLAUDE.md:133` |
| Dùng lại số chỉ khi mọi consumer deploy cùng | `services/tc-services/PATTERNS.md:86-92` |

## Làm

```lab
title: Thêm một field, kiểm breaking, tìm consumer
env: Xong [Dựng máy (3/3)](#l-lab-setup-tc-api), có buf, Go, mạng; ở gốc `tc-api`, git sạch
1. Lấy main mới nhất, tạo nhánh nháp
$ git fetch origin main && git switch -c lab/proto-change origin/main
= Đang ở nhánh lab/proto-change
2. Cuối DisbursementRecord trong services/tc-services/proto/disbursement/v1/disbursement.proto, thêm `string invoice_note = 23;` (main 2026-12-02 lớn nhất là `invoice_ref = 22`)
= git diff chỉ có một dòng thêm
? Số 23 đã có: dùng số kế tiếp, không dùng lại số nào.
3. Sinh lại client Go
$ cd services/tc-services && make generate-protos
= git status thấy proto và pkg/client/disbursement/v1/disbursement.pb.go đổi, không file nào khác
? Lỗi tải plugin buf.build: kiểm mạng.
4. Thử target buf-breaking có sẵn
$ make buf-breaking
= Failure: could not clone file:///.../services/tc-services/.git, make dừng với Error 1
? Mong đợi: .git ở gốc repo, không ở thư mục service.
5. buf breaking có subdir
$ buf breaking --against "$(git rev-parse --path-format=absolute --git-common-dir)#ref=origin/main,subdir=services/tc-services"
= Không in gì, mã thoát 0: thêm field không làm vỡ ai
? Hàng loạt "was deleted": nhánh không từ origin/main mới nhất; làm lại bước 1.
6. Đổi `double outstanding_amount = 8;` thành `string outstanding_amount = 8;`, chạy lại bước 5
= proto/disbursement/v1/disbursement.proto:58:3:Field "8" with name "outstanding_amount" on message "DisbursementRecord" changed type from "double" to "string". Mã thoát 100
7. Đổi field 8 về double, chạy lại bước 5
= Không in gì, mã thoát 0
8. Về gốc repo, tìm consumer Go
$ cd ../.. && grep -rn "DisbursementRecord" --include=*.go services/farmhub services/anchor-server services/cerify | grep -v _test.go
= Danh sách file dùng message; ghi lại module và file
9. Tìm bản chép Python của disbursement
$ ls services/farmnet/src/grpc/proto/disbursement/v1 services/farmlink/src/data_service/proto/disbursement/v1 services/farmgate/salefarmgate/data_service/proto
= FarmNet và FarmLink có disbursement.proto; FarmGate không chép domain disbursement
10. So bản chép của FarmNet với bản gốc
$ diff services/tc-services/proto/disbursement/v1/disbursement.proto services/farmnet/src/grpc/proto/disbursement/v1/disbursement.proto
= Thấy dòng invoice_note, có thể thêm khác biệt bạn không tạo: bản chép đã lệch từ trước
11. Xem FarmNet đồng bộ bản chép, không chạy thật
$ (cd services/farmnet && make -n proto-sync)
= In ra lệnh rsync từ services/tc-services/proto/ vào src/grpc/proto, không đổi file nào
12. Dọn nhánh nháp
$ git checkout -- services/tc-services && git switch main && git branch -D lab/proto-change
= git status sạch, nhánh lab/proto-change không còn
```


### Bản ghi cho PR thật

```check
title: Mục contract của PR proto
- [ ] Kết quả buf breaking (lệnh, base, đầu ra)
- [ ] pkg/client sinh lại trong cùng PR :: services/tc-services/CLAUDE.md:25-28
- [ ] Consumer Go (bước 8) và Python (bước 9, 10) :: arch:verification.md:79-85
- [ ] Mỗi bản chép Python: sinh lại hay chưa cần :: services/farmlink/AGENTS.md:65
- [ ] tc-services deploy trước, consumer sau :: services/anchor-server/docs/ARCHITECTURE.md:273
```

### Tình huống: CI xanh, FarmGate vỡ ở production

PR giả định đổi tên RPC `ListOrderClassifications` thành `ListOrderLanes`; mọi lane CI xanh; FarmGate bật cờ `farmdigital_crm.order_risk_pull_enabled`.

```seq
title: Kéo chấm màu sau khi RPC đổi tên
actors: am=AM | fg=FarmGate | tcs=tc-services
am -> fg: Next ở bước đàm phán @ services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3252-3259 :: Cổng duyệt bật khi cờ kéo bật.
fg -> tcs: OrderRiskService/ListOrderClassifications @ services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:348-358 :: Stub từ bản chép cũ gọi tên cũ.
tcs --> fg: UNIMPLEMENTED
fg -> fg: safe_call đổi thành TCServicesError @ services/farmgate/salefarmgate/farmdigital_product/models/tc_client.py:207-231
fg -> fg: không best-effort, ném lỗi lên @ services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:335-342
fg --> am: lỗi, đơn không qua được bước đàm phán
note am, tcs: Mọi đơn tới bước này bị chặn
```

```reveal
title: 1. Lệnh nào lẽ ra bắt được?
buf breaking bước 5: `Previously present RPC "ListOrderClassifications" on service "OrderRiskService" was deleted.`; CI không chạy nó (`scripts/ci/detect-changes.sh:282-284`).
```

```reveal
title: 2. Phục hồi nhanh nhất?
Deploy lại image tc-services trước đó, vì không có migration (`arch:principles.md:100-101`).
```

```reveal
title: 3. Làm lại đúng thứ tự?
Thêm RPC mới giữ RPC cũ, chuyển FarmGate, FarmNet, FarmLink, rồi mới xoá tên cũ (`arch:principles.md:32-37`).
```

## Kiểm tra

```quiz
? make buf-breaking báo could not clone. Bước tiếp?
- Commit trước rồi chạy lại
+ Chạy buf breaking có subdir
- Bỏ qua, CI sẽ kiểm tra
! Target so `.git` từ thư mục service (`services/tc-services/Makefile:96-97`).

? Thêm invoice_note = 23, buf breaking báo gì?
+ Không báo gì
- Field chưa có consumer
- Phải sinh lại bản chép Python
! Số chưa dùng là tương thích; consumer cũ bỏ qua field lạ.

? Thêm field rồi, FarmGate cần sinh lại stub?
- Có, FarmGate chép mọi proto
- Có, FarmGate import pkg/client
+ Không, FarmGate không chép disbursement
! FarmNet và FarmLink mới có disbursement (`services/farmgate/salefarmgate/data_service/proto`).

? Cờ kéo bật, tc-services trả UNIMPLEMENTED. FarmGate làm gì?
- Tự chấm tại chỗ rồi đi tiếp
- Cho đơn qua với màu cũ
+ Ném lỗi, chặn đơn ở đàm phán
! Cờ bật thì lời gọi không best-effort (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:319-346`).
```

## Đọc thêm

- `services/tc-services/PATTERNS.md` mục 6: luật proto.
- `services/ai-service/scripts/ci.sh`: buf breaking đúng trong monorepo.
