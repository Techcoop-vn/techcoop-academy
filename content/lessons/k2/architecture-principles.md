---
id: architecture-principles
title: 33 nguyên tắc kiến trúc, gom thành 9 nhóm
level: theory
kind: reference
minutes: 9
roles: [all]
prereq: [integration-patterns]
summary: Bảng tra 33 nguyên tắc kiến trúc theo 9 nhóm của file gốc, mỗi nhóm một ví dụ đúng và một chỗ lệch có thật đã gặp ở S2, gắn với rủi ro business đã học ở phần Business.
owner_team: platform
verified: 2026-11-26
goals:
  - Với một điều đã thấy ở S2, gọi đúng nhóm và số nguyên tắc nó áp dụng
  - Kể một known deviation cho mỗi nhóm có deviation, và nguyên tắc nó lệch
  - Nối một nguyên tắc với rủi ro business nó chặn, ví dụ chống trùng với giải ngân hai lần
sources:
  - arch:principles.md
  - arch:system-map.md
  - arch:verification.md
---

## Khởi động

Ba điều đã thấy ở S2: đoán nhóm và số nguyên tắc trước khi mở.

```reveal
title: 1. Dashboard trễ 30 phút, không màn vận hành nào đọc warehouse.
Contract, nguyên tắc 11: chỉ tc-services đọc database chéo; warehouse chỉ để báo cáo (`arch:principles.md:38-40`).
```

```reveal
title: 2. FarmHub nhận sự kiện đổi AM hai lần, giao khách một lần.
Độ tin cậy, nguyên tắc 32: lặp không tạo hiệu ứng lặp (`arch:principles.md:108-110`).
```

```reveal
title: 3. tc-services nhận ra bên gọi qua tên trong client certificate.
Bảo mật, nguyên tắc 20: mỗi lời gọi nội bộ mang danh tính riêng (`arch:principles.md:71-73`).
```

## Hiểu

### Chín nhóm, ba mươi ba số

Review trích theo số; nhớ nhóm và khoảng số là đủ tra.

```tree
title: arch:principles.md
33 nguyên tắc | đủ ngắn để trích trong review
  Vấn đề trước (1–2) | vấn đề đã thống nhất
  Dùng lại trước khi xây (3–4) | chứng minh cái có sẵn không làm được
  Logic sống cùng dữ liệu (5–8) | luật ở chủ dữ liệu; không dự phòng
  Contract (9–13) | trong code; ai đọc DB; ai chạy tiền
  File (14–19) | link SAS ngắn hạn; kiểm sau khi tải
  Bảo mật (20–27) | danh tính; tách môi trường; webhook ký
  AI (28) | mọi lời gọi model qua ai-service
  An toàn thay đổi (29–31) | đảo được; Key Vault; Terraform
  Độ tin cậy (32–33) | không hiệu ứng lặp; timeout có chủ đích
```

### Bảng tra

"Chưa có": Known deviations chưa liệt kê deviation nào cho nhóm.

| Nhóm | Ý chính | Ví dụ đúng đã gặp | Lệch có thật |
|---|---|---|---|
| Vấn đề trước (1–2) | Nêu vấn đề; trừu tượng khi có nhu cầu thứ hai (`arch:principles.md:6-10`) | Job, rồi Approach, rồi Details (`arch:verification.md:23-35`) | Chưa có |
| Dùng lại trước khi xây (3–4) | Chứng minh cái có sẵn không làm được (`arch:principles.md:12-16`) | FarmGate sẽ xin FarmLink giải ngân (`arch:system-map.md:140-142`) | Chưa có |
| Logic sống cùng dữ liệu (5–8) | Luật ở chủ; giao diện không giữ luật; không dự phòng (`arch:principles.md:18-26`) | FarmGate chặn khi tc-services lỗi (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:2840-2853`) | Deviation 1: bộ chấm mô phỏng (`arch:system-map.md:167-169`) |
| Contract (9–13) | Trong code; chỉ tc-services đọc chéo; chỉ FarmLink chạy tiền (`arch:principles.md:28-49`) | Sự kiện cho Cerify chỉ mang ID (`services/farmgate/docs/farmgate-sync-events.md:1-9`) | Deviation 2: FarmGate tự giải ngân xuất khẩu (`arch:system-map.md:170-172`) |
| File (14–19) | Link SAS; kiểm sau khi tải; lưu key, không URL (`arch:principles.md:51-68`) | Kiểm byte đầu (`services/tc-services/internal/document/domain/content.go:1-35`) | 3, 4: Odoo giữ file qua server, VNG vStorage; 5: connection string (`arch:system-map.md:173-181`) |
| Bảo mật (20–27) | Danh tính; tách môi trường, tenant; webhook ký; log sạch; dấu vết (`arch:principles.md:70-90`) | Webhook ngân hàng kiểm chữ ký (`services/bank-service/internal/adapters/banks/vpb/notification.go:83-108`) | 6: khoá tĩnh chung; 8: chung một CA (`arch:system-map.md:182-197`) |
| AI (28) | Mọi lời gọi model qua ai-service (`arch:principles.md:92-97`) | Cerify đọc ảnh QC qua ai-service (`arch:system-map.md:152-160`) | 7: FarmHub, FarmNet, FarmLink, FarmGate gọi thẳng (`arch:system-map.md:185-189`) |
| An toàn thay đổi (29–31) | Nói cách đảo; Key Vault; Terraform (`arch:principles.md:99-105`) | Sửa SQL phải chứng minh warehouse thấy (`arch:verification.md:104`) | Chưa có |
| Độ tin cậy (32–33) | Lặp không nhân đôi; timeout không chứng minh ghi hỏng (`arch:principles.md:107-114`) | Bấm lại không tạo yêu cầu thứ hai (`services/farmhub/internal/modules/order/usecase/close_request_usecase.go:122-125`) | Chưa có |

> [!rule] Chạm known deviation thì kéo code về phía nguyên tắc (`arch:system-map.md:164-165`).

### Mỗi nguyên tắc chặn một rủi ro business

Cột "Nếu bỏ qua" là ví dụ minh hoạ.

| Rủi ro (Business) | Nguyên tắc chặn | Nếu bỏ qua |
|---|---|---|
| Sai sót khi thu ([Ổ khoá tiền](#l-money-controls-story)) | "Đã thu" khi khớp dòng ngân hàng (`arch:services/bank-service.md:3-8`) | Đánh dấu tay, khách ứng tiếp dù chưa trả |
| Thông báo thanh toán giả | Webhook ký, chống phát lại (24) | Request giả "đã nhận 2 tỷ" giải phóng hàng |
| Giải ngân hai lần | Không hiệu ứng lặp (32, 33) | Bấm lại, nhà cung cấp nhận hai lần |
| Tiền không đi theo đơn | Chỉ FarmLink chạy tiền (12) | Tiền lô A trả nợ cũ, không ai biết |
| Cấp hạn mức sai ([Từ khách lạ tới đơn đầu tiên](#l-credit-layers-story)) | Không dự phòng; chấm ở tc-services (8) | Công thức cũ cho điểm tốt lúc lỗi |
| Gian lận nội bộ | Dấu vết: ai, gì, khi nào, thay ai (27) | Không biết ai duyệt khoản lớn |
| Một số, hai câu trả lời ([Một con số, năm nghĩa](#l-numbers-story)) | Warehouse khớp ứng dụng (11; `arch:system-map.md:72`) | Hai tỷ lệ quá hạn cho nhà đầu tư |
| Một khách ba bản ghi | tc-services giữ khách gốc (5; `arch:system-map.md:65`) | Tổng dư nợ thật vượt hạn mức |
| Lộ giấy tờ KYC | Không vào log (25, 17) | Ảnh giấy tờ trong log ai cũng đọc |

> [!note] Một agrifintech Indonesia đã sụp vì số đưa nhà đầu tư lớn gấp nhiều lần sổ nội bộ (xem Đọc thêm).

## Làm

Đề xuất trong PR: nhóm, số nguyên tắc, làm hay không?

```reveal
title: 1. "tc-services chậm; FarmGate tự chấm màu bằng công thức cũ khi quá 5 giây."
Không: nguyên tắc 8, kéo deviation 1 xa thêm; đúng là timeout, thử lại có chính sách (33).
```

```reveal
title: 2. "Thêm endpoint HTTP để FarmNet báo FarmHub khi đơn đổi trạng thái."
Nguyên tắc 13: dùng sự kiện đơn đã có trên Service Bus, bên nhận chống trùng (32).
```

```reveal
title: 3. "Cho anchor-server gọi FarmHub bằng API key chung."
Không: nguyên tắc 20 cấm khoá tĩnh chung cho tích hợp mới; chiều ngược đã là deviation 6.
```

```reveal
title: 4. "Script sửa trạng thái 500 khoản giải ngân, chạy một lần trên production."
Nguyên tắc 29, 27: nói cách đảo, ai chạy, khi nào; chạy lại không đổi kết quả (`arch:verification.md:104`).
```

```reveal
title: 5. "Lưu URL ảnh QC đầy đủ vào database."
Không: nguyên tắc 18 lưu object key; cần thì xin link ký ngắn hạn (19).
```

## Kiểm tra

```quiz
? "Không dự phòng tính đáp án khác" thuộc nhóm nào?
- Độ tin cậy, vì nói về lúc lỗi
+ Logic sống cùng dữ liệu, số 8
- An toàn thay đổi, vì đảo được
! Chủ không trả lời thì thất bại hiện ra.

? FarmGate tự thanh toán xuất khẩu lệch nguyên tắc nào?
- 11, chỉ tc-services đọc chéo
- 28, model qua ai-service
+ 12, chỉ FarmLink chạy tiền
! Known deviation 2; hướng là xin FarmLink giải ngân.

? Nhóm nào chưa có known deviation?
- Bảo mật, đã dùng mutual TLS
+ Độ tin cậy, 32 và 33
- File, đã qua link SAS
! Bảo mật có deviation 6, 8, 9, 10; File có 3, 4, 5.

? "Giải ngân hai lần" bị chặn bởi nguyên tắc nào?
+ 32, 33: không lặp, thử lại có chủ đích
- 20, 21: danh tính, tách môi trường
- 14, 15: link ký, kiểm sau khi tải
! Timeout không chứng minh lần ghi trước thất bại.
```

## Đọc thêm

- `arch:principles.md`: bản gốc; tra theo số khi review.
- `arch:system-map.md:162-212`: Known deviations và hướng đóng.
- [SCMP về eFishery](https://www.scmp.com/news/asia/southeast-asia/article/3295771/indonesias-us14-billion-fish-start-faked-most-sales-report-claims): vì sao số phải khớp tiền thật.
