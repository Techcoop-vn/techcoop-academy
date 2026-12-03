---
id: capstone-platform
title: "Capstone platform: đường đi tới production và rollback"
level: mastery
kind: checkpoint
minutes: 75
roles: [devops]
prereq: [adv-incident, adv-reliability, adv-security, cp-day60]
summary: Capstone là một ticket thật mentor chọn quanh ngày 60 và bạn ship trước ngày 90 với design doc, PR, bằng chứng smoke và ghi chú rollback. Đề dự phòng yêu cầu mô tả đầy đủ đường đi của một service Go và của FarmGate từ merge tới production, nơi xem log, cách lùi, và một thay đổi Terraform qua PR; kèm rubric và lời giải mẫu cho mentor.
verified: 2026-12-03
goals:
  - Vẽ đường đi từ merge tới production của FarmHub và của FarmGate, chỉ đúng cổng duyệt của từng đường
  - Nói nơi xem log của một service Go và vì sao dòng log.Printf không thấy ở đâu
  - Viết kế hoạch lùi cho một bản phát hành có migration, nói phần nào lùi theo image và phần nào không
  - Mô tả một thay đổi Terraform từ PR tới apply và ghi nhận, không tự apply
sources:
  - tc-api:.github/workflows/release-production.yml
  - services/farmgate/README.md
  - services/farmgate/docs/release-rollback.md
  - infra:AGENTS.md
  - infra:docs/deployment-operations.md
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
---

## Khởi động

```reveal
title: 1. Vừa merge PR FarmHub vào main. Production đã đổi chưa?
Chưa: workflow production chỉ chạy với tag `farmhub/v*` hoặc chạy tay, merge không tạo tag (`tc-api:.github/workflows/release-production.yml:25-33`, [Từ thay đổi tới production](#l-flow-change-to-prod-story)).
```

```reveal
title: 2. Vì sao phải lưu log container trước khi lùi?
Lùi là redeploy, xoá container cũ cùng log chứa lỗi `Dirty database version N` (`infra:docs/deployment-operations.md:138-143`, [Sự cố](#l-adv-incident)).
```

```reveal
title: 3. Ai apply Terraform cho production?
Một người, không phải CI: merge, apply plan đã review từ đúng commit đó, rồi kiểm lại (`infra:AGENTS.md:84-86`, [Đọc một plan Terraform](#l-lab-terraform-plan)).
```

## Hiểu

```facts
title: Capstone platform
Ngày 60 :: nhận ticket hạ tầng, CI, deploy
Ngày 90 :: hạn ship
4 thứ nộp :: doc, PR, deploy-watch, rollback
```

Đề ở mục Làm chỉ dùng khi không có ticket phù hợp. Ba đường dưới đây phải kể được không cần mở tài liệu.

```tree
title: Ba đường tới production
Tới production | ba đường, ba cổng duyệt
  Service Go: FarmHub và tc-services | tc-api
    Merge vào main | production chưa đổi
    Tag farmhub/v* | bốn build image, có receipt
    Preprod | tự lên, không duyệt
    production-gate | người duyệt, deploy Dokploy, gọi /api/health
  FarmGate: Odoo và frontend v2 | tc-api
    Lệnh deploy trên Buzz | Buzz tạo tag farmgate/vX.Y.Z
    Jenkins tag job | build, diễn tập bản mới và bản lùi
    Preprod | kiểm runtime độc lập
    Người duyệt FarmGate | approve production trên Buzz
  Terraform | techcoop-infrastructure
    PR | kiểm offline, maintainer đưa plan
    Merge rồi apply | người apply plan đã lưu
    Ghi nhận | Applied at sha, drift check
```

| Đường | Lùi bằng | Nguồn |
|---|---|---|
| FarmHub, tc-services | Chạy tay workflow với `version_tag` cũ | `tc-api:.github/workflows/release-production.yml:25-33`, `tc-api:.github/workflows/release-production.yml:212` |
| FarmGate | Runbook rollback, bản đã diễn tập | `services/farmgate/README.md:1546-1568`, `services/farmgate/docs/release-rollback.md` |
| Terraform | Apply hoặc revert qua PR | `infra:AGENTS.md:84-125` |

| Luật | Vì sao | Nguồn |
|---|---|---|
| Image lùi, schema không lùi | Chỉ chạy `migrate up`; Odoo không hoàn tác | `REVIEW.md:55-61` |
| Xoá, đổi tên: hai bản phát hành | Bản trước chạy trên schema mới | `REVIEW.md:55-61` |
| `/api/health` 200 chưa là thành công | Cần đúng bản, đã rollout, đang phục vụ | `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:16-22` |
| `log.Printf` không thu ở đâu | Chỉ logger có context lên SigNoz | `CLAUDE.md:92` |
| Revert git không lùi rule SigNoz | Apply lại cấu hình cũ | `docs/observability-alerts.md:35-36` |

## Làm

### Bước với ticket thật

```check
title: Từ ngày 60 tới ngày 90
- [ ] Ngày 60: nhận ticket, viết design doc qua design-loop :: Job, Approach, Details có rollout, rollback
- [ ] Liệt kê hàng rủi ro ticket chạm :: Theo arch:verification.md
- [ ] Mở PR, CI xanh, review :: PR Terraform không tự apply
- [ ] Theo dõi bằng deploy-watch, lưu ba khẳng định :: Không bấm deploy production nếu không được giao
- [ ] Ghi chú rollback cho đúng bản đã ship :: Tag cũ, receipt, schema, SigNoz
- [ ] Ngày 90: làm khảo sát mentor gửi
```

### Đề dự phòng

Viết tài liệu vận hành cho một bản phát hành giả định gồm ba phần.

| Phần | Thay đổi |
|---|---|
| (a) | tc-services, migration thêm cột cho phép null |
| (b) | FarmGate, bump version module kèm migration |
| (c) | PR Terraform thêm tài nguyên trong `azure-prod` |

```check
title: Bài nộp
- [ ] (a), (b): đường tới production, cổng, người duyệt, kiểm sau deploy
- [ ] Nơi xem log, thứ phải lưu trước khi lùi
- [ ] Kế hoạch lùi (a), (b): workflow, điều kiện, phần không lùi
- [ ] (c): nhánh tới apply và ghi nhận; plan có destroy lạ thì làm gì
- [ ] Một dòng cho mỗi hàng rủi ro không áp dụng
```

### Rubric

Đạt khi mọi dòng bắt buộc ở mức Đạt.

| Tiêu chí | Bắt buộc | Chưa đạt | Đạt |
|---|---|---|---|
| Đường Go | Có | Merge là lên production | Tag, bốn build, preprod, `production-gate`, health, deploy-watch |
| Đường FarmGate | Có | Dùng đường FarmHub | Buzz tạo tag, Jenkins diễn tập, duyệt riêng |
| Log | Có | "Xem log trên server" | SigNoz; lưu log container trước redeploy |
| Lùi và schema | Có | Lùi image là xong | Migration không lùi, receipt còn hạn |
| Terraform | Có | Apply từ máy mình hoặc CI | PR, plan sạch, apply sau merge, Applied at, drift |
| Migration | Chỉ khi ticket chạm | Bỏ qua | Thêm trước, xoá bản sau; Odoo theo O2 |
| Sự kiện | Chỉ khi ticket chạm | Bỏ qua | Consumer cũ và mới cùng chạy |
| Bí mật | Có | Dán IP, token, connection string | Chỉ tên biến, hostname công khai |

### Lời giải mẫu

```reveal
title: Lời giải mẫu (mentor)
| Phần | Đường đi và kiểm | Lùi | Nguồn |
|---|---|---|---|
| (a) tc-services | Tag, bốn build, preprod, chờ `production-gate`, `/api/health`, deploy-watch | `release-production.yml` với tag trước; cột ở lại, không `migrate-down` | `tc-api:.github/workflows/release-production.yml:212` |
| (b) FarmGate | Buzz tạo tag `farmgate/vX.Y.Z`; Jenkins diễn tập; `approve production` | Bản đã diễn tập lùi; bản trước đọc được schema mới | `services/farmgate/README.md:1546-1568`, `services/farmgate/CLAUDE.md:94-101`, `REVIEW.md:55-61` |
| Log | SigNoz; FarmGate qua skill `incident-triage` | Lưu bằng `compose-readLogs` hoặc `docker logs` | `CLAUDE.md:92`, `infra:docs/deployment-operations.md:138-143` |
| (c) Terraform | Nhánh `infra/<chủ đề>`; `terraform fmt`, `terraform init -backend=false && terraform validate` | Apply plan đã lưu, `Applied at <sha>`, drift check; destroy lạ thì dừng | `infra:AGENTS.md` |
| Không áp dụng | Uploads, AI | | |
```

### Mentor kiểm gì

```check
title: Mentor kiểm khi chấm
- [ ] Không bấm deploy hay apply ngoài phần được giao
- [ ] Ghi chú rollback đúng tag, có receipt và schema
- [ ] Bằng chứng có đủ ba khẳng định deploy-watch
- [ ] Không có IP nội bộ, token hay allowlist
- [ ] Chỉ chấm migration, sự kiện khi ticket chạm
```

## Kiểm tra

```quiz
? Bản FarmHub mới lỗi. Lùi bằng cách nào?
- Revert commit trên main rồi merge lại
+ Chạy tay workflow production với tag trước
- Start lại stack trên Dokploy
! Lùi bằng `version_tag` cũ (`tc-api:.github/workflows/release-production.yml:25-33`); Dokploy lùi là `compose.deploy` (`infra:docs/deployment-operations.md:103`).

? Lùi image về bản cũ thì cột mới thêm sao?
- Bị xoá vì chạy migrate down
+ Vẫn còn; bản cũ phải chạy được
- tc-services từ chối khởi động
! Entrypoint chỉ chạy `migrate up` (`REVIEW.md:55-61`).

? Ai duyệt bản FarmGate lên production?
- Người duyệt production-gate của FarmHub
- Jenkins tự duyệt sau diễn tập
+ Người duyệt FarmGate trả lời trên Buzz
! Trả lời `approve production` trên Buzz (`services/farmgate/README.md:1546-1568`).

? Lỗi ghi bằng log.Printf nằm ở đâu?
- Trên SigNoz, lọc theo service.name
- Trong deploy log của Dokploy
+ Không đâu; phải dùng logger có context
! Chỉ logger có context lên SigNoz (`CLAUDE.md:92`).

? Plan sau merge có replace ngoài ý định. Làm gì?
+ Dừng, sửa input đã track, plan lại
- Apply với cờ target để bỏ qua
- Apply rồi chạy drift check
! Không apply destroy hay replace ngoài ý định (`infra:AGENTS.md:84-125`).
```

## Đọc thêm

- `services/farmgate/docs/release-rollback.md`: runbook lùi FarmGate.
- `infra:AGENTS.md`: luật Terraform từ PR tới apply và drift.
- `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md`: ba khẳng định sau deploy.
