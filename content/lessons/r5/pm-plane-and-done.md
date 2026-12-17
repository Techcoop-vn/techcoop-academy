---
id: pm-plane-and-done
title: "Plane, design-loop và nghĩa của Done"
level: practice
kind: concept
minutes: 9
roles: [pm]
prereq: [ways-of-working, cp-khung]
summary: Plane của TechCoop sắp xếp việc thế nào, ticket của Product đi qua chuỗi skill AI ra sao (design-loop, smoke-test, ship-loop), vì sao Done là đã phát hành chứ không phải đã merge, và luật dữ liệu cá nhân khi làm cùng AI.
owner_team: platform
verified: 2026-12-02
goals:
  - Nói đúng state của một item ở từng mốc từ Backlog tới Done, và ai chuyển
  - Biết design-loop chất vấn gì trước khi code và khi nào nó được coi là xong
  - Xin được một môi trường nghiệm thu từ smoke-test với URL và tài khoản theo vai
  - Viết ticket không chứa dữ liệu cá nhân và không bị trả lại vì thiếu nguồn
sources:
  - plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/ci-perf/references/orchestrator.md
---

## Khởi động

```reveal
title: 1. PR vừa merge thì item Plane ở state nào?
In Progress; Done chỉ khi bản phát hành chứa PR đã chạy (`plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:320-321`).
```

```reveal
title: 2. Ba chặng căn chỉnh trước khi code là gì?
Job, Approach, Details, chốt theo thứ tự (`arch:verification.md:23-35`).
```

## Hiểu

### 1. Cách Plane xếp việc

Mỗi sản phẩm hoặc mảng một project: FarmGate, Farmhub, DichvuFarmNet, FarmLink, Cerify, TechCoopConnect, DataWarehouse, Infrastructure và vài project khác. Mã item mang tiền tố project: `INFRA-157`.

| Thành phần | Ví dụ |
|---|---|
| Module | CI Performance của INFRA (`plugins:plugins/techcoop-workflow/skills/ci-perf/SKILL.md:40`) |
| Epic, cha con | Con của `INFRA-157` (`orchestrator.md:24-25`) |
| Nhãn | FarmGate: `order-approval`, `rbac`, `contract`, `starter-task` |
| Người được giao | "Assigned = claimed" (`orchestrator.md:29-31`) |
| Mã Plane trong PR | Reviewer mở được nguồn (`plugins:plugins/techcoop-workflow/skills/pr-readiness/SKILL.md:61`) |

### 2. Chuỗi skill quanh một ticket

```seq
title: Ticket của Product đi qua chuỗi skill
actors: pm=Product | dl=design-loop | st=smoke-test | sl=ship-loop | plane=Plane
pm -> dl: Item có Job, nguồn, tiêu chí
dl -> pm: Câu hỏi về Job, Approach @ plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:18-32 :: Chỉ hỏi người khi nguồn không trả lời được.
pm --> dl: Job và Approach đã chốt @ plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:56 :: Cần người chịu trách nhiệm đồng ý, không phải CI hay AI.
dl -> sl: Code, test, PR draft, review
sl -> st: Chạy thử trên dữ liệu dạng prod
st -> pm: URL, tài khoản theo vai, kịch bản @ plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:79-93 :: Product nghiệm thu trước khi PR merge.
sl -> plane: Merge: In Progress @ plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:318-321
== Phát hành ==
sl -> plane: Bản phát hành đã chạy: Done @ plugins:plugins/techcoop-workflow/skills/ship-loop/references/farmgate.md:115-117
```

| Việc | Luật |
|---|---|
| Xin môi trường nghiệm thu | "smoke test PR này và đưa tôi link để test" |
| Lời gọi model | Qua ai-service (`arch:principles.md:93-97`) |
| Câu hỏi nghiệp vụ | Hỏi Groot trong Slack, không thay người quyết (`arch:services/groot.md:3-7`) |

### 3. Done là đã phát hành

```states
title: State của item (plugins:plugins/techcoop-workflow/skills/ci-perf/references/orchestrator.md:35-45)
flow: Backlog > Todo > InProgress > Done
labels: Backlog=Backlog: ý tưởng | Todo=Todo: chưa ai giữ | InProgress=In Progress: đang làm, đã merge | Done=Done: đã phát hành
notes: InProgress=Người làm chuyển; ship-loop giữ ở đây khi merge. | Done=ship-loop bước 9 chuyển. | Cancelled=Người giữ item ghi lý do, bằng chứng.
side: Todo > Cancelled = bỏ | InProgress > Cancelled = không đáng
```

> [!rule] Không dán dữ liệu cá nhân vào ticket hay prompt
> Giấy tờ, KYC, báo cáo tài chính, dữ liệu ngân hàng chỉ đọc qua service sở hữu (`arch:principles.md:82-84`); ticket viết vai và số minh hoạ.

## Làm

Hai ticket dựng theo mẫu thường gặp: cái nào đi thẳng qua design-loop, cái nào bị trả lại?

| Ticket | Mô tả |
|---|---|
| A | "Màn hình VPM chậm, người dùng phàn nàn. Làm nhanh hơn. Ảnh chụp có danh sách VPM của khách X kèm số tiền." |
| B | "Job: người duyệt VPM cần thấy chứng từ chờ quá 2 ngày. Hôm nay mở từng VPM. Thành công: trung vị To approve tới Approved giảm dưới 1 ngày sau 4 tuần. Ngoài phạm vi: đổi chuỗi duyệt. Nguồn: thread kênh team." |

```reveal
title: Xem đáp án
B đi thẳng. A bị trả: không rõ "chậm" ở đâu, không có kết quả quan sát được, và phải gỡ ảnh có tên khách, số tiền thật.
```

```reveal
title: PR merge thứ Hai, phát hành thứ Năm. Thứ Ba ở state nào?
In Progress; thứ Năm mới sang Done, đo tín hiệu sau 4 tuần không chặn Done.
```

## Kiểm tra

```quiz
? Lúc nào item Plane sang Done?
- Khi reviewer approve, CI xanh
- Khi PR merge vào main
+ Khi bản phát hành chứa PR đã chạy
! Merge thì In Progress (`plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:320-321`).

? design-loop báo "ready for human design review". Code được chưa?
- Rồi, thiết kế đã đọc được
+ Chưa, cần người chịu trách nhiệm đồng ý
- Rồi, nếu CI nhánh thiết kế xanh
! Xem `design-loop/SKILL.md:56`.

? Nghiệm thu một PR FarmGate: xin gì?
- Quyền đọc database production
+ URL, tài khoản theo vai, kịch bản
- Ảnh chụp trên máy kỹ sư
! Skill smoke-test trao môi trường (`smoke-test/SKILL.md:79-93`).

? Nhờ AI tóm tắt lỗi một khách gặp. Cách nào đúng?
- Dán sao kê ngân hàng của khách
- Dán email có tên, số điện thoại
+ Mô tả theo vai và số minh hoạ
! Dữ liệu cá nhân chỉ đọc qua service sở hữu (`arch:principles.md:82-84`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md` | Câu hỏi trước khi code |
