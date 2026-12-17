---
id: adv-contracts
title: Đổi contract mà không làm vỡ ai
level: advanced
kind: concept
minutes: 13
roles: [backend, odoo, frontend, mobile, data]
prereq: [adv-cross-service-change]
summary: Proto, OpenAPI, GraphQL và schema sự kiện là code. Nguyên tắc 9–10 - breaking change được khi producer và mọi consumer deploy cùng nhau, giữ tương thích ngược khi có app mobile đã phát hành, bên ngoài hoặc tin đã nằm trong hàng đợi. Bản đồ consumer của một proto tc-services, kể cả bản chép Python ở FarmNet, FarmLink, FarmGate đã lệch; CI chỉ fan-out tới FarmHub, Anchor, Cerify và không chạy buf breaking, nên buf breaking là việc của bạn ở local.
owner_team: tc-services
verified: 2026-12-14
goals:
  - Nói một thay đổi contract là breaking hay không, và nếu breaking thì đi đường deploy cùng nhau hay thêm, chuyển, bỏ
  - Liệt kê mọi nơi một proto của tc-services được dùng, kể cả bản chép Python và cách mỗi nơi sinh lại code
  - Chỉ ra những consumer CI không tự kiểm khi proto đổi
  - Chạy buf breaking cho tc-services ở local và dán kết quả vào PR
sources:
  - arch:principles.md
  - arch:verification.md
  - services/tc-services/PATTERNS.md
  - services/tc-services/Makefile
  - scripts/ci/detect-changes.sh
  - services/anchor-server/docs/ARCHITECTURE.md
---

## Khởi động

```reveal
title: 1. Khi nào buộc giữ tương thích ngược?
App mobile đã phát hành, bên ngoài TechCoop, tin đã nằm trong hàng đợi (`arch:principles.md:32-37`).
```

```reveal
title: 2. Tìm consumer trong tc-api không thấy ai. Ghi PR thế nào?
Ghi đã tìm repo nào; repo chưa tìm là lỗ hổng phạm vi, không phải bằng chứng (`arch:verification.md:79-85`).
```

## Hiểu

### Ai đang đọc một proto của tc-services

```tree
title: Consumer của services/tc-services/proto
proto/<domain>/v1 | nguồn duy nhất của contract
  pkg/client (Go) | make generate-protos, commit vào repo
    FarmHub BFF | replace ../tc-services
    anchor-server | replace; phục vụ app Connect
      App Connect đã phát hành | không deploy cùng nhịp
    Cerify | replace ../tc-services
  Bản chép Python | .proto chép tay, sinh *_pb2.py
    FarmNet | make proto-sync rồi proto-gen
    FarmLink | make proto-sync rồi proto-gen
    FarmGate | vài domain, make gen-proto
  ai-service | proto/ai, Python riêng
```

| Nguồn của cây | Phần |
|---|---|
| `services/tc-services/buf.gen.yaml` | sinh `pkg/client` |
| `services/farmhub/go.mod:460`, `services/anchor-server/go.mod:295`, `services/cerify/go.mod:383` | replace về tc-services |
| `services/farmnet/Makefile:973-980`, `services/farmlink/Makefile:310-317`, `services/farmgate/Makefile:494-499` | bản chép Python |
| `services/ai-service/Makefile:45-46` | `proto/ai` |

| Khái niệm | Luật | Nguồn |
|---|---|---|
| Contract là code (nguyên tắc 9) | Proto, OpenAPI, schema sự kiện sửa cùng PR | `arch:principles.md:29-31` |
| Deploy cùng (nguyên tắc 10) | Breaking được khi mọi consumer deploy cùng | `arch:principles.md:32-37` |
| Không deploy cùng được | Thêm, chuyển consumer, rồi bỏ | `arch:principles.md:32-37` |

### Tương thích theo từng loại consumer

| Consumer | Đổi thẳng khi | Thêm, chuyển, bỏ khi | Nguồn |
|---|---|---|---|
| FarmHub, anchor-server, Cerify | Build lại, deploy cùng | Một bên deploy sau | `services/anchor-server/docs/ARCHITECTURE.md:273` |
| App Connect | Không bao giờ | Luôn; giữ field, route cũ | `arch:services/techcoop-connect-app.md:3-6` |
| Bản chép Python ở Odoo | Đồng bộ, sinh lại, deploy cùng | Bản chép không đụng trong PR | `services/farmlink/AGENTS.md:65` |
| Tin trong hàng đợi | Không bao giờ | Luôn | `arch:principles.md:32-37` |
| Warehouse, báo cáo | Dữ liệu đổi nghĩa cũng là vỡ | Số về 0, chỉ số đổi nghĩa | `arch:verification.md:87-92` |

| Số field | Luật | Nguồn |
|---|---|---|
| Đổi, dùng lại | Chỉ khi mọi consumer deploy cùng | `services/tc-services/PATTERNS.md:86-92` |
| Deploy cuốn chiếu | Client cũ đọc sai, không báo lỗi | `services/tc-services/PATTERNS.md:86-92` |
| Còn bản chép cũ, tin cũ | `reserved` vĩnh viễn | |
| Message mới | Số liên tiếp; trống là `reserved` | `tc-api:CLAUDE.md:133` |

### Bản chép Python đã lệch

Ba bản chép tay `.proto`, không ai bắt đi theo.

```facts
title: Số RPC trong orderrisk.proto
9 :: tc-services, bản gốc
! 6 :: mỗi bản chép FarmGate, FarmNet, FarmLink
```

| Bản | Nguồn |
|---|---|
| tc-services | `services/tc-services/proto/orderrisk/v1/orderrisk.proto:332-356` |
| FarmGate, không target đồng bộ | `services/farmgate/salefarmgate/data_service/proto/orderrisk/v1/orderrisk.proto:213-227` |
| FarmNet, message cũng lệch | `services/farmnet/src/grpc/proto/orderrisk/v1/orderrisk.proto` |
| FarmLink, message cũng lệch | `services/farmlink/src/data_service/proto/orderrisk/v1/orderrisk.proto` |

### CI kiểm gì khi proto đổi

```map
focus: tc-services, farmhub, anchor-server, cerify, farmnet, farmlink, farmgate
caption: Đổi services/tc-services/proto chỉ kéo theo lane FarmHub, Anchor, Cerify
```

| Khi đổi | CI chạy | Nguồn |
|---|---|---|
| Proto, `pkg/`, `go.mod` tc-services | FarmHub, Anchor, Cerify | `scripts/ci/change-routing/contract-inputs.tsv:21-25`, `scripts/ci/change-routing/planner.sh:275-277` |
| FarmNet, FarmLink, FarmGate | Chỉ khi thư mục mình đổi | `scripts/ci/change-routing/contract-inputs.tsv:9-18` |
| Lane tc-services | `buf lint`, format; không `buf breaking` | `services/tc-services/Makefile:56-60` |
| Lane ai-service | `buf breaking` cho `proto/ai` | `services/ai-service/scripts/ci.sh:13-23` |

> [!rule] Chạy buf breaking ở local trước mọi PR proto, dán kết quả vào PR.

| Cách chạy | Kết quả | Nguồn |
|---|---|---|
| make -C services/tc-services buf-breaking | Lỗi `could not clone`: không có `.git` | `services/tc-services/Makefile:95-97` |
| Lệnh có `subdir` như ai-service | Chạy đúng, cả trong worktree | `services/ai-service/scripts/ci.sh:13-19` |
| So `main` cũ trên máy | Thay đổi đã merge hiện là "đã xoá" | |

```bash
git fetch origin main && buf breaking --against "$(git rev-parse --path-format=absolute --git-common-dir)#ref=origin/main,subdir=services/tc-services"
```

Trống, mã thoát 0 là không vỡ; mỗi dòng in ra phải giải thích trong PR:

```text
proto/disbursement/v1/disbursement.proto:58:3:Field "8" with name "outstanding_amount" on message "DisbursementRecord" changed type from "double" to "string".
```

| Bộ luật `FILE` (`services/tc-services/buf.yaml`) | Báo không |
|---|---|
| Đổi tên field | Báo |
| Xoá field có `reserved` | Vẫn báo (`services/tc-services/PATTERNS.md:91-92`) |

### Checklist tìm consumer

```check
title: Trước khi mở PR đổi một proto của tc-services
- [ ] Sinh lại pkg/client, commit cùng PR :: services/tc-services/CLAUDE.md:25-28
- [ ] Tìm trong farmhub, anchor-server, cerify
- [ ] Tìm trong ba bản chép Python :: ngoài lane CI
- [ ] Bản chép có dùng: đồng bộ, deploy cùng, hoặc tương thích :: services/farmlink/AGENTS.md:65
- [ ] anchor-server trả field ra API: giữ field cũ :: arch:services/techcoop-connect-app.md:3-6
- [ ] Đổi nghĩa dữ liệu: tìm trong warehouse, báo cáo :: arch:verification.md:87-92
- [ ] Dán buf breaking và repo đã tìm vào PR :: arch:verification.md:79-85
```

## Làm

Mỗi thay đổi: buf báo không, deploy đường nào, ai phải sửa?

| # | Thay đổi |
|---|---|
| 1 | Thêm `string invoice_note = 23;` vào cuối `DisbursementRecord` |
| 2 | Đổi tên RPC `ListOrderClassifications` của orderrisk thành `ListOrderLanes` |
| 3 | Xoá field 19 `kind` khỏi `DisbursementRecord`, đánh `reserved 19; reserved "kind";` |
| 4 | Đổi `double outstanding_amount = 8` thành `string outstanding_amount = 8` để giữ đủ chữ số |
| 5 | anchor-server bỏ field `kind` khỏi push notification gửi app |

```reveal
title: Đáp án
| # | buf | Đường deploy | Consumer |
|---|---|---|---|
| 1 | Không báo | Deploy riêng được | Không ai vỡ |
| 2 | Báo RPC bị xoá | Thêm, chuyển, rồi bỏ | FarmGate (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:1-8`), FarmNet; ngoài CI |
| 3 | Vẫn báo | Được nếu không ai đọc `kind` | Tìm `kind` ở mọi consumer |
| 4 | Báo đổi kiểu | Deploy cùng hoặc field mới | Mọi consumer; xem [Đúng từng đồng](#l-adv-money-correctness) |
| 5 | Không thấy | Không bỏ thẳng | Giữ field (`services/anchor-server/cmd/server/routes.go:493-495`) |

Câu 2 dễ sai nhất: CI xanh, production FarmGate, FarmNet gọi RPC không còn; xem [Đổi một proto an toàn](#l-lab-proto-change).
```

## Kiểm tra

```quiz
? Đổi proto tc-services, CI xanh mọi lane. FarmGate chắc không vỡ?
- Có, CI test mọi service khi proto đổi
- Có, lane FarmHub xanh là đủ
+ Không, CI không chạy lane FarmGate
! Proto chỉ kéo FarmHub, Anchor, Cerify (`scripts/ci/change-routing/contract-inputs.tsv:25`).

? FarmNet đã deploy mới nhất mà không thấy field mới. Vì sao?
- Adapter FarmNet lọc field lạ
+ Bản chép proto chưa đồng bộ, sinh lại
- tc-services chỉ trả cho client Go
! Phải `proto-sync` rồi `proto-gen` (`services/farmnet/Makefile:973-980`).

? anchor-server đổi tên field JSON app Connect đọc. Cách đúng?
- Đổi và phát hành app cùng ngày
- Đổi nếu ít người dùng bản cũ
+ Thêm tên mới, giữ field cũ
! App cũ vẫn chạy (`arch:services/techcoop-connect-app.md:3-6`).

? buf-breaking báo could not clone .../tc-services/.git. Nghĩa là gì?
- Proto có thay đổi breaking
- Chưa đăng nhập GitHub
+ Target trỏ sai .git; dùng subdir
! `.git` ở gốc monorepo (`services/tc-services/Makefile:96-97`).
```

## Đọc thêm

- `services/tc-services/PATTERNS.md` mục 6: luật proto.
- `arch:verification.md`: tìm consumer.
- `scripts/ci/detect-changes.sh`: thư mục nào kéo lane nào.
