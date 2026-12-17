---
id: org-map
title: "Bản đồ tổ chức: vùng, hub, người ngoài biên chế, hội đồng"
level: foundation
kind: reference
minutes: 7
roles: [all]
prereq: [people-roles-story]
summary: Bảng tra về cách TechCoop chia địa bàn (vùng, khu vực, hub), ba cấp AM1, AM2, AM3 và chỗ chúng trùng chữ, những người làm cùng công ty nhưng không trong biên chế, và sáu hội đồng.
owner_team: people-platform
verified: 2026-11-26
goals:
  - Đặt một tỉnh vào đúng vùng và khu vực, và nói vì sao vùng được chia theo giờ lái xe
  - Nhận ra khi nào AM2 hay AM3 trong một tài liệu là trưởng khu vực, trưởng hub, hay một cấp duyệt đơn xuất khẩu
  - Phân biệt S100, CTV, QC100 và chương trình CDO, và chọn đúng hội đồng cho một việc
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/leadership-and-org-structure.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/governance-and-committees.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/global-order-approval-authority.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/s100-management-policy.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/cdo-program.md
  - dwh:docs/glossary.md
---

## Khởi động

```reveal
title: 1. Đơn sắn lát bài trước qua những bàn nào?
AM → Biz Ops → Credit Ops → OM → QC → Kế toán và Treasury; bài này nói họ ngồi đâu, ai đứng trên.
```

```reveal
title: 2. Khoản lớn quá hạn lâu đưa lên đâu?
Hội đồng Thu hồi nợ, một trong sáu hội đồng (bảng dưới).
```

## Hiểu

### Địa bàn: vùng, khu vực, hub

Chia theo giờ lái xe để sự cố ở đâu cũng có người tới trong 8 giờ làm việc.

```tree
title: Địa bàn của TechCoop, từ trên xuống
Công ty | Việt Nam và quanh Mekong
  Vùng (R) | khoảng 6 giờ xe; AM1, Trưởng Vùng
    Khu vực (A) | khoảng 3 giờ xe, thường 4 mỗi vùng; AM2
      Tỉnh và hub | AM3, Trưởng Hub
        Hub | điểm chính ở địa phương, có cấp
          Spoke | điểm vệ tinh, báo về một hub
```

| Vùng | Nơi | Ví dụ khu vực | Nông sản chính |
|---|---|---|---|
| R1 | Bắc Bộ | A1 Hà Nội, Hải Phòng, Quảng Ninh... | quế, vải, nhãn, chè, hồi, sắn |
| R2 | Trung Bộ, Tây Nguyên | A7 Gia Lai; A8 Đắk Lắk, Khánh Hoà | cà phê, sầu riêng, tiêu, ớt, chanh dây |
| R3 | Đông Nam Bộ | A10 TP. Hồ Chí Minh; A12 Tây Ninh | điều, sắn, cà phê, sầu riêng, chuối, thanh long, cao su |
| R4 | Tây Nam Bộ | A13 Cần Thơ; A15 Đồng Tháp | thuỷ sản, lúa gạo, dừa, xoài, thanh long, sầu riêng |
| R5 trở đi | Campuchia (R5), Lào (R6, R7), Thái Lan (R8–R10), Vân Nam và Quảng Tây, Trung Quốc (R11, R12) | nhiều vùng chưa chia khu vực | sắn, sầu riêng đông lạnh, cà phê |

Sấy sắn Tây Ninh ở A12, R3; cà phê Đắk Lắk ở A8, R2.

> [!note] Tài liệu cũ chỉ biết R1–R4 (có nơi thêm R5, R6); vùng lớn hơn 4 thì đối chiếu handbook R1–R12.

| Chữ **hub** | Nghĩa |
|---|---|
| (1) | Văn phòng địa phương có spoke; bài Business chỉ dùng nghĩa này |
| (2) | Bàn xuất khẩu theo mặt hàng, trong dữ liệu xuất khẩu |
| (3) | Tiền tố tên một loại bảng trong kho dữ liệu |

### AM1, AM2, AM3: cùng chữ, khác người

| Chữ | Mạng lưới nội địa | Bảng duyệt xuất khẩu (handbook) | Phần mềm duyệt xuất khẩu |
|---|---|---|---|
| AM1 | Trưởng Vùng | CCO, Head of Global Trade | Head of Global Trade |
| AM2 | Trưởng Khu vực | Head of Exim (có chỗ ghi Head of Global Sales): duyệt Vàng | Head of Exim |
| AM3 | Trưởng Hub | Duyệt đơn Xanh | Đã bỏ cấp này |

> [!trap] Cùng chữ AM2, ba tài liệu chỉ hai người khác nhau: xác định nội địa hay xuất khẩu trước khi viết luật duyệt.

### Người làm cùng công ty nhưng không trong biên chế

| Tên | Là ai | Được, không được |
|---|---|---|
| S100 | Sale Partner: cá nhân (không bao giờ là công ty), bán thời gian, đưa nhà cung cấp, người mua vào đơn **quốc tế** | Có email, Slack; thù lao chế độ S100. Không cam kết thay công ty, không hứa hạn mức, điều khoản |
| CTV | Cộng tác viên: (1) bán hàng, đếm chung với AM; (2) người kiểm hàng trong báo cáo QC | Đọc theo ngữ cảnh báo cáo |
| QC100 | Đội kiểm hàng: QC hiện trường, kỹ thuật, giao hàng | Hồ sơ ghi tỉnh, mặt hàng kiểm được |
| CDO | Chief Digital Officer (từ 1/2026): học bổng, cố vấn, thực tập; người kế nghiệp cho doanh nghiệp gia đình, HTX | Khác "CDO as a Service" (tư vấn kế nhiệm) |

### Sáu hội đồng (từ tháng 2/2026)

| Hội đồng | Quyết hoặc giám sát |
|---|---|
| Nhân sự | Nhân sự cấp cao, việc quan trọng |
| Chuyển đổi số | Sáng kiến số hoá toàn tập đoàn |
| Giám sát tuân thủ tài chính và vận hành | Phát hiện sớm sai lệch, rủi ro |
| Tài chính | Hạn mức tín dụng, rủi ro danh mục |
| Thu hồi nợ | Quá hạn, khó đòi, tranh chấp |
| ESG | Môi trường, xã hội, quản trị |
| Kinh doanh, Kiểm soát ngân sách (cũ) | Đã đóng; đừng gửi việc theo sơ đồ cũ |

> [!note] Thành viên và quy chế hiện hành do PMO giữ; khác bản PMO thì bản PMO đúng.

> [!rule] R&C (Risk & Compliance) phủ quyết được đơn rủi ro "luồng đen" (cấm vận, trừng phạt, rửa tiền, gian lận), dù kinh doanh đã duyệt
> Chính sách trong handbook; phần mềm thể hiện tới đâu thì đọc code.

## Làm

```reveal
title: 1. Ticket ghi "đơn Vàng cần AM2 duyệt". Hỏi lại gì?
Nội địa hay xuất khẩu: AM2 xuất khẩu là Head of Exim, nội địa là Trưởng Khu vực.
```

```reveal
title: 2. S100 hứa khách "được trả chậm 60 ngày"?
S100 không được hứa; AM báo khách lời hứa đó không có giá trị.
```

```reveal
title: 3. Tăng hạn mức 1 lên 2 tỷ, và khoản quá hạn 120 ngày tranh chấp: hội đồng nào?
Tăng hạn mức: **Tài chính**; khoản tranh chấp: **Thu hồi nợ**.
```

```reveal
title: 4. Báo cáo QC ghi "CTV: anh B". Bán hàng hay kiểm hàng?
Kiểm hàng.
```

## Kiểm tra

```quiz
? Vì sao một vùng rộng khoảng 6 giờ lái xe?
- Mỗi vùng cùng số khách
+ Tới xử lý sự cố trong 8 giờ
- Trùng ranh giới một tỉnh lớn
! Khu vực khoảng 3 giờ, cùng lý do.

? Ở mạng lưới nội địa, AM3 là ai?
- Người duyệt đơn Xanh xuất khẩu
- Head of Exim, duyệt đơn Vàng
+ Trưởng Hub, dưới Trưởng Khu vực
! "Duyệt đơn Xanh" là nghĩa xuất khẩu, phần mềm đã bỏ.

? S100 được làm điều nào?
- Hứa khách một hạn mức
+ Giới thiệu người mua đơn quốc tế
- Ký hợp đồng thay công ty
! S100 không cam kết thay công ty.

? Đơn đã duyệt đủ cấp, người mua bị trừng phạt. Ai dừng được?
- CEO, cấp duyệt cao nhất
- Không ai, đã duyệt đủ
+ R&C, quyền phủ quyết luồng đen
! Handbook cho R&C phủ quyết khi có rủi ro luồng đen.
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/leadership-and-org-structure.md`: đủ 12 vùng, khu vực, nông sản.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/governance-and-committees.md`: sáu hội đồng, quy chế.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/s100-management-policy.md`: năm cấp S100; nghĩa thứ ba của AM.
