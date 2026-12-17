---
id: qa-test-model
title: Từ câu chuyện nghiệp vụ tới mô hình kiểm thử
level: advanced
kind: concept
minutes: 10
roles: [qa, pm]
prereq: [deal-goes-wrong-story, cp-khung]
summary: Biến một câu chuyện Business thành mô hình kiểm thử sáu chiều (trạng thái, vai trò, sự kiện, thời gian, dữ liệu, cấu hình), xếp oracle theo thứ bậc, rồi chọn ô để test theo rủi ro tiền và quyền.
owner_team: farmnet-farmlink
verified: 2026-12-02
goals:
  - Dựng được bảng sáu chiều cho một luồng tiền, có cột cấu hình ghi tên cờ và giá trị
  - Chỉ ra oracle của một kết quả theo thứ bậc ngân hàng, hệ thống sở hữu, view dẫn xuất
  - Xử lý được ô oracle xung đột, ví dụ DPD của FarmNet khác DPD của tc-services
  - Chọn 5 ô rủi ro nhất của chuỗi giải ngân và viết kỳ vọng cho từng ô
sources:
  - services/farmnet/src/farmnet_sale_order/models/disbursement.py
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - services/tc-services/internal/disbursement/domain/dpd.go
  - arch:verification.md
---

## Khởi động

```reveal
title: Đơn sắn: ngày 40 khách nợ bao nhiêu, quá hạn mấy ngày?
Chi 800, khách nợ 836, hạn ngày 30: ngày 40 dư nợ 836, DPD = 40 − 30 = 10 ([Khi đơn nội địa hỏng](#l-domestic-default-story)).
```

```reveal
title: Ai sở hữu dư nợ, trạng thái DR, số ngày quá hạn?
FarmLink giữ dư nợ, FarmNet giữ DR tới Confirmed, tc-services tính DPD; FarmHub và Connect chỉ hiển thị ([Khách trả nợ](#l-flow-repayment-story)).
```

## Hiểu

Câu chuyện nghiệp vụ là một đường đi; mô hình kiểm thử là mọi đường đi quanh nó, dựng bằng sáu chiều.

```tree
title: Mô hình kiểm thử của đơn sắn quá hạn
Đơn sắn: chi 800, nợ 836, hạn ngày 30 | câu chuyện Business
  Trạng thái | DR draft tới paid
  Vai trò | BO, người duyệt, người settle, AM, khách
  Sự kiện | tới hai lần, sai thứ tự
  Thời gian | hạn trả, 17:00 UTC, cron 2 và 3 phút
  Dữ liệu | trả một phần, factoring, DR paid còn dư nợ
  Cấu hình | cờ nào bật ở môi trường nào
```

| Chiều | Giá trị thật trong code |
|---|---|
| Trạng thái | `action_to_check` kiểm nguồn (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1130-1151`); `action_confirm` không kiểm (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1078`) |
| Vai trò | Ghi `to_check_uid`, `confirm_uid` nhưng không so (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1145-1151`) |
| Sự kiện | FarmLink khoá theo DR, không tạo hai bản (`services/farmlink/src/azure_integration/models/disbursement_event_handler.py:70-100`) |
| Thời gian | DPD theo `Asia/Ho_Chi_Minh` (`services/tc-services/internal/disbursement/domain/dpd.go:98-110`) |
| Dữ liệu | Seed có DR paid còn dư nợ 77 triệu (`integration/seed/demo_org.go:1456-1461`) |

### Chiều cấu hình: giá trị cờ là điều kiện tiên quyết

Kết quả test không ghi giá trị cờ thì không lặp lại được.

| Cờ | Tắt thì | Theo môi trường |
|---|---|---|
| `farmdigital_buy.enforce_payment_sod` | Không tách quyền phiếu chi | Mặc định tắt; bật với `1`, `true`, `yes`, `on`; sudo và `base.group_system` bỏ qua (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2393`) |
| `FARMNET_DISBURSEMENT_APPLY` | Bỏ sự kiện kết quả FarmLink | Local bật, preprod và prod tắt (`services/farmnet/docker-compose.prod.yml:82`) |
| `farmdigital_crm.order_approval_display_only` | Bật: chỉ tô màu, không chặn | Bật trên prod giai đoạn 1 (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3246-3250`) |
| `FEATURE_AGREEMENT_SLACK_NOTIFICATION` | Không có handler hợp đồng đổi | Dev bật, release tắt (`services/farmhub/compose-release.yml:333`) |

> [!trap] "Trên máy tôi tự duyệt được" chưa phải lỗi
> Cờ tắt thì tự duyệt là đúng code (`services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:270-274`); lỗi thật là cờ `1` mà vẫn tự duyệt được ([Cờ đổi hành vi theo môi trường](#l-config-flags-per-environment)).

### Thứ bậc oracle: so với cái gì?

**Oracle** là thứ dùng để nói kết quả đúng hay sai.

```layers
title: Thứ bậc oracle, từ đáng tin nhất xuống
Bằng chứng ngoài :: Sao kê ngân hàng ~ qua bank-service | File giấy báo FarmGate ~ kèm lịch sử sửa
Hệ thống sở hữu :: FarmLink ~ dư nợ | FarmGate ~ phiếu chi | FarmNet ~ DR tới Confirmed | tc-services ~ DPD
View dẫn xuất :: Bản chép FarmNet ~ dư nợ | FarmHub, Connect ~ hiển thị | Mart ~ báo cáo
```

```facts
title: Oracle xung đột: cùng DR, 6 giờ 30 sáng giờ Việt Nam
! 10 ngày :: FarmNet, theo ngày người xem
11 ngày :: Connect, DPD từ tc-services
```

| Bên | Tính theo |
|---|---|
| View dẫn xuất | Là thứ **đang được test**; khớp nhau chỉ chứng minh cùng chỗ đọc |
| FarmNet (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1660-1676`) | Ngày người xem: ứng viên lỗi, ghi múi giờ, giờ chạy |

### Chọn ô theo rủi ro (`arch:verification.md:94-112`)

| Ô chạm | Thứ tự |
|---|---|
| Tiền và quyền | Lên đầu |
| Tiền: đi sai, hai lần, dư nợ sai | Cao |
| Quyền: một người hai bước, RPC vượt giao diện | Cao |
| Chỉ hiển thị | Cuối |

### Lăng kính Product: "người duyệt confirm DR"

| Tiêu chí | Code hôm nay |
|---|---|
| Người confirm khác người To Check: sang confirmed, FarmLink một bản | |
| Người confirm là người To Check: server từ chối | **Chưa** làm |
| DR không ở to_check, confirm bằng RPC: từ chối | **Chưa** làm |

## Làm

### Bài tập: mô hình cho chuỗi giải ngân

Câu chuyện [Một khoản giải ngân](#l-flow-disbursement-story): TechCoop chi 1 tỷ cho HTX, khách trả 1,025 tỷ sau 30 ngày.

| # | Viết ra |
|---|---|
| 1 | Sáu chiều, mỗi chiều 3–5 giá trị; ghi `FARMNET_DISBURSEMENT_APPLY` |
| 2 | Oracle cho: DR confirmed, FarmLink chi 1 tỷ, khách nợ 1,025 tỷ |
| 3 | Năm ô rủi ro nhất, có hai ô "Chưa làm" ở trên |

```reveal
title: Đáp án tham khảo
| # | Ô | Kỳ vọng, oracle |
|---|---|---|
| 1 | Người confirm = người To Check | Code cho qua: ghi lỗi; `to_check_uid`, `confirm_uid` |
| 2 | `action_confirm` bằng RPC khi draft | Code cho qua: ghi lỗi; log RPC |
| 3 | Confirmed tới FarmLink hai lần | Một bản ghi FarmLink |
| 4 | `FARMNET_DISBURSEMENT_APPLY` tắt như prod | Không tự sang approve |
| 5 | Hạn hôm nay, 16:59 và 17:01 UTC | DPD 0 rồi 1; `DPD()` |

Oracle: DR theo `confirm_uid` trên FarmNet; chi 1 tỷ theo dòng sao kê; nợ 1,025 tỷ theo FarmLink, không theo `farmlink_outstanding`.
```

```check
title: Mô hình của bạn đạt khi
- [ ] Đủ sáu chiều, cấu hình có tên cờ và giá trị
- [ ] Oracle ở bậc cao nhất, không lấy FarmHub hay mart
- [ ] Năm ô chạm tiền hoặc quyền
- [ ] Ô code cho qua ghi "cần xác minh"
```

## Kiểm tra

```quiz
? FarmGate local: tự duyệt được phiếu mình tạo. Kết luận đầu?
- Lỗi tách quyền, ghi mức cao ngay
+ Kiểm giá trị cờ enforce_payment_sod trước
- Không lỗi, FarmGate không có luật này
! Cờ mặc định tắt (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2393`).

? FarmHub và mart cùng báo nợ 625. Có oracle chưa?
- Rồi, hai hệ thống độc lập
- Rồi, mart dựng lại mỗi đêm
+ Chưa, oracle là FarmLink và sao kê
! Hai view khớp chỉ chứng minh cùng chỗ đọc.

? FarmNet báo quá hạn 10 ngày, Connect báo 11. Ghi gì?
+ FarmNet là ứng viên lỗi
- Connect là ứng viên lỗi
- Lấy trung bình, hỏi người dùng
! tc-services sở hữu DPD (`services/tc-services/internal/disbursement/domain/dpd.go:98-110`).

? Đặt enforce_payment_sod = '0'. Tách quyền thế nào?
- Bật, '0' khác rỗng là đúng
+ Tắt, chỉ bật với 1, true, yes, on
- Lỗi cấu hình, chỉ nhận true, false
! Xem `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:302-307`.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `arch:verification.md` | Chọn check theo rủi ro |
| `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py` | Vai × trạng thái × cấu hình |
