---
id: adv-ai-workflow
title: Làm việc cùng AI agent mà vẫn chịu trách nhiệm
level: advanced
kind: concept
minutes: 10
roles: [all]
prereq: [ways-of-working]
summary: Agent đọc hướng dẫn nào trong tc-api, chuỗi skill techcoop-workflow và những cổng chỉ người được qua, AI gateway với key và ngân sách cá nhân, và năm rủi ro - code nghe hợp lý nhưng sai, secret và dữ liệu khách trong prompt, vùng nhạy cảm, diff quá lớn, tác dụng phụ của agent.
owner_team: platform
verified: 2026-11-26
goals:
  - Nói được agent đọc CLAUDE.md nào khi sửa một file trong một service, và vì sao luật service thắng luật chung
  - Xếp đúng thứ tự các skill từ design-loop tới done và chỉ ra ba cổng chỉ người được qua
  - Biết hạn mức của AI gateway, chuyện gì xảy ra khi hết, và vì sao key không bao giờ vào prompt
  - Nhận ra năm rủi ro khi làm cùng agent và cách chặn từng cái bằng luật có sẵn
sources:
  - tc-api:CLAUDE.md
  - plugins:README.md
  - infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md
  - arch:principles.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/responsible-ai-use.md
---

> [!note] Với Product bài này tự chọn; phần ticket ở [Plane, design-loop và nghĩa của Done](#l-pm-plane-and-done).

## Khởi động

```reveal
title: 1. Agent viết code lỗi, bạn mở PR không đọc kỹ. Ai chịu?
Bạn, như tự viết ([Cách team Tech làm việc](#l-ways-of-working), `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/responsible-ai-use.md:13-14`).
```

```reveal
title: 2. Plugin quy trình của team cho Claude Code là gì?
`techcoop-workflow` từ marketplace `Techcoop-vn/techcoop-claude-plugins`, cài bằng `/plugin marketplace add` rồi `/plugin install` (`plugins:README.md:25-32`).
```

## Hiểu

Ba tầng trên do máy chạy; tầng dưới cùng chỉ người qua được.

```layers
title: Agent làm việc trong tc-api
Hướng dẫn :: CLAUDE.md gốc ~ luật chung | CLAUDE.md của service ~ thắng luật chung | REVIEW.md ~ khi review
Skill :: design-loop ~ trước code | smoke-test, ship-ready ~ bằng chứng, PR draft | deploy-watch ~ sau merge
Model :: Claude Code ~ phiên của bạn | AI gateway ~ bốn model, key cá nhân | Bot review ~ Codex và Claude
Cổng người :: Đồng ý Job và Approach | Merge | Duyệt production
```

| Khái niệm | Nghĩa | Nguồn |
|---|---|---|
| Hướng dẫn theo phạm vi | Sửa service nào đọc `CLAUDE.md` của service đó; `AGENTS.md` gốc trỏ về `CLAUDE.md` | `tc-api:CLAUDE.md:100-101`, `tc-api:AGENTS.md:1-3`, `services/farmgate/CLAUDE.md:95` |
| AI gateway | 60 USD mỗi người mỗi model mỗi tháng; chạm mức thì HTTP 401 tới đầu tháng sau | `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:3-5`, `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:96-99`, `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:119-120` |

### Chuỗi skill theo thứ tự

| Thứ tự | Skill | Dừng ở đâu |
|---|---|---|
| 1 | design-loop | Không duyệt, build, merge (`plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:58`) |
| 2 | smoke-test | Ghi rõ kịch bản chưa chạy (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:105-106`) |
| 3 | ship-ready (gồm pr-readiness) | PR draft, chờ CI; merge là việc người (`plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:481-482`) |
| 4 | pr-ui-evidence | Chỉ chụp màn hình (`plugins:README.md:14`) |
| 5 | deploy-watch | Hỏi trước khi chạm preprod, prod (`plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:32`) |
| khi có sự cố | incident-triage | Chỉ đọc; sửa thì chờ đồng ý (`plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:58`) |
| cuối phiên | handoff, done | done xin một lần đồng ý rồi dọn (`plugins:README.md:22-23`) |
| bọc cả vòng | ship-loop | Từ worktree tới Plane (`plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:19-25`) |

### Gateway: chi phí đến từ đâu

| Điều | Hệ quả | Nguồn |
|---|---|---|
| Cache là đòn bẩy lớn nhất | Giữ phiên dài rẻ hơn bắt đầu lại | `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:56-58` |
| Token suy luận tính là output | Trả lời ngắn chưa chắc rẻ | `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:59-61` |
| Cache mất khi ngồi yên | Gemini vài phút; Luna khoảng nửa giờ | `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:81-83` |
| Bot review cũng qua gateway | Không chạy lại mỗi lần push | `.github/workflows/ai-review.yml:3-6`, `.github/workflows/ai-review.yml:62` |
| Gateway cho công cụ kỹ sư | Nguyên tắc 28: sản phẩm gọi model qua ai-service | `arch:principles.md:93-98` |

### Năm rủi ro và cách chặn

| Rủi ro | Luật chặn | Nguồn |
|---|---|---|
| Code nghe hợp lý nhưng sai | Không bịa; Claim có bằng chứng; test phải thấy đỏ | `plugins:plugins/techcoop-workflow/skills/pr-readiness/SKILL.md:16`, `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:74-76`, `arch:verification.md:117` |
| Secret, dữ liệu khách trong prompt | Credential, dữ liệu cá nhân không vào chat, log | `arch:principles.md:102-103`, `arch:principles.md:82-84`, `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:148-149` |
| Vùng nhạy cảm | Auth, tiền, migration: người chốt Job, Approach | `arch:verification.md:15-21`, `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:54` |
| Diff quá lớn | Trên 500 dòng cần alignment; một PR một kết quả | `arch:verification.md:11-13`, `plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:81-83` |
| Tác dụng phụ | Hook SessionEnd dọn DB worktree FarmGate; `@claude` có thể push | `tc-api:.claude/settings.json:1-15`, `plugins:plugins/techcoop-workflow/skills/ship-loop/references/farmgate.md:39-41`, `ci-shared:README.md:34` |
| `CREATE EXTENSION` agent đề xuất | Production chỉ cho năm extension; CI xanh vẫn hỏng | `tc-api:REVIEW.md:26-36` |

## Làm

Mỗi tình huống: rủi ro nào, làm gì. Viết ra rồi mới mở đáp án.

| # | Tình huống |
|---|---|
| 1 | PR ghi "smoke tested", agent chỉ chạy `make test` |
| 2 | Log lỗi production có tên, số điện thoại khách |
| 3 | Ngày 18, `kimi-code` qua gateway báo HTTP 401 |
| 4 | Ticket sửa nhãn cột; diff 700 dòng, đổi tên hàm |
| 5 | Agent cho request qua khi không đọc được quyền |

```reveal
title: Đáp án
| # | Rủi ro | Làm gì |
|---|---|---|
| 1 | Nghe hợp lý nhưng sai | Unit test không phải smoke test; sửa Claim, chạy smoke-test thật (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:18-21`, `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:74-76`) |
| 2 | Dữ liệu khách | Không dán; lọc trường cá nhân trước (`arch:principles.md:82-84`, `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/responsible-ai-use.md:44-46`) |
| 3 | Hết ngân sách model đó | Key treo tới đầu tháng sau; chuyển model khác (`infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:119-120`) |
| 4 | Diff quá lớn | Bỏ phần đổi tên, tách ticket riêng (`arch:verification.md:11-13`, `plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:81-83`) |
| 5 | Vùng nhạy cảm, fail-open | Nêu thành quyết định trong Review requested; mặc định chặn (`arch:verification.md:58-62`, `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:80-82`) |
```

## Kiểm tra

```quiz
? Agent sửa file trong services/farmgate. Mở PR theo luật nào?
- Chỉ CLAUDE.md gốc của monorepo
+ CLAUDE.md của FarmGate
- Mẫu PR có sẵn của FarmNet
! Đọc CLAUDE.md theo phạm vi (`tc-api:CLAUDE.md:100-101`, `services/farmgate/CLAUDE.md:95`).

? Cần model ngoài Claude cho Codex CLI. Lấy key đâu?
- Mượn key đồng nghiệp
- Key nhà cung cấp của ai-service
+ Key cá nhân trên AI gateway
! Mỗi người một key (`infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:3-5`).

? CI xanh, bot không comment. Ai merge?
+ Một người có quyền, sau khi đọc PR
- ship-ready tự merge
- Bot Claude qua comment @claude
! ship-ready dừng ở cổng merge (`plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:481-482`).

? Kết thúc phiên trong worktree FarmGate. DB ra sao?
- Còn nguyên tới khi tự xoá
+ Hook SessionEnd dọn DB và filestore
- Sao lưu lên kho chung
! `tc-api:.claude/settings.json:1-15` chạy `session-cleanup.sh` (`plugins:plugins/techcoop-workflow/skills/ship-loop/references/farmgate.md:39-41`).
```

## Đọc thêm

- `plugins:README.md`: mọi skill và plugin của team.
- `infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md`: model, giá, cache, hạn mức.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/responsible-ai-use.md`: chính sách AI có trách nhiệm.
