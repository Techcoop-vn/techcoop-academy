---
id: flow-change-to-prod-story
title: Một thay đổi đi từ nhánh tới production, rồi bị rollback
level: theory
kind: flow
minutes: 10
roles: [devops, backend, odoo, frontend, qa]
prereq: [environments-runtime, lab-setup-tc-api]
scene: change-to-prod-system
summary: Đi theo một sửa ở FarmHub BFF qua worktree, hook pre-commit, PR, Jenkins Detect Changes, lane CI, merge, tag, bốn workflow build, preprod, cổng duyệt production, rồi một lần lỗi sau deploy và rollback; kèm hai bẫy khi lùi là log container bị xoá và schema không lùi theo image.
verified: 2026-12-02
goals:
  - Đoán đúng những lane CI một PR sẽ chạy từ danh sách file đổi, rồi kiểm lại bằng scripts/ci/detect-changes.sh
  - Giải thích vì sao merge vào main không đổi production, và chỉ ra workflow cùng environment giữ cổng duyệt
  - Nói được ba việc phải làm trước khi rollback FarmHub và vì sao lùi image không lùi schema
  - Chọn đúng đường rollback cho FarmHub, FarmNet, FarmGate và Groot
sources:
  - tc-api:.github/workflows/release-production.yml
  - scripts/ci/detect-changes.sh
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
---

## Làm

| Bước trong scene | Ai làm | File chính |
|---|---|---|
| Worktree, hook | Kỹ sư, máy local | `tc-api:.husky/pre-commit:81-89` |
| Detect Changes | Jenkins | `scripts/ci/detect-changes.sh` |
| Lane, CI Gate | Jenkins | `tc-api:Jenkinsfile:3219-3228` |
| Build image theo tag | GitHub Actions | `tc-api:.github/workflows/build-release-tag-farmhub-be.yml` |
| Preprod | GitHub Actions, không duyệt | `tc-api:.github/workflows/release-preprod.yml` |
| Production | Environment `production-gate` | `tc-api:.github/workflows/release-production.yml:209-212` |
| Kiểm sau deploy | Skill `deploy-watch` | `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md` |

Mở file, tự trả lời, rồi mới mở đáp án.

```reveal
title: 1. PR chỉ đổi một .proto dưới tc-services/proto/order/. Vì sao có FarmHub?
farmhub, anchor-server, Cerify import client sinh từ `proto/` nên bật `run_farmhub_be`, `run_anchor_be`, `run_cerify_be` (`scripts/ci/detect-changes.sh:306-317`).
```

```reveal
title: 2. PR chỉ thêm migration tc-services. farmhub-be có chạy không?
Không: chỉ bật `run_tc_services` và `run_farmhub_e2e` (`scripts/ci/detect-changes.sh:279-281`).
```

```reveal
title: 3. Merge 10:00, 15:00 production vẫn lỗi cũ. Kiểm gì?
| Thứ tự | Kiểm | Bằng chứng |
|---|---|---|
| 1 | Có tag `farmhub/v*` chưa | `tc-api:.github/workflows/release-production.yml:25-33` |
| 2 | Bốn build xanh, chờ tối đa 45 phút | `tc-api:.github/workflows/release-production.yml:136-143` |
| 3 | Đứng ở `production-gate` chờ duyệt? | `tc-api:.github/workflows/release-production.yml:209-212` |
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
| FarmHub | `release-production.yml`, `version_tag` trước | `tc-api:.github/workflows/release-production.yml:25-33` |
| FarmNet | `release-farmnet.yml`, cổng `farmnet-production-gate` | `tc-api:.github/workflows/release-farmnet.yml:1-23` |
| Groot | Quản trị viên chạy `groot-prod/groot-deploy`, tag cũ | `tc-api:README.md:243-245` |
| FarmGate | `services/farmgate/docs/release-rollback.md` | |
```

## Kiểm tra

```quiz
? PR vừa merge. Production FarmHub đổi lúc nào?
- Khi CI Gate trên main xanh
- Khi lane farmhub-e2e trên main xong
+ Có tag farmhub/v* và người duyệt gate
! Deploy theo tag, job cần duyệt (`tc-api:.github/workflows/release-production.yml:209-212`).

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
- production-gate cấm tag cũ
- Dokploy xoá image quá 30 ngày
+ Receipt image cũ hết hạn 90 ngày
! Thiếu receipt thì release dừng (`deploy/dev/README.md:139-141`).
```

## Đọc thêm

- `tc-api:.github/workflows/release-production.yml`: chú thích đầu file về bốn build và `compose.deploy`.
- `scripts/ci/detect-changes.sh`: luật định tuyến lane, `--files-from`.
- `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md`: ba điều chứng minh sau deploy.
