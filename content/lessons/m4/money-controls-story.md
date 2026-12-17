---
id: money-controls-story
title: "Ổ khoá tiền: vì sao một người không được làm hết"
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [cast-story, books-101-story]
scene: money-controls
summary: Một phiếu chi 800 triệu đi qua bốn người, và chỉ thành "Đã trả" khi khớp bằng chứng từ ngân hàng. Tách quyền là gì và dev, QA phải giữ gì.
owner_team: academy
verified: 2026-11-26
fact_owner: Finance Ops
goals:
  - Kể tên bốn khâu phải tách nhau (phê duyệt, giữ tiền, ghi sổ, đối soát) và ai giữ từng khâu trong một phiếu chi
  - Giải thích vì sao "đã bấm chuyển" chưa phải "đã trả", và phân biệt hai nguồn bằng chứng (dòng ngân hàng đẩy vào, giấy báo nhập tay)
  - Nhận ra ba dấu hiệu của một phiếu chi đáng ngờ
  - Nêu bốn điều dev và QA không được làm với luồng tiền
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md
---

## Làm

```reveal
title: 1. Phiếu chi 800: ai giữ bốn khâu phải tách nhau?
| Khâu | Ai giữ |
|---|---|
| Phê duyệt | Người duyệt; thêm BOD khi vượt hạn mức |
| Giữ tiền | Treasury, người bấm chuyển |
| Ghi sổ | Kế toán |
| Đối soát | Người khác Treasury (DO); khớp mới Đã trả |

BO chỉ đề nghị, không giữ khâu nào.
```

```reveal
title: 2. Giấy báo chậm hai ngày; đề xuất nút "Đánh dấu đã trả" cho Treasury?
Sai: gộp giữ tiền với đối soát; chậm hai ngày là chi phí chấp nhận được.
```

```reveal
title: 3. QA test luồng duyệt: một tài khoản vừa tạo vừa duyệt?
Dùng ít nhất hai người dùng test; phần mềm cho tự duyệt là lỗi cần báo.
```

```reveal
title: 4. Tài khoản nhận vừa đổi, là cá nhân, NCC nhắn "cần gấp hôm nay"?
Dừng phiếu, xác minh qua đầu mối cũ, không qua tin nhắn mới: kiểu giả danh NCC thường gặp.
```

## Kiểm tra

```quiz
? Treasury đã bấm chuyển 800. Phiếu "Đã trả" chưa?
- Rồi, tiền đã rời tài khoản
+ Chưa, phải khớp bằng chứng ngân hàng
- Rồi, nếu người duyệt xác nhận
! Đã trả do hệ thống đặt khi khớp, không ai bấm tay.

? Xuất khẩu, giấy báo nhập tay hoặc tải file. Bằng chứng tiền đi?
- Trạng thái Đã trả trên phiếu
- Treasury xác nhận trong chat
+ File gốc cùng lịch sử sửa
! Nội địa thì dòng ngân hàng đẩy vào bị khoá, không ai sửa được.

? Treasury bấm lại một lệnh 800. Ai bắt nhanh nhất?
- Người duyệt phiếu 800
+ Đối soát sao kê, thừa một dòng
- Kế toán, khi khoá sổ tháng
! Đối soát hằng ngày chỉ ra ngay trong ngày.

? Cho Treasury thêm quyền duyệt "để đỡ chờ" là thay đổi gì?
- Giao diện nhỏ, review code là đủ
- Tối ưu hiệu năng luồng duyệt
+ Kiểm soát nội bộ, nghiệp vụ phải duyệt
! Nó phá đúng ổ khoá chuỗi bốn người dựng lên.
```

## Đọc thêm

- [Kansas State University, Internal Audit: control activities](https://www.k-state.edu/internalaudit/internal-controls/activity.html): vì sao tách bốn khâu.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/trade-risk-awareness-and-escalation.md`: đề nghị không phải phê duyệt.
- [Thư viện Pháp luật: mẫu bảng kê mua hàng](https://thuvienphapluat.vn/phap-luat-doanh-nghiep/bai-viet/mau-bang-ke-mua-hang-hoa-2026-dang-ap-dung-18168.html): mua nông hộ không hoá đơn VAT thì dùng bảng kê thu mua (lâu nay mẫu 01/TNDN, bài ghi mẫu mới từ 2026); hỏi Kế toán mẫu đang dùng.
