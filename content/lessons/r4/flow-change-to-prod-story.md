---
id: flow-change-to-prod-story
title: Một thay đổi đi từ nhánh tới production, rồi bị rollback
level: theory
kind: flow
minutes: 10
roles: [devops, backend, odoo, frontend, qa]
prereq: [environments-runtime, lab-setup-tc-api]
scene: change-to-prod-system
summary: Đi theo một sửa ở FarmHub BFF qua worktree, hook pre-commit, PR, Jenkins Detect Changes, lane CI, merge, tag do Buzz tạo, job Jenkins build bốn image, preprod, duyệt production trên Buzz, rồi một lần lỗi sau deploy và rollback; kèm hai bẫy khi lùi là log container bị xoá và schema không lùi theo image.
owner_team: platform
verified: 2026-12-14
goals:
  - Đoán đúng những lane CI một PR sẽ chạy từ danh sách file đổi, rồi kiểm lại bằng scripts/ci/detect-changes.sh
  - Giải thích vì sao merge vào main không đổi production, và chỉ ra job Jenkins và bước duyệt Buzz giữ cổng production
  - Nói được ba việc phải làm trước khi rollback FarmHub và vì sao lùi image không lùi schema
  - Chọn đúng đường rollback cho FarmHub, FarmNet, FarmGate và Groot
sources:
  - tc-api:deploy/farmhub/Jenkinsfile.release-tag
  - infra:jenkins/release-lib/CONTRACT.md
  - scripts/ci/change-routing/contract-inputs.tsv
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
---

## Làm

| Bước trong scene | Ai làm | File chính |
|---|---|---|
| Worktree, hook | Kỹ sư, máy local | `tc-api:scripts/ci/run-pre-commit.py:289-381` |
| Detect Changes | Jenkins | `scripts/ci/detect-changes.sh` |
| Lane, CI Gate | Jenkins | `tc-api:Jenkinsfile:3447-3456` |
| Build image theo tag | Jenkins `releases/farmhub/run` | `infra:jenkins/Jenkinsfile.farmhub-release:3-20` |
| Preprod | Cùng job Jenkins, không duyệt | `infra:jenkins/Jenkinsfile.farmhub-release:56-69` |
| Production | Người duyệt trên Buzz | `infra:jenkins/release-lib/CONTRACT.md:343-348` |
| Kiểm sau deploy | Skill `deploy-watch` | `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md` |

Mở file, tự trả lời, rồi mới mở đáp án.

```reveal
title: 1. PR chỉ đổi một .proto dưới tc-services/proto/order/. Vì sao có FarmHub?
farmhub, anchor-server, Cerify import client sinh từ `proto/` nên bật `run_farmhub_be`, `run_anchor_be`, `run_cerify_be` (`scripts/ci/change-routing/contract-inputs.tsv:21-25`).
```

```reveal
title: 2. PR chỉ thêm migration tc-services. farmhub-be có chạy không?
Không: chỉ bật `run_tc_services` và `run_farmhub_e2e` (`scripts/ci/change-routing/contract-inputs.tsv:20`).
```

```reveal
title: 3. Merge 10:00, 15:00 production vẫn lỗi cũ. Kiểm gì?
| Thứ tự | Kiểm | Bằng chứng |
|---|---|---|
| 1 | Có tag `farmhub/v*` chưa | `tc-api:deploy/farmhub/Jenkinsfile.release-tag:11-14` |
| 2 | Bốn image build xong, preprod đạt | `infra:jenkins/release-lib/CONTRACT.md:335-342` |
| 3 | Job đang chờ duyệt trên Buzz? | `infra:jenkins/release-lib/CONTRACT.md:343-348` |
| 4 | `deploy-watch`: đúng digest | `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:58-65` |
```

```reveal
title: 4. v0.50.4 xoá cột v0.50.3 còn đọc. Rollback về v0.50.3 thì sao?
Container chỉ `migrate up`, cột không về nên v0.50.3 lỗi; chia hai bản: ngừng đọc, rồi mới xoá (`services/tc-services/scripts/docker-entrypoint.sh:54-61`).
```

```reveal
title: 5. Lùi khẩn FarmHub, FarmNet, Groot. Đường lùi mỗi cái?
| Sản phẩm | Đường lùi | Bằng chứng |
|---|---|---|
| FarmHub | Buzz lùi về bản trước, có người duyệt | `infra:jenkins/release-lib/CONTRACT.md:362-367` |
| FarmNet | Job `releases/farmnet/run`, duyệt trên Buzz | `infra:jenkins/release-lib/resources/techcoop/release/registry/farmnet.json:6-11` |
| Groot | Quản trị viên chạy `groot-prod/groot-deploy`, tag cũ | `tc-api:README.md:243-245` |
| FarmGate | `services/farmgate/docs/release-rollback.md` | |
```

## Kiểm tra

```quiz
? PR vừa merge. Production FarmHub đổi lúc nào?
- Khi CI Gate trên main xanh
- Khi lane farmhub-e2e trên main xong
+ Có tag farmhub/v* và người duyệt trên Buzz
! Deploy theo tag, production chờ duyệt (`infra:jenkins/release-lib/CONTRACT.md:335-348`).

? /api/health trả 200. Đã "deploy xong" chưa?
- Rồi, bản mới chạy đúng
+ Chưa, phải thấy thay đổi chạy, log sạch
- Chưa, chờ preprod deploy sau đó
! Đúng bản, đã rollout, đang phục vụ (`plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:16-22`).

? Revert PR sửa alerts.production.json của FarmNet. Rule SigNoz?
- Về bản cũ khi revert được merge
+ Không đổi; áp lại bằng tay
- Về bản cũ ở lần phát hành kế
! Revert git không lùi SigNoz (`docs/observability-alerts.md:35-36`).

? Lùi FarmHub về bản 4 tháng trước. Điều gì chặn?
- Jenkins cấm deploy tag cũ
- Dokploy xoá image quá 30 ngày
+ Lệnh lùi chỉ về bản ngay trước
! Buzz lùi từ lần deploy production mới nhất (`infra:jenkins/release-lib/CONTRACT.md:362-365`).
```

## Đọc thêm

- `infra:jenkins/release-lib/CONTRACT.md`: duyệt Buzz, rollback, receipt.
- `scripts/ci/change-routing/contract-inputs.tsv`: đường dẫn nào bật lane nào.
- `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md`: ba điều chứng minh sau deploy.
