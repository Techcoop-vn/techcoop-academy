---
id: system-map
title: "Bản đồ hệ thống: nhìn toàn cảnh"
level: theory
kind: concept
minutes: 8
roles: [all]
prereq: [names-entities-systems, products-needs-story]
summary: Đặt từng câu hỏi của bài sản phẩm lên bản đồ thật năm tầng, đọc contract trên mỗi cạnh, và biết chỗ code còn lệch bản đồ.
owner_team: tc-services
verified: 2026-11-26
goals:
  - Chỉ trên bản đồ hệ thống nào trả lời từng câu hỏi trong thẻ "Câu hỏi → hệ thống", và nó nằm ở tầng nào
  - Nói được X gọi Y bằng gì (gRPC mTLS, OpenAPI, Odoo RPC, sự kiện Service Bus, đọc database) cho một cạnh bất kỳ
  - Định nghĩa Odoo, NetSuite, BFF và kể hai known deviation của FarmGate
sources:
  - arch:system-map.md
  - arch:services/tc-services.md
  - arch:principles.md
---

## Khởi động

```reveal
title: "Khách có nợ không, bao nhiêu?" Ai trả lời?
FarmLink, nơi giữ giải ngân, trả nợ, hạn mức.
```

```reveal
title: "Khách là ai, ai phụ trách?" Hai hệ thống nào?
FarmHub cho AM; tc-services giữ danh sách gốc phía sau.
```

## Hiểu

### Bản đồ năm tầng

Nhãn trên cạnh là **contract**: cách hai bên nói chuyện, định nghĩa trong code (proto, OpenAPI, schema sự kiện).

```map
caption: Bấm một ô để xem nó nói với ai; bấm chú giải để ẩn một loại kết nối.
```

```layers
title: Năm tầng
Người dùng :: Account Manager | BO, FinOps, Kế toán | Khách hàng | Khách Cerify, QC
Giao diện :: FarmHub web ~ bizapp_next | FarmGate web | Odoo UI ~ FarmNet, FarmLink | TechCoop Connect ~ app di động | qc-app
Backend theo sản phẩm :: farmhub ~ Go BFF | farmgate, farmnet, farmlink ~ Odoo 16 | anchor-server ~ Go | cerify ~ Go GraphQL
Lõi dùng chung :: tc-services ~ Go gRPC | ai-service | Azure Service Bus ~ sự kiện | Azure Blob ~ file
Dữ liệu và bên ngoài :: techcoop-db1 ~ Postgres | Data warehouse ~ báo cáo | Ngân hàng, Zalo, NetSuite
```

### Từ câu hỏi tới hệ thống, tới contract

| Câu hỏi | Backend | Contract |
|---|---|---|
| Khách có nợ không | farmlink | gRPC mTLS tc-services; HTTP bank-service, chỉ FarmLink |
| Mua bán nội địa | farmnet | gRPC mTLS; Odoo RPC FarmLink; `order.created`, `order.changed`; NetSuite |
| Xuất khẩu | farmgate | OpenAPI `farmgate-v1.yaml`; gRPC cho đối tác, rủi ro |
| Khách là ai | farmhub | OpenAPI `/api/v2`; gRPC mTLS |
| Hàng có đạt không | cerify | GraphQL; gRPC hẹp, chỉ đọc |
| Khách tự xem nợ | anchor-server | OpenAPI public; gRPC mTLS |
| Con số tháng này | datawarehouse | Đọc database, chỉ báo cáo |
| Nhân sự nội bộ | frappe | gRPC: đẩy nhân viên, kéo khách |
| Trợ lý Slack | groot | HTTP tới agent ở Frappe, FarmHub |

| Nguồn bảng trên | |
|---|---|
| Sản phẩm, kiểu tích hợp | `arch:system-map.md:13-27`, `arch:system-map.md:76-85` |
| Contract từng service | `arch:services/farmnet.md:7-12`, `arch:services/farmhub.md:7-11`, `arch:services/bank-service.md:7-8`, `arch:services/cerify.md:31-41`, `arch:services/frappe.md:47-51`, `arch:services/groot.md:15-17` |

### Ba từ gặp ở mọi bài sau

| Từ | Nghĩa | Ở TechCoop |
|---|---|---|
| Odoo | Khung ERP Python | FarmNet, FarmLink, FarmGate, Odoo 16 (`arch:system-map.md:16-18`); [Odoo cho người không viết Odoo](#l-odoo-records-101) |
| NetSuite | Sổ tài chính chính thức; Odoo là sổ vận hành | FarmNet đẩy đơn sang (`arch:system-map.md:16`, `arch:system-map.md:125`) |
| BFF | Backend riêng cho một giao diện | farmhub cho FarmHub web (`arch:services/farmhub.md:1-12`) |

| tc-services là hub | Nguồn |
|---|---|
| farmhub, anchor-server, farmnet, farmlink, farmgate, frappe, cerify gọi qua gRPC mTLS | `arch:services/tc-services.md:14-20` |
| Giữ khách, sản phẩm, chấm điểm | `arch:system-map.md:36` |
| Điều phối nhiều miền thuộc bên gọi | `services/tc-services/CLAUDE.md:10-13` |

### Một luồng chạy qua bản đồ

```tour
title: AM xem đơn hàng trên FarmHub
1. am > farmhub-web : AM mở trang đơn hàng :: `services/bizapp_next/apps/farmhub-remix`.
2. farmhub-web > farmhub : Web gọi API của BFF :: OpenAPI `services/farmhub/api-specs/api-gateway.v2.yaml`, /api/v2, đăng nhập Firebase.
3. farmhub > tc-services : BFF gọi gRPC mTLS :: Nhận bên gọi qua client certificate (`arch:services/tc-services.md:14-20`).
4. tc-services > farmgate : Đọc thêm đơn FarmGate :: Ngoại lệ duy nhất: đọc `salefarmgate`, chỉ đọc (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:18-20`).
5. tc-services > db : Đọc schema của mình :: `dataservice` trên `techcoop-db1` (`arch:services/tc-services.md:6`).
```

### Bản đồ nói "nên", code nói "đang"

Known deviations: `arch:system-map.md:162-212`. Hai chỗ ở FarmGate:

| Bản đồ nói | Code đang làm |
|---|---|
| Chỉ FarmLink chạy tiền | FarmGate tự chạy tiền đơn xuyên biên giới (deviation 2, `arch:system-map.md:170-172`); sẽ nối FarmLink (`arch:system-map.md:140-142`) |
| Chỉ tc-services chấm điểm | FarmGate còn bộ chấm mô phỏng (deviation 1, `arch:system-map.md:167-169`) |
| | Cờ `farmdigital_crm.order_risk_pull_enabled` bật: thiếu kết quả thì chặn; tắt mới mô phỏng (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2837-2862`, `services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_simulation.py:1-15`) |

> [!rule] Chạm chỗ lệch thì kéo code về phía bản đồ, ví dụ không thêm luật vào bộ mô phỏng (`arch:system-map.md:164-165`).

## Làm

Dùng trang [Bản đồ hệ thống](#map).

```reveal
title: 1. FarmNet báo FarmLink giải ngân mới bằng gì? Chiều ngược?
Odoo RPC (`arch:system-map.md:77`); FarmLink ghi ngược qua XML-RPC (`services/farmlink/src/farmnet/models/client.py`).
```

```reveal
title: 2. Groot lấy dữ liệu khách cho AM bằng gì?
Endpoint dành cho Groot của FarmHub, JWT ngắn hạn; Groot không giữ dữ liệu nghiệp vụ (`arch:services/groot.md:13-19`).
```

## Kiểm tra

```quiz
? FarmHub lấy thông tin khách ở đâu?
- Đọc thẳng database `farmnet_service`
+ Gọi tc-services qua gRPC
- Bảng khách trong warehouse
! Luồng vận hành không dựa warehouse (`arch:principles.md:38-40`).

? farmhub là BFF nghĩa là gì?
- Cổng chung mọi sản phẩm đi qua
- Nơi giữ luật khách và đơn
+ Backend riêng cho FarmHub web
! Luật, dữ liệu khách thuộc tc-services (`arch:services/farmhub.md:1-12`).

? FarmGate tự chạy tiền đơn xuất khẩu. So với bản đồ?
- Đúng thiết kế, đơn thuộc FarmGate
- Lỗi cần tắt ngay
+ Known deviation, sẽ sang FarmLink
! Deviation 2 (`arch:system-map.md:140-142`).

? Khi nào bộ mô phỏng FarmGate cho màu rủi ro?
- Khi tc-services trả lời chậm
+ Khi cờ kéo kết quả đang tắt
- Khi đơn dưới ngưỡng duyệt
! Cờ bật thì lỗi tc-services là chặn (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2837-2862`).
```

## Đọc thêm

- `arch:system-map.md`: đọc hết, kể cả Known deviations.
- `arch:services/tc-services.md`: tc-services sở hữu gì, ai gọi.
- `arch:principles.md`: luật mà [Ai sở hữu dữ liệu nào](#l-data-ownership) đi sâu.
