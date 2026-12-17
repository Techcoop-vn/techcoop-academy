---
id: lab-pm-ticket
title: Viết một ticket team tech làm được ngay
level: practice
kind: lab
minutes: 35
roles: [pm]
prereq: [lab-pm-acceptance, pm-job-approach-details, ref-metrics-dictionary, pm-product-analytics, pm-plane-and-done, lab-pm-field-shadow]
summary: Diễn tập một ticket. Từ một nỗi đau trong ghi chép quan sát, viết Job, Approach, Details trên Plane với hệ thống sở hữu dữ liệu, màn hình bị chạm, chỉ số ghim theo từ điển, tiêu chí chấp nhận theo rủi ro, tín hiệu thành công và cờ phát hành. Mentor review theo rubric của capstone Product.
owner_team: platform
verified: 2026-12-02
goals:
  - Viết Job có người dùng, cách làm tạm hôm nay, kết quả quan sát được và phần ngoài phạm vi
  - Nêu hệ thống sở hữu dữ liệu và màn hình bị chạm, không đề xuất sao chép dữ liệu sang hệ thống khác
  - Ghim mọi con số bằng một định nghĩa trong từ điển chỉ số
  - Viết tiêu chí chấp nhận có kịch bản "không được", tín hiệu thành công có số đích và cờ phát hành
sources:
  - arch:verification.md
  - arch:principles.md
  - dwh:docs/metrics.md
  - services/farmgate/observability/posthog.dashboards.production.json
  - services/farmgate/frontend/src/lib/feature-flags/flags.ts
---

## Khởi động

```reveal
title: Ticket nói "tăng tỷ lệ thu". Vì sao chưa làm được?
Chưa ghim định nghĩa: toàn lịch sử thì khoản đóng kéo lên khoảng 93% (`dwh:docs/metrics.md:251-266`).
```

## Hiểu

"Làm được ngay": kỹ sư không phải hỏi lại câu nào trước khi thiết kế (`arch:verification.md:27-37`).

```tree
title: Một ticket Product trên Plane
Ticket | một nỗi đau, một kết quả
  Job | ai, cần gì, hôm nay làm tạm thế nào
    Kết quả quan sát được
    Ngoài phạm vi
  Approach | sửa nguyên nhân hay vá
    Năng lực đã có
    Phương án đơn giản hơn
  Details ở độ sâu Product | không viết code
    Hệ thống sở hữu dữ liệu
    Chỉ số ghim | theo từ điển chỉ số
    Tiêu chí chấp nhận | có câu "không được"
    Tín hiệu thành công | insight hoặc chỉ số, số đích
    Cờ phát hành | ai thấy trước, khi nào gỡ
```

> [!trap] "Thêm cột X, gọi API Z" là Details của kỹ sư, không phải Approach.

### Một ticket mẫu

Minh hoạ, không phải số thật.

| Phần | Nội dung |
|---|---|
| Job | Người duyệt cần biết khoản nào chờ mình, xử lý trong ngày |
| Approach | Không thấy hàng chờ; dùng trang việc của tôi sau cờ `page-your-work` (`services/farmgate/frontend/src/lib/feature-flags/flags.ts:7-11`) |
| Chỉ số ghim | "Time from VPM created to approved" (`services/farmgate/observability/posthog.dashboards.production.json:2739`) |
| Tiêu chí chấp nhận | Mở thẳng khoản người khác bị server chặn |
| Tín hiệu thành công | Hôm nay 3 ngày, đích dưới 1 ngày, đo lại 4 tuần sau |
| Cờ phát hành | `page-your-work`, gỡ khi đạt đích |

## Làm

```lab
title: Diễn tập một ticket
env: Ghi chép quan sát mentor đã xác nhận không có dữ liệu khách; quyền tạo item Plane ở project mentor chỉ; dashboard PostHog hoặc số minh hoạ mentor đưa
1. Chọn một nỗi đau: việc có cách làm tạm tốn thời gian trong ghi chép, hoặc nỗi đau ở bài Business
= Một câu nỗi đau, kèm buổi quan sát nó đến từ đâu
2. Viết Job: người dùng, việc, cách làm tạm hôm nay, kết quả quan sát được, ngoài phạm vi
= Job đọc được mà không cần biết hệ thống nào
3. Viết Approach: nguyên nhân hay triệu chứng, năng lực đã có, phương án đơn giản hơn và vì sao
= Ít nhất một năng lực đã có được kiểm trong code hoặc bài sản phẩm
? Không biết hệ thống nào đã làm một phần: mở bản đồ hệ thống trước khi hỏi mentor.
4. Viết Details: hệ thống sở hữu dữ liệu, màn hình bị chạm, chỉ số ghim kèm mục trong từ điển
= Mỗi con số có một mục từ điển; không có câu nào đề xuất chép dữ liệu sang hệ thống khác
5. Viết tiêu chí chấp nhận theo rủi ro: ít nhất một câu "không được", có vai, có cách đọc lại
= Mỗi tiêu chí nghiệm thu được như bài nghiệm thu
6. Viết tín hiệu thành công và cờ phát hành
= Tên insight hoặc chỉ số, giá trị hôm nay, đích, ngày đo lại; tên cờ, nhóm thấy trước, điều kiện gỡ cờ
7. Gom thuật ngữ mới; từ chưa có trong từ điển học viện thì định nghĩa một câu, gửi từ điển công ty theo kênh mentor chỉ
= Danh sách thuật ngữ, mỗi từ một định nghĩa
8. Tạo item trên Plane ở project mentor chỉ, dán toàn bộ, gửi mentor review
= Mentor chấm theo rubric bên dưới; sửa theo comment bằng nội dung mới, không xoá lịch sử
```

### Rubric mentor dùng

```check
title: Ticket làm được ngay
- [ ] Job có người dùng, cách làm tạm, kết quả, ngoài phạm vi
- [ ] Approach nói nguyên nhân hay triệu chứng, năng lực đã có
- [ ] Hệ thống sở hữu đúng; không chép dữ liệu
- [ ] Mọi con số ghim vào từ điển chỉ số
- [ ] Tiêu chí có câu "không được" và cách đọc lại
- [ ] Tín hiệu có giá trị hôm nay, đích, ngày đo lại
- [ ] Cờ có tên, nhóm thấy trước, điều kiện gỡ
- [ ] Không dữ liệu khách; thuật ngữ mới đã gửi
```

### Bài tập: sửa một ticket yếu

| Ticket yếu: tìm ít nhất bốn chỗ cần sửa |
|---|
| "Thêm báo cáo tỷ lệ thu vào FarmHub. Copy số dư nợ từ hệ thống cho vay sang database FarmHub để trang load nhanh. Done khi trang hiện số." |

```reveal
title: Xem đáp án
| # | Thiếu, sai |
|---|---|
| 1 | Không có Job |
| 2 | "Tỷ lệ thu" chưa ghim (`dwh:docs/metrics.md:251-266`) |
| 3 | Chép dữ liệu sang FarmHub (`arch:principles.md:38-40`) |
| 4 | "Done khi trang hiện số": không vai, không câu "không được" |
| 5 | Thiếu tín hiệu thành công, cờ phát hành |
```

## Kiểm tra

```quiz
? Câu nào là Job?
- Thêm trang hàng chờ duyệt trên FarmGate v2
+ Người duyệt cần biết khoản nào chờ mình
- Gửi Slack mỗi sáng cho người duyệt
! Job không nhắc màn hình hay kênh.

? "Giảm thời gian duyệt" còn thiếu gì?
- Tên kỹ sư và ước lượng ngày
- Bản thiết kế giao diện đầy đủ
+ Chỉ số ghim, giá trị hôm nay, số đích
! Ví dụ insight "Time from VPM created to approved".

? Trang mới cần số dư nợ. Details viết gì?
- Chép dư nợ vào database trang mới mỗi đêm
+ Dư nợ thuộc hệ thống cho vay; đọc qua contract
- Đọc thẳng database hệ thống cho vay
! Chỉ tc-services được đọc thẳng database khác (`arch:principles.md:38-40`).

? Câu "không được" nào tốt?
- Trang hiện đúng cho mọi vai trên preprod
+ Mở thẳng khoản người khác thì server từ chối
- Nút Duyệt màu xanh, góc phải trên
! Nêu điều phải chặn, ở lớp nào, thử được.
```

## Đọc thêm

- `arch:verification.md`: mục Triage and alignment, ba tầng đầy đủ.
- `dwh:docs/metrics.md`: từ điển chỉ số gốc.
- `arch:principles.md`: luật sở hữu dữ liệu.
