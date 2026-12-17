---
id: ways-of-working
title: Cách team Tech làm việc
level: start
kind: concept
minutes: 8
roles: [all]
prereq: [welcome]
summary: Văn hoá của team, Plane là nơi giữ việc, một ticket đi tới Done thế nào, luật PR của monorepo, làm việc cùng AI và Slack.
owner_team: platform
verified: 2026-12-14
goals:
  - Kể lại một ticket đi từ Plane qua PR, merge, phát hành tới Done, và nói đúng lúc nào item được chuyển Done
  - Viết được tiêu đề PR đúng định dạng và biết PR FarmGate phải mở ở dạng draft
  - Biết luật nào nằm trong repo, và khi repo khác tài liệu Drive thì theo bên nào
  - Dùng Slack đúng cách: kênh chung trước tin nhắn riêng, trả lời trong thread
sources:
  - tc-api:CLAUDE.md
  - plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md
  - plugins:README.md
---

## Khởi động

```reveal
title: 1. Bài học nói một đằng, code trên main làm khác. Tin bên nào?
Tin code trên `main`, rồi báo người duy trì học viện sửa bài ([Học ở TechCoop Academy thế nào](#l-welcome)).
```

```reveal
title: 2. Drive nói tiêu đề PR là `[TICKET-123] ...`, repo nói khác. Theo bên nào?
Theo repo: `CLAUDE.md`, `REVIEW.md` cập nhật cùng code.
```

## Hiểu

### Văn hoá

| Team Tech nói | Nghĩa |
|---|---|
| **Ship fast** | Thay đổi nhỏ tới người dùng sớm |
| **Speak up, ask early** | Hỏi sớm thay vì đoán |
| **Blame processes, not people** | Sửa quy trình, không tìm người trách |
| **Own it** | Việc nhận thì theo tới cuối |
| **Make each other the best** | Review kỹ, dạy nhau |

| Giá trị công ty (ba chữ K) | Tiếng Anh | Với người viết code |
|---|---|---|
| Khiêm Tốn | Humble | Hỏi khi chưa chắc; nhận review không phòng thủ |
| Kỷ Luật | Hustle | Theo luật repo kể cả khi vội |
| Kết Quả | High Impact | "Shipped isn't done until someone in the field feels it" |

> [!rule] Trên Plane, **Done nghĩa là bản phát hành chứa thay đổi đã chạy**, không phải PR đã merge.

### Một ticket đi tới Done

```seq
title: Một ticket đi từ Plane tới Done
actors: plane=Plane | dev=Bạn | gh=GitHub PR | ci=CI và bot review | rel=Bản phát hành
plane -> dev: Nhận item: mục tiêu, tiêu chí xong :: Chưa rõ thì hỏi trước khi code.
dev -> gh: Nhánh ngắn từ main, mở PR draft @ services/farmgate/CLAUDE.md:92 :: FarmGate bắt buộc draft; ship-ready mở draft ở mọi repo.
gh -> ci: CI chạy, bot AI review @ .github/workflows/ai-review.yml:3-11 :: Jenkins chạy lane theo file đổi; Codex và Claude review.
ci --> dev: Xanh, kèm nhận xét
dev -> gh: Đánh dấu ready, trả lời mọi comment :: Lúc này GitHub mời CODEOWNERS review.
note gh, ci: Một người merge, không phải bot
gh -> plane: Merge: item vẫn In Progress @ plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:318-321 :: Merge chưa đưa thay đổi tới người dùng.
== Phát hành ==
gh ->> rel: Tag sản phẩm trên main @ services/farmgate/README.md:1660-1671 :: Ví dụ tag farmgate/v... chạy luồng phát hành FarmGate.
rel -> plane: Bản phát hành đã chạy: Done
```

### Plane

Công cụ quản lý việc tự host ở `projects.techcoop.dev`, cả công ty dùng chung (`tc-api:docs/bank-dashboard-delivery.md`).

| Chữ | Nghĩa | Ở TechCoop |
|---|---|---|
| Project | Dự án, item có mã theo project | `INFRA-157` thuộc INFRA |
| Module | Nhóm item cùng mục tiêu | CI Performance (`plugins:plugins/techcoop-workflow/skills/ci-perf/SKILL.md:40`) |
| Cycle | Khung thời gian, giống sprint | Có chạy không thì hỏi mentor |
| State | Item đang ở bước nào | ship-loop chuyển theo merge, phát hành (`plugins:plugins/techcoop-workflow/skills/ship-loop/references/farmgate.md`) |
| Item cha con, epic | Việc lớn chia việc con | Epic là item loại Epic |
| Ticket tốt | **Mục tiêu** và **tiêu chí hoàn thành** | PR ghi mã item (`plugins:plugins/techcoop-workflow/skills/pr-readiness/SKILL.md:61`) |

Product học sâu ở [Plane, design-loop và nghĩa của Done](#l-pm-plane-and-done).

### Luật PR trong monorepo

```check
title: Trước khi mở PR
- [ ] Nhánh hoặc worktree riêng, không trên main :: make add-worktree BRANCH=<nhánh>, không dùng git worktree add (tc-api:CLAUDE.md:86-87)
- [ ] Commit nhỏ, mỗi commit một tầng :: Migration, repository, service, handler tách riêng
- [ ] /simplify, make fmt, make lint, unit test xanh :: Theo thứ tự đó (tc-api:CLAUDE.md:89)
- [ ] Tiêu đề type(scope): mô tả :: Nhánh bắt đầu bằng feat/, fix/, refactor/ hoặc chore/
- [ ] PR draft vào main, nhánh ngắn :: gh pr create --draft --base main (tc-api:CLAUDE.md:99)
- [ ] Mô tả có nguồn việc và bằng chứng :: Mã Plane, kết quả test
```

| Luật | Ép bằng gì | Nguồn |
|---|---|---|
| Tiêu đề `<type>(<scope>): <mô tả>` | Quy ước, không bot kiểm | `plugins:plugins/techcoop-workflow/skills/ship-loop/references/farmgate.md:25` |
| FarmGate: draft, không tự mời reviewer, không `gh pr ready` thay tác giả | Luật service | `services/farmgate/CLAUDE.md:92` |
| Bot review khi PR mở, chuyển ready; gọi lại `/ci-review codex` | GitHub Actions | `.github/workflows/ai-review.yml:3-11` |
| CODEOWNERS chỉ có FarmGate, bank-service, FarmLink, FarmNet | Thư mục khác: hỏi mentor, ghi tên vào PR | `.github/CODEOWNERS` |

### Làm việc cùng AI

| Plugin `techcoop-workflow` (`plugins:README.md`) | Làm gì |
|---|---|
| design-loop | Chốt mục tiêu, cách làm trước khi code |
| pr-readiness, smoke-test | PR đủ bằng chứng; chạy thử app thật |
| ship-ready | Mở PR draft, chờ CI, xử lý comment |
| ship-loop | Cả vòng, kết thúc ở Plane |
| deploy-watch, incident-triage, handoff, done | Sau deploy, sự cố, bàn giao, đóng phiên |

```bash
/plugin marketplace add Techcoop-vn/techcoop-claude-plugins
/plugin install techcoop-workflow@techcoop-claude-plugins
```

| Luật AI | Chi tiết |
|---|---|
| Model ngoài Claude | Qua **AI gateway**: bốn model, mỗi người một key ([Tuần đầu](#l-first-week)) |
| AI viết, bạn chịu trách nhiệm | Như tự viết (handbook công ty); đọc hết diff |
| Prompt | Không dán dữ liệu cá nhân |

### Slack (tài liệu "Better Engineering")

| Nguyên tắc | Làm thế nào |
|---|---|
| Kênh chung trước tin riêng | Người sau tìm được |
| Trả lời trong thread | Kênh gọn |
| Ngắn và thẳng | Gom ý thành một tin |
| Trả lời kịp thời | Chưa làm thì báo đã thấy |
| Ít @channel, @here | Chỉ khi thật gấp; gọi @tên |
| Reaction để xác nhận | Emoji thay "ok, cảm ơn" |

## Làm

```reveal
title: 1. Tên nhánh và tiêu đề PR sửa lỗi tổng tiền phiếu chi FarmGate?
Nhánh `fix/payment-total`, tiêu đề `fix(farmgate): tính đúng tổng tiền trên phiếu chi`, mở bằng `gh pr create --draft --base main`.
```

## Kiểm tra

```quiz
? Item Plane sang Done lúc nào?
- Khi PR merge vào main
- Khi CI xanh và đã approve
+ Khi bản phát hành chứa PR đã chạy
! Merge chỉ đưa item sang In Progress (`plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:318-321`).

? Mở PR FarmGate thế nào cho đúng luật?
- PR thường, mời ngay CODEOWNERS
+ Draft vào main, tự chuyển ready khi xong
- Draft vào nhánh release
! Không tự mời reviewer (`services/farmgate/CLAUDE.md:92`).

? "Blame processes, not people" khi có sự cố nghĩa là gì?
- Không ai phải giải thích
- Người gây lỗi được miễn sửa
+ Sửa bước quy trình để lỗi lọt
! Thêm test, sửa luật; "Own it" vẫn áp dụng.

? Claude Code viết gần hết PR, CI xanh. Ai chịu trách nhiệm?
- Không ai, CI đã chứng minh
- Reviewer, người bấm approve
+ Bạn, như thể tự viết
! Chính sách AI có trách nhiệm trong handbook công ty.
```

## Đọc thêm

- `tc-api:CLAUDE.md`: mục Workflow và Rules, đọc trước PR đầu tiên.
- `plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md`: cả vòng từ worktree tới Plane.
- Tài liệu "Better Engineering" trên Drive của team: Slack Etiquette và Code Review.
