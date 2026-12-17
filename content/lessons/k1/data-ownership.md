---
id: data-ownership
title: Ai sở hữu dữ liệu nào
level: theory
kind: concept
minutes: 7
roles: [all]
prereq: [system-map]
summary: Bảng chủ sở hữu của tám miền dữ liệu dùng chung, bản ghi khác thực thi ở chỗ nào, và vì sao luật phải nằm cùng chỗ với dữ liệu.
owner_team: farmgate
verified: 2026-11-26
goals:
  - Nêu chủ sở hữu của khách hàng, đơn nội địa, đơn xuất khẩu, giải ngân, tín dụng, nhân viên, đăng nhập, sản phẩm
  - Tách bản ghi giải ngân khỏi việc chuyển tiền và nói hệ thống nào làm từng phần
  - Xếp một luật nghiệp vụ mới vào đúng hệ thống, và nhận ra khi một đề xuất vi phạm luật "logic ở cùng dữ liệu"
sources:
  - arch:system-map.md
  - arch:principles.md
  - arch:services/cerify.md
---

## Khởi động

```reveal
title: Ai được đọc thẳng database hệ thống khác, đọc database nào?
tc-services, đọc `salefarmgate` của FarmGate, chỉ đọc, để lấy đơn. Xem [Bản đồ hệ thống](#l-system-map).
```

```reveal
title: FarmNet báo FarmHub đơn đổi trạng thái bằng gì?
Sự kiện `order.changed` trên Service Bus; FarmHub không đọc database FarmNet.
```

## Hiểu

### Ai là chủ của từng miền

**Chủ sở hữu** giữ bản gốc và quyết định luật. Bên khác giữ thêm dữ liệu riêng hoặc bản xem, không giữ bản gốc cạnh tranh.

```map
focus: tc-services, farmnet, farmgate, farmlink, cerify, frappe
caption: Sáu hệ thống làm chủ phần lớn dữ liệu dùng chung.
```

| Miền | Chủ sở hữu | Bên khác giữ gì |
|---|---|---|
| Khách hàng, đối tác | tc-services; Cerify giữ khách workspace riêng | Field trên `res.partner`, hồ sơ tín dụng |
| Đơn mua bán | FarmNet nội địa; FarmGate xuyên biên giới | Bản xem, tham chiếu |
| Giải ngân | Bản ghi: chủ đơn. Thực thi: FarmLink | FarmGate chưa qua FarmLink (deviation 2) |
| Tín dụng, chấm điểm | tc-services, không dự phòng | FarmLink, FarmGate gọi tc-services |
| Tổ chức, nhân viên | tc-services | Frappe giữ nhân sự từng người |
| Đăng nhập, phân quyền | Từng service tự giữ login, RBAC | Không có định danh dùng chung |
| Sản phẩm, mã HS | tc-services; Cerify giữ sản phẩm riêng | Mỗi hệ thống giữ thêm |
| Doanh thu, phải thu, quá hạn | Không có chủ duy nhất | Số phải khớp; lệch là lỗi |

Workspace FarmGate quản lý là ngoại lệ của Cerify. Nguồn: `arch:system-map.md:61-72`.

### Bản ghi khác thực thi

```facts
title: Một khoản giải ngân có hai phần
Bản ghi :: chủ đơn giữ, đã duyệt
+ Thực thi :: FarmLink chuyển tiền thật
```

| | Bản ghi | Thực thi |
|---|---|---|
| Đơn nội địa | FarmNet (`services/farmnet/src/farmnet_sale_order/models/disbursement.py`) | FarmLink, ghi ngược về FarmNet (`services/farmlink/src/farmnet/models/client.py`) |
| Xuyên biên giới | FarmGate | Hôm nay FarmGate tự làm; kế hoạch: FarmLink (`arch:system-map.md:140-142`) |

Bên dưới FarmLink là bank-service (`arch:principles.md:41-44`).

### Luật nằm cùng chủ

| Luật | Nghĩa là | Nguồn |
|---|---|---|
| Logic ở cùng dữ liệu | Bên khác gọi chủ, không viết lại | `arch:principles.md:19-21` |
| Giao diện không chứa luật | Luật không nằm trong giao diện | `arch:principles.md:24` |
| Không fallback | Chủ im thì báo lỗi | `arch:principles.md:25-26`; lệch: deviation 1 |
| Chỉ tc-services đọc database khác | Warehouse chỉ đọc, chỉ báo cáo | `arch:principles.md:38-40` |
| Workspace Cerify là của khách | Không chia sẻ giữa workspace | `arch:services/cerify.md:25-28` |

```seq
title: Bẫy: chủ không có nghĩa chỉ một bên ghi
actors: fg=FarmGate | tcs=tc-services
fg -> tcs: Đẩy đối tác mỗi khi lưu @ services/farmgate/salefarmgate/farmdigital_partner/models/partner_sync.py:1-20 :: FarmGate ghi, tc-services vẫn là chủ.
tcs --> fg: Chỉ nhận field bên gọi được ghi @ services/tc-services/internal/customer/domain/write_whitelist.go:8-19 :: Xét theo danh tính mTLS, không theo lời bên gọi.
```

## Làm

Luật nên nằm đâu, có vi phạm gì không?

```reveal
title: 1. Web FarmGate chặn "Gửi duyệt" khi biên dưới 5%, tính trong trình duyệt.
Vi phạm principle 7: luật nằm ở addon Odoo phía server, web chỉ hiện lý do (`arch:services/farmgate.md:9-12`).
```

```reveal
title: 2. Chép công thức phân hạng khách sang FarmHub cho nhanh.
Không: phân hạng thuộc tc-services (`services/tc-services/internal/scoring/domain/tier.go:100-109`), FarmHub gọi và hiển thị.
```

```reveal
title: 3. tc-services im, FarmGate tự tính màu rủi ro.
Vi phạm principle 8; khi cờ bật, FarmGate chặn với "Order risk result unavailable" (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2846-2862`).
```

```reveal
title: 4. Màn duyệt giải ngân đọc dư nợ từ warehouse.
Không: luồng vận hành không dựa vào warehouse (principle 11); lấy dư nợ từ FarmLink qua contract.
```

```reveal
title: 5. Khách Cerify đổi tên công ty trong workspace của họ.
Được; riêng workspace FarmGate quản lý thì field FarmGate sở hữu bị khoá (`arch:system-map.md:143-151`).
```

## Kiểm tra

```quiz
? Ai sở hữu danh sách khách hàng gốc?
- FarmNet, vì khách chủ yếu nội địa
+ tc-services; bên khác giữ thêm field
- Mỗi hệ thống giữ bản gốc riêng
! Bên khác giữ thêm field, không giữ bản gốc (`arch:system-map.md:65`).

? Giải ngân đơn nội địa: bản ghi ở đâu, ai chuyển tiền?
- Cả hai đều ở FarmLink
- Bản ghi ở tc-services, FarmNet gọi ngân hàng
+ Bản ghi ở FarmNet, FarmLink chuyển tiền
! Bản ghi ở chủ đơn; chuyển tiền là việc FarmLink (`arch:principles.md:41-44`).

? Warehouse và FarmHub lệch số dư nợ cùng ngày. Kết luận?
- Tin warehouse, nguồn của báo cáo
+ Là lỗi, phải sửa cho khớp
- Cả hai đúng, mỗi bên một định nghĩa
! Không có chủ duy nhất nên lệch là lỗi (`arch:system-map.md:72`).

? "tc-services lỗi thì FarmLink tự chấm điểm tạm" vi phạm gì?
- Chỉ tc-services đọc database khác
+ Không fallback; chủ im thì báo lỗi
- Giao diện không chứa luật
! Principle 8 (`arch:principles.md:25-26`); chấm điểm thuộc tc-services (`arch:system-map.md:68`).
```

## Đọc thêm

- `arch:system-map.md`: "Shared domains", đọc trước khi review thay đổi nhiều hệ thống.
- `arch:principles.md`: các luật hay bị trích trong review.
- `services/farmgate/docs/farmgate-sync-events.md`: FarmGate báo Cerify bằng sự kiện chỉ chứa id.
