---
id: capstone-product
title: "Capstone product: viết một ticket team tech làm được ngay"
level: mastery
kind: checkpoint
minutes: 75
roles: [pm]
prereq: [cp-day60]
summary: Không chỉ một ticket nữa. Bắt đầu từ một nỗi đau hiện trường có bằng chứng, ghim chỉ số theo từ điển, tách thành bộ ticket có Job và Approach đã chốt qua design-loop, viết tiêu chí chấp nhận theo rủi ro và cờ phát hành, rồi 2 đến 4 tuần sau phát hành báo cáo số đo so với tín hiệu thành công. Rubric và lời giải mẫu trong phần mentor.
owner_team: farmgate
verified: 2026-12-03
goals:
  - Dẫn một nỗi đau từ ghi chép quan sát hoặc phễu PostHog, kèm bằng chứng không có dữ liệu khách
  - Tách nỗi đau thành bộ ticket, mỗi ticket ship được riêng và có Job, Approach đã chốt
  - Ghim mọi con số vào một mục của từ điển chỉ số, với giá trị hôm nay và số đích
  - Báo cáo kết quả sau phát hành so với tín hiệu thành công, kể cả khi không đạt
sources:
  - arch:verification.md
  - arch:principles.md
  - dwh:docs/metrics.md
  - services/farmgate/observability/posthog.dashboards.production.json
  - services/farmgate/frontend/src/lib/feature-flags/flags.ts
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
---

## Khởi động

```reveal
title: 1. Trong bài diễn tập ticket, tầng nào phải chốt trước?
Job, rồi Approach, rồi Details; bàn chi tiết khi hai tầng trên chưa chốt là phí công (`arch:verification.md:23-25`, [Viết một ticket](#l-lab-pm-ticket)).
```

```reveal
title: 2. Ticket nói "tăng tỷ lệ thu lên 95%". Thiếu gì?
Định nghĩa: số có ích là tỷ lệ trên dư nợ đang sống, không phải toàn lịch sử (`dwh:docs/metrics.md:251-266`).
```

```reveal
title: 3. Tiêu chí "trang hiện đúng dữ liệu" thiếu gì?
Vai trò, câu "không được" và oracle, ví dụ mở thẳng khoản người khác thì server từ chối ([Mô hình kiểm thử](#l-qa-test-model)).
```

## Hiểu

Bài diễn tập ([Viết một ticket](#l-lab-pm-ticket)) là một ticket. Capstone là cả vòng sản phẩm, từ nỗi đau có bằng chứng tới số đo sau phát hành.

```facts
Ngày 60 :: chọn nỗi đau cùng mentor
Ngày 90 :: phần đầu đã phát hành sau cờ
2–4 tuần :: dữ liệu trước báo cáo số đo
```

```tree
title: Một vòng sản phẩm
Nỗi đau hiện trường | quan sát hoặc phễu PostHog
  Chỉ số ghim | mục từ điển, giá trị hôm nay
  Job và Approach | chốt qua design-loop với kỹ sư
  Bộ ticket | mỗi ticket ship được riêng
    Tiêu chí chấp nhận | theo rủi ro, có câu không được
    Cờ phát hành | ai thấy trước, điều kiện gỡ
  Phát hành | sau cờ, nhóm nhỏ trước
  Báo cáo sau 2 đến 4 tuần | số đo so với đích
```

| Phần | Khác bài diễn tập | Nguồn |
|---|---|---|
| Bằng chứng | Buổi quan sát hoặc insight, không cảm giác | [Đi theo người dùng thật](#l-lab-pm-field-shadow), [Đo sản phẩm](#l-pm-product-analytics) |
| Job và Approach | Chốt với kỹ sư, ghi ai đồng ý | `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md` |
| Bộ ticket | Lùi được riêng; không tách để né alignment | `arch:verification.md:11-13` |
| Báo cáo | So với đích, kể cả khi không đạt | [Đo sản phẩm](#l-pm-product-analytics) |

| Luật | Đúng | Sai |
|---|---|---|
| Không dữ liệu khách | Ghi chép bỏ tên; số tổng hợp | Tên khách, số của một khách |
| Ticket sản phẩm | Người dùng nào làm xong việc gì | "Thêm API X" |

## Làm

### Bước với nỗi đau thật

```check
title: Từ ngày 60 tới sau phát hành
- [ ] Chọn nỗi đau cùng mentor, dẫn bằng chứng :: Buổi quan sát hoặc insight có tên
- [ ] Ghim chỉ số: mục từ điển, hôm nay, đích, ngày đo lại
- [ ] Chốt Job rồi Approach qua design-loop :: Chưa chốt thì chưa tách ticket
- [ ] Tách bộ ticket trên Plane, có tiêu chí theo rủi ro và cờ
- [ ] Nghiệm thu ticket đầu trên môi trường mentor dựng
- [ ] Phát hành sau cờ cho nhóm nhỏ
- [ ] Sau 2 đến 4 tuần: báo cáo số đo, quyết định
- [ ] Ngày 90: làm khảo sát mentor gửi
```

### Đề dự phòng

| Đề minh hoạ | |
|---|---|
| Quan sát | Ba buổi: người duyệt khoản chi FarmGate không biết khoản nào chờ mình |
| Insight | "Time from VPM created to approved" (`services/farmgate/observability/posthog.dashboards.production.json:2739`) |
| Số minh hoạ | Trung vị hôm nay 3 ngày |

```check
title: Bài nộp
- [ ] Một đoạn nỗi đau có bằng chứng
- [ ] Chỉ số ghim: nguồn, hôm nay, đích, ngày đo lại
- [ ] Job và Approach kèm câu hỏi cho kỹ sư
- [ ] 2 đến 4 ticket: Job, chủ dữ liệu, màn hình, câu "không được", cờ
- [ ] Khung báo cáo: bảng số đo, khi không đạt, quyết định
```

### Rubric

Đạt khi mọi dòng bắt buộc ở mức Đạt.

| Tiêu chí | Bắt buộc | Chưa đạt | Đạt |
|---|---|---|---|
| Bằng chứng nỗi đau | Có | "Người dùng phàn nàn" | Quan sát hoặc insight, không dữ liệu khách |
| Chỉ số ghim | Có | Số không định nghĩa | Mục từ điển, hôm nay, đích, ngày đo |
| Job và Approach | Có | Tự viết, không ai đồng ý | Chốt qua design-loop; nói nguyên nhân |
| Tách ticket | Có | Ticket khổng lồ hoặc theo lớp | Giá trị riêng, lùi được riêng |
| Chủ dữ liệu | Có | Chép sang hệ thống khác | Đọc qua contract |
| Tiêu chí chấp nhận | Có | Chỉ đường thuận | Vai, câu "không được", cách đọc lại |
| Cờ phát hành | Có | Không có hoặc chỉ có tên | Tên, nhóm thấy trước, điều kiện gỡ |
| Báo cáo sau phát hành | Có | Chỉ kể đã ship | So với đích, quyết định tiếp |
| Tiền | Chỉ khi ticket chạm | Bỏ qua | Tiền đi sai, đi hai lần |

### Lời giải mẫu

```reveal
title: Lời giải mẫu (mentor)
| Phần | Bài mẫu |
|---|---|
| Nỗi đau | Khoản chờ chỉ lộ khi người tạo nhắc qua chat; trung vị 3 ngày (minh hoạ) |
| Chỉ số ghim | Insight (`services/farmgate/observability/posthog.dashboards.production.json:2739`): hôm nay 3 ngày, đích dưới 1 ngày, đo lại 4 tuần sau |
| Job | Đầu ngày người duyệt biết khoản nào chờ mình. Ngoài phạm vi: chuỗi duyệt |
| Approach | Lỗi ở chỗ không thấy hàng chờ; v2 có cờ `page-your-work` (`services/farmgate/frontend/src/lib/feature-flags/flags.ts:7-11`) |
| Hỏi kỹ sư | Trang lọc theo bước duyệt chưa; luật nằm ở server chưa |

| # | Ticket | Tiêu chí chính | Cờ |
|---|---|---|---|
| 1 | Người duyệt thấy khoản chờ mình | Người khác không thấy; server chặn mở thẳng | `page-your-work`, nhóm thử trước |
| 2 | Hàng chờ hiện thời gian chờ | Quá một ngày nổi lên đầu | Cùng cờ |
| 3 | Người tạo thấy khoản chờ ai | Không lộ khoản khác, không nút duyệt | Cùng cờ |

Báo cáo sau 4 tuần: trung vị trước và sau; không đạt thì đọc phễu tìm bước chậm, đạt thì bật cờ cho mọi người rồi gỡ cờ.
```

### Mentor kiểm gì

```check
title: Mentor kiểm khi chấm
- [ ] Nỗi đau dẫn về quan sát hoặc insight thật
- [ ] Có ghi chép design-loop với kỹ sư
- [ ] Mỗi số có định nghĩa; số minh hoạ ghi rõ
- [ ] Không tên khách hay số của một khách
- [ ] Báo cáo có số đo và quyết định
```

## Kiểm tra

```quiz
? Nỗi đau nào đủ bằng chứng để bắt đầu?
- Sếp kinh doanh nói người duyệt chậm
+ Ba buổi quan sát thấy khoản bị nhắc qua chat
- Kỹ sư đoán trang duyệt load chậm
! Phải trỏ tới quan sát hoặc insight có tên ([Đi theo người dùng thật](#l-lab-pm-field-shadow)).

? Nên tách bộ ticket thế nào?
- Backend, frontend, test mỗi thứ một ticket
- Một ticket lớn để review một lần
+ Mỗi ticket một kết quả, lùi được riêng
! Tách theo lớp thì không ticket nào ship riêng được (`arch:verification.md:11-13`).

? Ai chốt Approach?
- Product tự chốt rồi giao kỹ sư
+ Product và kỹ sư qua design-loop
- Kỹ sư tự chốt sau khi đọc ticket
! design-loop ghi ai đồng ý ở đâu (`plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md`).

? Bốn tuần sau, chỉ số không đạt. Báo cáo gì?
- Chờ thêm vài tuần cho số đẹp
- Báo đã ship đúng hạn, bỏ số đo
+ Số đo, chỗ chậm, quyết định tiếp
! Báo cáo nói sửa tiếp ở đâu hay dừng.

? Trang mới cần dư nợ. Ticket viết gì?
+ Dư nợ thuộc hệ thống cho vay, đọc qua contract
- Chép dư nợ sang database trang mới mỗi đêm
- Đọc thẳng database hệ thống cho vay
! Mỗi dữ liệu có một chủ (`arch:principles.md:38-40`).
```

## Đọc thêm

- `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md`: chốt Job và Approach với kỹ sư.
- `dwh:docs/metrics.md`: từ điển chỉ số, mở đúng mục khi ghim số.
- `arch:verification.md` mục Triage and alignment: luật không tách để né alignment.
