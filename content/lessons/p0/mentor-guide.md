---
id: mentor-guide
title: "Dành cho mentor: lịch, giờ công, tài sản dùng chung"
level: start
kind: reference
minutes: 10
roles: [all]
prereq: [first-week]
optional: true
audience: mentor
summary: Việc của mentor theo từng tuần trong 90 ngày, số giờ ước tính mỗi người mới, tài sản phải sẵn trước đợt học, và luật làm lại Business check.
owner_team: platform
verified: 2026-11-26
goals:
  - Lên lịch việc mentor cho một người mới từ ngày 1 tới ngày 90 và ước được giờ công
  - Kiểm được tài sản dùng chung nào chặn bài nào trước ngày đợt học bắt đầu
  - Áp đúng luật làm lại Business check và ghi lại kết quả
sources:
  - infra:docs/onboarding.md
  - plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md
  - services/anchor-server/cmd/server/main.go
---

## Hiểu

Bài cho mentor, không tính vào giờ học. Rubric của từng cổng nằm trong chính bài cổng, không chép lại ở đây để khỏi lệch.

```tree
title: 90 ngày của một mentor
Mentor | một người mới, một đợt học
  Tuần 1 | quyền ngày 1 và 3, m3-check, Business check ngày 7
  Tuần 2–3 | chọn ticket, luồng Systems check, ticket khởi đầu
  Tuần 3 | dev stack Mobile, môi trường nghiệm thu Product
  Tuần 4 | chấm mốc ngày 30, gửi khảo sát
  Tuần 5 trở đi | 1:1 30 phút mỗi tuần
  Khoảng ngày 60 | chấm mốc ngày 60, chọn capstone
  Ngày 90 | chấm capstone, gửi khảo sát
```

### Việc theo tuần

| Khi nào | Việc | Ghi chú |
|---|---|---|
| Ngày 1 | Nhận GitHub handle; nhờ quản trị hạ tầng chạy báo cáo "còn thiếu gì" | Chỉ đọc, chạy lại thoải mái (`infra:docs/onboarding.md:15-29`) |
| Ngày 3 | Xem quyền thiếu; đòi phép thử, không đòi ảnh | Người mới tự làm được mới tính (`infra:docs/onboarding.md:186-188`) |
| Ngày 5–6 | Nghe bản ghi 60 giây của [m3-check](#l-m3-check), 5 phút | Ghi hiểu lầm để hỏi ở cổng |
| Ngày 7 | Chấm [Business check](#l-cp-mong): 1 trang, quiz, 15 phút nói | Khoảng 45 phút |
| Tuần 2–3 | Chọn ticket đã đóng và luồng S2, ưu tiên ngoài track, cho [Systems check](#l-cp-khung) | Tránh thuộc lòng luồng mình |
| Tuần 2–3 | Chọn ticket `newcomer` trong track cho [ticket thật đầu tiên](#l-first-real-ticket) | Làm từ ngày 21 |
| Trước tuần 3 | Mobile: `TARGET=anchor`, `TARGET=cerify` có OTP giả. Product: môi trường nghiệm thu | OTP giả chỉ khi `ENV` là local, test (`services/anchor-server/cmd/server/main.go:81-87`) |
| Tuần 4 | Chấm [mốc ngày 30](#l-cp-day30); gửi khảo sát ngày 30 | |
| Tuần 5 trở đi | 1:1: vẽ lại luồng, chỗ kẹt, việc tuần tới | Không vẽ lại được là chưa hiểu |
| Khoảng ngày 60 | Chấm [mốc ngày 60](#l-cp-day60); chọn ticket capstone, ship trước ngày 90 | Đề capstone chỉ là dự phòng |
| Ngày 90 | Chấm capstone; gửi khảo sát ngày 90 | |

> [!tip] Xem mục **Tiến độ nhóm** trước mỗi 1:1 (cần quyền chỉnh sửa trang).

### Giờ công mỗi người mới

| Việc | Giờ |
|---|---|
| Tuần 1: quyền (0,5), m3-check (0,25), Business check (0,75) | 1,5 |
| Tuần 2–3: chọn ticket, luồng (0,5), Systems check (0,5) | 1,0 |
| Tuần 4: mốc ngày 30 | 1,0 |
| Tuần 5 tới tuần 12: tám buổi 1:1, mỗi buổi 0,5 | 4,0 |
| Khoảng ngày 60: mốc (1,0), chọn capstone (0,5) | 1,5 |
| Ngày 90: chấm capstone | 1,0 |
| **Cộng** | **10,0** |
| Thêm cho Mobile hoặc Product: môi trường tuần 3 | 1,0 |

| Dải và loại trừ | |
|---|---|
| Dải chung | 8–12 giờ mỗi người mới |
| Review PR của ticket thật | Không tính, là review thường ngày |
| Tài sản dùng chung | Không tính, một lần mỗi đợt |

### Tài sản dùng chung, phải sẵn trước đợt học

Lead điền tên người chịu và ngày sẵn sàng, hạn mặc định 2 tuần trước đợt học. Thiếu tài sản thì bài nó chặn không chạy, người học phải chờ.

| Tài sản | Người chịu (vai) | Chặn bài |
|---|---|---|
| Dump FarmNet đã làm sạch, hoặc seed như `make seed-foundation` (`services/farmgate/Makefile:535`) | CODEOWNER `/services/farmnet/` | [lab-farmnet-worktree](#l-lab-farmnet-worktree), phần FarmNet của [lab-odoo-change](#l-lab-odoo-change), [lab-test-data](#l-lab-test-data) |
| Fixture SQL đối chiếu dư nợ: DR, dòng FarmLink, dòng mart | CODEOWNER `/services/farmlink/` và Data lead | [lab-reconcile-outstanding](#l-lab-reconcile-outstanding) |
| Pool ticket `newcomer` trên Plane, mỗi track ít nhất 2 | lead từng track | [first-real-ticket](#l-first-real-ticket), capstone |
| Môi trường nghiệm thu FarmHub, FarmGate, FarmNet: URL, tài khoản, checklist | mentor Product và QA | [lab-pm-acceptance](#l-lab-pm-acceptance) |
| Dev stack anchor và cerify có OTP giả | mentor Mobile | [lab-mobile](#l-lab-mobile), mốc ngày 30 của Mobile |
| Một PR đã merge và một PR Terraform mẫu | mentor Platform | [lab-deploy-trace](#l-lab-deploy-trace), [lab-terraform-plan](#l-lab-terraform-plan) |
| VM test Linux cho Playwright Odoo | mentor QA | [lab-qa-tools](#l-lab-qa-tools) |

| Ghi chú | Nguồn |
|---|---|
| Môi trường nghiệm thu dựng bằng skill smoke-test; Product không lấy dump production | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:4` |
| CODEOWNERS chỉ có `/services/farmgate/`, `/services/farmnet/`, `/services/farmlink/`, `/services/bank-service/`, module customer | `tc-api:.github/CODEOWNERS:5-22` |
| tc-services, farmhub, anchor-server, cerify chưa có owner; mentor chỉ định | |

### Làm lại Business check

| Tình huống | Làm gì |
|---|---|
| Trượt lần một | Làm lại trong 3 ngày làm việc; S1 vẫn mở |
| Trượt lần hai | Mentor và lead nói chuyện về lịch, cách học |
| Mọi lần | Ghi số lần làm lại vào tiến độ |
| Hai người cùng đợt vấp cùng một câu | Báo bài sai cho owner, không chỉ bảo ôn |

### Khảo sát ngày 30 và ngày 90

| Câu hỏi, gửi cùng lúc chấm mốc | Ghi chú |
|---|---|
| Số phút thật cho từng bài | Chờ quyền, review, CI ghi riêng |
| Chỗ vướng nhất: bài, bước, vì sao | |
| Kết quả về đâu | Người duy trì học viện, để chỉnh số phút |

## Làm

```check
title: Hai tuần trước đợt học
- [ ] Mỗi tài sản có người chịu và ngày sẵn sàng
- [ ] Pool newcomer có ít nhất 2 ticket mỗi track có người mới
- [ ] Lịch 30 phút ngày 7 với từng người mới
- [ ] Biết ai quản trị hạ tầng để chạy báo cáo quyền
- [ ] Mở thử mục Tiến độ nhóm
```

```reveal
title: Ngày 3, người mới Data chưa tải được bản chụp. Mentor làm gì?
Hỏi `make dev-pull` lỗi gì; có tên trong `warehouse-dev` mà vẫn lỗi thì gửi lỗi cho quản trị hạ tầng (`dwh:dev/README.md:119-121`).
```

## Kiểm tra

```quiz
? Quản trị báo đã thêm người mới vào SigNoz. Ghi nhận thế nào?
- Ghi xong vì nhóm đã có tên
+ Nhờ người mới mở SigNoz xem một service
- Ghi xong khi lệnh cấp quyền thành công
! Bước cuối là người dùng tự xác nhận (`infra:docs/onboarding.md:186-188`).

? Người mới trượt Business check lần đầu. Bước tiếp?
- Khoá S1 tới khi qua cổng
- Báo lead, chuyển sang đợt sau
+ Làm lại trong 3 ngày làm việc, S1 vẫn mở
! Lần hai mentor và lead mới nói chuyện.

? Chọn luồng Systems check cho kỹ sư Odoo thế nào?
+ Ngẫu nhiên, ưu tiên ngoài track
- Luồng ERP người học làm hằng ngày
- Để người học tự chọn luồng chắc nhất
! Luồng ngoài track kiểm hiểu toàn hệ thống.

? Giờ mentor có gồm review PR ticket thật?
- Có, đó là phần lớn nhất
+ Không, đó là review thường ngày
- Có, khi PR bị sửa hơn hai lần
! 8–12 giờ chỉ gồm việc riêng của mentor.

? Chưa có dump FarmNet sạch khi đợt học bắt đầu?
- Không sao, tải dump production về máy
- Hoãn Business check ngày 7
+ Lab FarmNet bị chặn; lab Odoo chạy FarmGate seed
! Không tải dump production về laptop; FarmGate có seed (`services/farmgate/Makefile:535`).
```

## Đọc thêm

- `infra:docs/onboarding.md`: cấp quyền và báo cáo "còn thiếu gì".
- `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md`: dựng môi trường nghiệm thu cho Product.
- `dwh:dev/README.md`: luật dữ liệu người mới Data ký nhận.
