---
id: cp-khung
title: "Systems check: đi một luồng và chỉ đúng chủ dữ liệu"
level: mastery
kind: checkpoint
minutes: 45
roles: [all]
prereq: [architecture-principles]
summary: Mốc ngày 21. Quiz 15 câu về chủ dữ liệu, contract, trạng thái, known deviation và đường đồng bộ trên prod; vẽ lại một luồng S2 mentor chọn; đọc một ticket thật đã đóng và nói hệ thống nào bị chạm.
owner_team: platform
verified: 2026-12-03
goals:
  - Trả lời đúng ít nhất 12/15 câu về chủ dữ liệu, contract, trạng thái và known deviation
  - Vẽ một seq 8–12 bước cho một luồng S2 do mentor chọn, mỗi bản ghi đúng chủ, mỗi cạnh có contract, có chỗ hỏng hoặc thử lại
  - Đọc một ticket đã đóng và chỉ ra hệ thống bị chạm, chủ dữ liệu và người đọc thẳng database
sources:
  - arch:system-map.md
  - arch:principles.md
  - services/farmnet/src/farmnet_event_bus/models/disbursement_event_handler.py
---

## Khởi động

```reveal
title: 1. Bảy luồng S2 là những luồng nào?
Đơn nội địa; giải ngân; trả nợ, quá hạn; buổi sáng AM; con số lên dashboard; thương vụ xuất khẩu; tiền xuất khẩu ([Các service nói chuyện với nhau thế nào](#l-integration-patterns)).
```

```reveal
title: 2. Chủ không trả lời. Bên gọi làm gì?
Báo lỗi, không tự tính khác (`arch:principles.md:25-26`); FarmGate dừng đơn ở Negotiation khi tc-services quá giờ.
```

## Hiểu

```tree
title: Systems check, ngày 21
Systems check | đạt thì nhận ticket thật đầu tiên
  Phần 1: quiz 15 câu | khoảng 15 phút, đạt từ 12/15
    Chủ dữ liệu, contract, trạng thái | known deviation, đường chạy trên prod
  Phần 2: vẽ lại một luồng | khoảng 20 phút
    Mentor chọn một trong bảy luồng | ưu tiên ngoài track của bạn
  Phần 3: một ticket đã đóng | khoảng 10 phút
    Hệ thống nào bị chạm, vì sao | kể cả bên đọc thẳng database
```

| Phần | Bạn làm | Được dùng |
|---|---|---|
| Quiz | 15 câu cuối bài | Không tra cứu |
| Vẽ lại | Khối `seq` 8–12 bước | [bảng tra bản ghi ERP](#l-ref-erp-record-atlas), [bản đồ hệ thống](#map) |
| Ticket | Đọc ticket, nói to | Ticket, PR, bản đồ |
| Product, phần 2 | Vai trò, màn hình, trạng thái, chủ bản ghi | Không cần citation |

## Làm

### Phần 2. Vẽ lại một luồng

Cú pháp `seq` (`AUTHORING.md` của academy), 8–12 bước, tối đa 6 actor.

| Sơ đồ phải có | Ví dụ |
|---|---|
| Chủ mỗi bản ghi tạo hoặc đổi | FarmNet sở hữu DR tới confirmed |
| Contract trên mỗi cạnh | gRPC, REST, XML-RPC, Service Bus, đọc database |
| Ít nhất một chỗ hỏng, thử lại | Sự kiện tới hai lần |
| Đường chạy trên prod | Cờ tắt trên file mẫu prod |

Khung mẫu, chưa đủ bước, đừng chép:

```seq
title: Khung mẫu, chưa đủ để nộp
actors: fn=FarmNet | bus=Service Bus | fl=FarmLink | bank=bank-service
fn ->> bus: DR confirmed, qua outbox :: FarmNet sở hữu tới confirmed.
bus ->> fl: FarmLink nhận, chống trùng
fl -> fn: XML-RPC write vào DR @ services/farmlink/src/farmnet/models/integration.py:410-434 :: Đường trạng thái về FarmNet trên prod.
note fn, fl: FarmNet bỏ qua settled khi FARMNET_DISBURSEMENT_APPLY=false
```

```reveal
title: Tự kiểm: năm lỗi hay gặp
1. tc-services nhận sự kiện FarmGate: sai, nó đọc thẳng database chỉ đọc (`services/farmgate/docs/farmgate-sync-events.md:3-8`).
2. FarmNet quyết DR sang disbursed: sai, chỉ tới `confirmed` (`services/farmnet/src/farmnet_event_bus/constants.py:181-184`).
3. Warehouse làm nguồn cảnh báo vận hành: sai, chỉ để báo cáo.
4. tc-services lọc khách theo AM: sai, lọc ở BFF (`services/farmhub/internal/modules/customer/customer_auth.go:50-79`).
5. Quên thử lại: bên nhận phải chống trùng.
```

### Phần 3. Một ticket thật đã đóng

Trong 10 phút, nói:

| Câu hỏi | Nhìn vào |
|---|---|
| Hệ thống nào bị chạm | Thư mục trong PR |
| Bản ghi nào đổi, ai sở hữu | Model, bảng trong PR |
| Ai khác đọc bản ghi | Bên gọi API, nghe sự kiện, đọc thẳng database |
| Ai vỡ mà CI không thấy | Các bên đọc ở trên |

### Dành cho mentor

```reveal
title: Mentor chấm theo gì
**Đạt khi đủ ba điều:** quiz từ 12/15; sơ đồ đạt bốn tiêu chí; ticket chỉ đúng hệ thống và chủ dữ liệu.

| Tiêu chí sơ đồ | Đạt khi |
|---|---|
| Chủ mỗi bản ghi | Đúng chủ theo `arch:system-map.md` |
| Contract mỗi cạnh | Mỗi mũi tên nói kiểu gọi |
| Chỗ hỏng, thử lại | Một bước nói hệ quả khi lỗi |
| Đường chạy trên prod | Đúng đường và cờ quyết định |

Product: thay "contract mỗi cạnh" bằng "màn hình và vai trò mỗi bước".

Ticket đạt khi kể cả bên đọc thẳng database (tc-services đọc FarmGate, FarmNet; warehouse); thiếu thì hỏi lại một lần trước khi chấm trượt.

Chưa đạt: làm lại tiêu chí trượt với luồng khác trong tuần; ticket thật chờ tới khi đạt.
```

## Kiểm tra

Mốc đạt: **12/15**. Mỗi giải thích ghi bài cần ôn.

```quiz
? Trên prod, trạng thái giải ngân về FarmNet bằng gì?
- Sự kiện order.disbursement.settled
+ FarmLink ghi ngược bằng XML-RPC
- FarmNet gọi gRPC mỗi phút
! Prod để `FARMNET_DISBURSEMENT_APPLY=false` (`services/farmnet/.env.prod.example:125`); ôn [Một khoản giải ngân](#l-flow-disbursement-story).

? Ai sở hữu danh sách khách hàng gốc?
- FarmHub, AM tạo, sửa khách ở đó
- FarmNet, mọi đơn gắn với khách
+ tc-services; bên khác giữ field riêng
! `arch:system-map.md:65`; ôn [Ai sở hữu dữ liệu nào](#l-data-ownership).

? DR đã confirmed. Ai quyết sang disbursed, paid?
+ FarmLink, rồi báo về FarmNet
- FarmNet, khi Treasury bấm nút
- tc-services, khi tính lại dư nợ
! FarmNet chỉ sở hữu tới `confirmed` (`services/farmnet/src/farmnet_event_bus/constants.py:181-184`); ôn [Một khoản giải ngân](#l-flow-disbursement-story).

? Ai sở hữu DPD của giải ngân nội địa?
- FarmNet, DR có trường riêng
+ tc-services, theo lịch Việt Nam
- FarmLink, nhận tiền trả nợ
! `services/tc-services/internal/disbursement/domain/dpd.go:98-108`; DPD FarmNet có thể lệch một ngày; ôn [Khách trả nợ, quá hạn và thu hồi](#l-flow-repayment-story).

? Dư nợ gốc ở đâu, trên FarmNet là gì?
- Gốc ở FarmNet; FarmLink chép lại
- Gốc ở warehouse; bên khác chép
+ Gốc ở FarmLink; FarmNet giữ bản chép
! Tính ở FarmLink (`services/farmlink/src/farmlink_disbursement/models/disbursement.py:503-522`); ôn [Khách trả nợ, quá hạn và thu hồi](#l-flow-repayment-story).

? Credit Ops bấm Return trên request duyệt đơn. Request đi đâu?
+ Thành returned, về người lập sửa
- Leo lên bậc duyệt cao hơn
- Bị huỷ, mở cơ hội mới
! Gửi lại mở request mới (`services/farmgate/salefarmgate/farmdigital_crm/models/order_approval.py:395-398`); ôn [Thương vụ xuất khẩu trên FarmGate](#l-flow-export-op-story).

? Đơn FarmGate vừa đổi. tc-services biết bằng gì?
- Nghe farmgate.order.changed
- FarmGate gọi gRPC báo
+ Đọc thẳng database, chỉ đọc
! Pool chỉ đọc (`services/tc-services/internal/order/infrastructure/repository/farmgate_order_repository.go:18-24`); ôn [Thương vụ xuất khẩu trên FarmGate](#l-flow-export-op-story).

? Kéo màu bật, tc-services quá giờ khi AM bấm Next?
- FarmGate tự chấm rồi cho đi
+ Báo lỗi, đơn đứng ở Negotiation
- Sang Contract, màu bổ sung sau
! Fail closed (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2840-2860`); ôn [Thương vụ xuất khẩu trên FarmGate](#l-flow-export-op-story).

? FarmGate tự thanh toán xuất khẩu. Theo bản đồ là gì?
- Thiết kế đúng, không cần FarmLink
+ Known deviation khỏi luật chạy tiền
- Lỗi tạm, tự mất khi nâng cấp
! `arch:system-map.md:170-172`; ôn [33 nguyên tắc kiến trúc](#l-architecture-principles).

? Local mới dựng, người gửi tự Approve phiếu chi?
+ Đi qua, tách quyền chỉ chạy khi bật cờ
- Bị chặn, tách quyền chạy mọi nơi
- Bị chặn, người gửi không có quyền
! `farmdigital_buy.enforce_payment_sod` mặc định không đặt (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2377`); ôn [Tiền xuất khẩu trên FarmGate](#l-flow-export-money-story).

? AM từ chối hợp đồng ở To Approval. SO sang gì?
- refused, từ chối thông thường
- draft, để BO sửa
+ cancel, vì đã qua To Review
! Chỉ rời `draft`, `to_review` mới là `refused` (`services/farmnet/src/agreement/models/agreement.py:1084-1115`); ôn [Đơn nội địa đi qua FarmNet](#l-flow-domestic-order-story).

? AM mở khách của AM khác trên FarmHub. Ai trả 403?
- tc-services, lọc theo người dùng
+ BFF, sau khi đọc AM phụ trách
- Trang web, loader tự ẩn
! `services/farmhub/internal/modules/customer/customer_auth.go:50-79`; ôn [Một buổi sáng của AM](#l-flow-am-day-story).

? Vì sao bên nhận ghi mã sự kiện đã xử lý?
- Để warehouse đọc lại lịch sử
+ Sự kiện có thể tới hơn một lần
- Service Bus xoá sự kiện ngay
! Không chống trùng thì thành hai hiệu ứng; ôn [Các service nói chuyện với nhau thế nào](#l-integration-patterns).

? Cảnh báo quá hạn từ mart warehouse được không?
- Được, mart cập nhật mỗi 30 phút
- Được, nếu chỉ gửi nội bộ
+ Không, vận hành không dựa warehouse
! Lấy từ hệ thống sở hữu số quá hạn; ôn [Một con số đi từ Odoo lên dashboard](#l-flow-number-story).

? Handbook và code khác bậc duyệt. QA test theo đâu?
+ Code đang chạy, ghi khác biệt thành câu hỏi
- Handbook, để test đỏ tới khi sửa
- Bỏ qua tới khi có người quyết
! Code là hành vi người dùng đang dựa vào; ôn [Khi handbook và code khác nhau](#l-handbook-vs-code).
```

## Đọc thêm

- `arch:system-map.md`: nguồn chấm phần vẽ lại và ticket.
- `arch:principles.md`: đọc lại nhóm sở hữu dữ liệu, độ tin cậy.
- [Các service nói chuyện với nhau thế nào](#l-integration-patterns): kiểm contract từng cạnh.
