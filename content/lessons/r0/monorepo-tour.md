---
id: monorepo-tour
title: Tour monorepo tc-api
level: theory
kind: concept
minutes: 9
roles: [backend, odoo, frontend, mobile, data, qa, devops]
prereq: [welcome, first-week]
summary: Cây thư mục tc-api, file nào đọc trước, root Makefile và TARGET, worktree và DEV_SLOT, env dùng chung ở ~/.config/tc-api, và các repo nằm ngoài monorepo.
owner_team: platform
verified: 2026-11-26
goals:
  - Chỉ ra thư mục chứa một service bất kỳ, test tích hợp, script dev và script deploy trong tc-api
  - Nói được bốn file cần đọc trước khi sửa một vùng code, theo đúng thứ tự
  - Tính được cổng web, API, gRPC của FarmHub ở một slot cho trước, và biết env của mình nằm ở đâu
  - Biết một việc thuộc repo nào khi nó không nằm trong tc-api
sources:
  - tc-api:README.md
  - tc-api:CLAUDE.md
  - tc-api:Makefile
  - scripts/dev-slot-env.sh
  - arch:system-map.md
---

## Khởi động

```reveal
title: Citation `services/farmhub/Makefile` không tiền tố thuộc repo nào?
`tc-api`; file ở gốc ghi `tc-api:Makefile`, repo khác có `arch:`, `infra:`, `dwh:`.
```

```reveal
title: Chưa có secret dev, tuần đầu làm được gì?
Đọc code, cài công cụ, chạy stack e2e; stack dev mới cần secret (`tc-api:README.md:24`).
```

```reveal
title: Bài học và repo nói khác nhau. Tin bên nào?
Tin code trên `main`, rồi báo bài sai.
```

## Hiểu

`tc-api` là monorepo: nhiều service chung một repo, mỗi service build, test, phát hành độc lập với `Makefile` riêng (`tc-api:README.md:7`, `tc-api:CLAUDE.md:3-4`).

```tree
title: Monorepo tc-api (ảnh chụp 26/11/2026)
tc-api | Techcoop-vn/tc-api, nhánh main
  services | mỗi service một Makefile
    tc-services | Go gRPC, dữ liệu lõi, proto
    farmhub | Go BFF cho FarmHub
    bizapp_next | Bun: web FarmHub, Cerify, zalo-admin
    farmgate | Odoo 16: ERP xuất khẩu
    farmnet, farmlink | Odoo: ERP nội địa, core banking
    anchor-server, cerify, bank-service | Go
    ai-service, groot, vng-proxy | AI, Slack, proxy Zalo
    shared | thư viện Go dùng chung
  integration | test E2E xuyên service
  scripts | script dev, scripts/ci
  deploy | deploy dev slot, phát hành
  docs | observability, khôi phục preprod
  tools | archlint, odoo-e2e
  Makefile | lệnh gốc, chọn bằng TARGET
  CLAUDE.md, AGENTS.md, REVIEW.md | luật của repo
```

| Nguồn của cây | Phủ |
|---|---|
| `tc-api:README.md:9-20`, `tc-api:CLAUDE.md:6-16` | Phần lớn service |
| `services/farmnet/CLAUDE.md`, `services/farmlink/CLAUDE.md`, `services/ai-service/CLAUDE.md` | Ba service còn lại |

### TARGET: một lệnh, nhiều service

| Lệnh | `TARGET` | Bằng chứng |
|---|---|---|
| Mọi lệnh gốc | Bỏ trống là `all` | `tc-api:Makefile:16` |
| `build` với `all` | Không có FarmGate | `tc-api:Makefile:10-15` |
| `test`, `fmt`, `lint` với `all` | `QUALITY_SERVICES`, có FarmGate | `tc-api:Makefile:15` |
| `dev`, `start`, `stop`, `logs` | Bắt buộc ghi | `tc-api:Makefile:54-62` |
| `gen-api TARGET=farmhub` | Không sửa code sinh ra | `tc-api:CLAUDE.md:50-59` |

### Worktree, DEV_SLOT, env dùng chung

| Ý | Luật | Bằng chứng |
|---|---|---|
| Không làm trên `main` | `make add-worktree BRANCH=<nhánh>` | `tc-api:CLAUDE.md:86-87` |
| `make add-worktree` | `.worktrees/<tên-nhánh>`, tự `make setup` | `tc-api:Makefile:387-397` |
| Slot 0–9 | Tính từ đường dẫn, hoặc `DEV_SLOT=N` | `scripts/dev-slot-env.sh:43-58` |
| Postgres local | Dùng chung giữa worktree | `tc-api:CLAUDE.md:79-82` |
| Env | `~/.config/tc-api/`, trừ FarmGate | `tc-api:CLAUDE.md:67-77` |

| Stack | Web | API | gRPC | Nguồn |
|---|---|---|---|---|
| FarmHub | 3100 + slot | 8100 + slot | 50100 + slot | `scripts/dev-slot-env.sh:61-67` |
| Cerify | 3200 + slot | 8200 + slot | không có | `scripts/dev-slot-env.sh:68-73` |
| Anchor | không có web | 8300 + slot | 50300 + slot | `scripts/dev-slot-env.sh:74-85` |

### Đọc file nào trước

| Thứ tự | File | Bằng chứng |
|---|---|---|
| 1 | `tc-api:CLAUDE.md` | `tc-api:AGENTS.md:3` |
| 2 | `CLAUDE.md` của thư mục sửa | `tc-api:CLAUDE.md:100-101` |
| 3 | ARCHITECTURE.md trong docs của service | `services/tc-services/docs/ARCHITECTURE.md` |
| 4 | Mọi `REVIEW.md`, khi review | `tc-api:REVIEW.md:3-4` |

### Những repo nằm ngoài tc-api

| Repo (tiền tố) | Chứa gì | Đọc trước |
|---|---|---|
| `techcoop-architecture` (`arch:`) | Bản đồ hệ thống, nguyên tắc | `arch:system-map.md` |
| `techcoop-infrastructure` (`infra:`) | Terraform, Dokploy, Jenkins | `infra:AGENTS.md` |
| `datawarehouse` (`dwh:`) | dbt, Superset | `dwh:README.md` |
| `techcoop_frappe` (`frappe:`) | HR portal, CRM3S | `frappe:README.md` |
| `anchor-app-v2` (`connect-app:`) | App mobile TechCoop Connect | `connect-app:README.md` |
| `qc-app` (`qc-app:`) | App QC hiện trường của Cerify | `qc-app:README.md` |
| `invoice-service` (`invoice:`) | Thu, kiểm hoá đơn điện tử | `invoice:README.md` |
| `ci-shared` (`ci-shared:`) | Bước Jenkins dùng chung | `ci-shared:README.md` |
| `techcoop-claude-plugins` (`plugins:`) | Skill quy trình của đội | `plugins:README.md` |

Vai trò từng hệ thống: [#map](#map).

## Làm

```reveal
title: 1. Worktree ở slot 4. FarmHub web, API, gRPC ở cổng nào?
3104, 8104, 50104 (`scripts/dev-slot-env.sh:61-67`).
```

```reveal
title: 2. Tạo worktree thứ hai có phải chạy lại make secrets?
Không: `make setup` chỉ symlink từ `~/.config/tc-api/` (`tc-api:Makefile:397`), trừ FarmGate gộp vào `.env`.
```

```reveal
title: 3. Tài nguyên Azure và Superset ở repo nào?
Azure: `techcoop-infrastructure`, Terraform qua PR (`infra:AGENTS.md`); Superset: `datawarehouse` (`arch:system-map.md:24`).
```

## Kiểm tra

```quiz
? Tạo worktree đúng cách trong tc-api?
- git worktree add rồi tự symlink env
+ make add-worktree BRANCH=feat-x
- git checkout -b ngay trong bản clone
! `tc-api:Makefile:387-397`.

? Slot 7. FarmHub API ở cổng nào?
+ 8107
- 3107
- 50107
! API là 8100 + slot (`scripts/dev-slot-env.sh:61-67`).

? Review PR đổi services/farmgate. Đọc thêm file nào?
- Chỉ README.md của FarmGate
- docs/ARCHITECTURE.md ở gốc tc-api
+ REVIEW.md ở gốc và của farmgate
! `tc-api:REVIEW.md:3-4`; gốc không có ARCHITECTURE.md.

? Code app mobile TechCoop Connect ở đâu?
- services/anchor-server trong tc-api
+ Repo anchor-app-v2 (connect-app:)
- services/bizapp_next/apps/zalo-admin
! `anchor-server` là backend (`arch:system-map.md:19`).
```

## Đọc thêm

- `tc-api:CLAUDE.md`: Workflow và Testing conventions.
- `tc-api:README.md`: dựng máy lần đầu.
- `arch:system-map.md`: trước việc xuyên service.
