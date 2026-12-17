---
id: first-week
title: "Tuần đầu: quyền truy cập, công cụ, kênh liên lạc"
level: start
kind: reference
minutes: 10
roles: [all]
prereq: [welcome]
summary: Xin quyền ngay ngày 1 theo vai trò, cài công cụ, biết hỏi ai ở đâu, và lịch tuần đầu với ba lab dựng máy chạy song song phần Business.
owner_team: platform
verified: 2026-11-26
goals:
  - Gửi đủ yêu cầu quyền của vai trò mình ngay ngày 1, đúng thứ tự phụ thuộc
  - Cài đúng công cụ của vai trò và kiểm bằng lệnh có sẵn
  - Biết hỏi ai, ở kênh nào, cho từng loại việc
sources:
  - infra:docs/onboarding.md
  - tc-api:README.md
  - dwh:dev/README.md
---

## Khởi động

```reveal
title: Lộ trình có mấy phần, mốc đầu tiên là ngày nào?
Bốn phần (Business, Systems, Tracks, Milestones, cộng Orientation ở đầu); mốc đầu là Business check ngày 7.
```

```reveal
title: Bài và code nói khác nhau thì tin bên nào?
Code trên nhánh `main`; bấm citation cần quyền đọc GitHub.
```

## Hiểu

```facts
12 chỗ :: cấp quyền, không tự đồng bộ
! vài ngày :: một quyền thường mất
Ngày 7 :: Business check với mentor
```

Nguồn: `infra:docs/onboarding.md:44-45`. Thứ tự quan trọng vì quyền này mở quyền kia (`infra:docs/onboarding.md:61-78`, `infra:docs/onboarding.md:118-130`).

```tree
title: Quyền nào mở quyền nào
Tài khoản @techcoop.vn | Google Workspace, gốc mọi quyền, cấp tay
  Google Drive | đi cùng Workspace
  Plane | chỉ cần Workspace, đăng nhập Google
  Entra | tài khoản Microsoft, đăng nhập qua Google
    Azure tc-devs | kéo image Docker công ty
    AI gateway | khoá riêng mỗi người, mỗi model
    Dokploy, Jenkins, SigNoz | deploy, CI, log và trace
    Secret dev của tc-api | GCP Secret Manager, cho make secrets
    Ghế claude.ai | cấp tay
    Nhóm warehouse-dev | chỉ Data: tải bản chụp warehouse
  GitHub org Techcoop-vn | cần GitHub handle, không đoán từ email
```

| Luật | Nguồn |
|---|---|
| Plane không cần Entra; quyền cloud khác thì cần | `infra:docs/onboarding.md:127-129` |
| Ngày 1 nhờ mentor chạy báo cáo "còn thiếu gì", chỉ in | `infra:docs/onboarding.md:15-21` |
| Chỉ xong khi chính bạn làm được và báo lại | `infra:docs/onboarding.md:179-192` |

### Phần A: xin quyền ngày 1

| Quyền | Ai cần | Phép thử khi đã có |
|---|---|---|
| Tài khoản @techcoop.vn, Slack, Google Drive | mọi người | vào Slack, mở shared drive |
| Plane `projects.techcoop.dev` | mọi người | thấy project của team (`infra:docs/plane-mcp-setup.md:3`) |
| GitHub org `Techcoop-vn` | mọi người trong Tech | citation mở được, không 404 |
| SigNoz (mặc định chỉ xem) | kỹ sư, QA | thấy danh sách service |
| Jenkins | kỹ sư, QA | thấy job của repo mình |
| Dokploy | kỹ sư; project chọn từng người | thấy project được giao |
| Secret dev của tc-api | kỹ sư chạy stack dev | `make secrets TARGET=farmhub` không lỗi quyền (`tc-api:README.md:40-45`) |
| AI gateway | kỹ sư | gọi được model sau `az login` (`infra:terraform/environments/azure-prod/ai-gateway/developer-guide.md:122-128`) |
| Azure tc-devs (kéo image) | Odoo, Data | Odoo: `make build-fast` chạy (`services/farmnet/README.md:40`) |

| Vai | Thêm gì | Nguồn |
|---|---|---|
| Data | Nhóm Entra `warehouse-dev` cho `make dev-pull`; chỉ đọc | `dwh:README.md:53`, `dwh:dev/README.md:119-121` |
| Data | Bản chụp **có dữ liệu cá nhân**: `make dev-clean`, không chép, không chụp | `dwh:dev/README.md:184-192` |
| Data | Ký nhận ở [Truy cập và xử lý dữ liệu](#l-data-access-and-handling) trước ngày 30 | |
| Mobile | Mentor cấp `TARGET=anchor`, `TARGET=cerify`, OTP giả, trước tuần 3 | `integration/e2e/README.md:3` |
| Mobile | e2e chuẩn không có anchor-server, Cerify; OTP giả chỉ local, test | `services/anchor-server/cmd/server/main.go:81-87` |
| Odoo | Chưa có dump FarmNet sạch thì lab Odoo chạy FarmGate seed | `services/farmgate/Makefile:535` |
| Product | Plane, Slack, Drive; môi trường nghiệm thu tuần 3 | |

> [!rule] Không tải dump production có dữ liệu cá nhân về laptop; ngoại lệ duy nhất là luồng dev warehouse của Data.

### Phần B: công cụ theo vai trò

| Công cụ | Ai cần | Kiểm hoặc nguồn |
|---|---|---|
| git, `gh`, Claude Code | mọi kỹ sư | `gh auth status` |
| Docker Engine có Compose v2 (Docker Desktop, OrbStack) | mọi kỹ sư | `dwh:dev/README.md:116` |
| Go 1.25, air, Bun, Node, Docker, gcloud, golangci-lint v2.12.2, buf, gofumpt v0.7.0 | kỹ sư làm trong `tc-api` | `make doctor` (`scripts/doctor.sh:49-57`, `scripts/doctor.sh:42-44`); `make doctor FIX=1` gợi ý cài (`tc-api:README.md:48`) |
| Node 22 | Frontend, Backend | `tc-api:CLAUDE.md:10` |
| Java | ai chạy `make gen-api TARGET=farmhub` | `services/bizapp_next/package.json:14`; hỏi mentor bản |
| grpcurl | Backend, QA | lab gRPC |
| Python 3, uv | Data, Groot | `dwh:README.md:53`, `tc-api:CLAUDE.md:16` |
| Azure CLI (`az`) | mọi kỹ sư; Data (`make dev-pull`); Odoo (`make build-fast`) | `dwh:dev/README.md:118` |
| Flutter 3.41.6 | Mobile (app QC) | `qc-app:README.md:7` |
| React Native, Expo | Mobile (app Connect) | `connect-app:README.md:12` |
| Terraform 1.14 trở lên | Platform | `infra:terraform/environments/azure-people-snapshots/main.tf:2` |

### Kênh và hỏi ai

| Việc | Hỏi ai | Ở đâu |
|---|---|---|
| Workspace, Drive, Slack | quản trị Google Workspace | qua mentor |
| GitHub, Entra, Dokploy, Jenkins, SigNoz, secret, AI gateway, `warehouse-dev` | quản trị hạ tầng (chủ `techcoop-infrastructure`) | qua mentor, kèm GitHub handle |
| Project Plane, ticket đầu | lead của team | Plane |
| Dev stack Mobile, dump FarmNet, môi trường nghiệm thu | mentor | 1:1 |
| Review code | `CODEOWNERS` của đường dẫn (`tc-api:.github/CODEOWNERS`) | PR |
| Nghiệp vụ, onboarding sản phẩm | chủ nghiệp vụ mentor giới thiệu | `#tech-onboarding-sessions` |
| Môi trường dev chung | đội nền tảng | `#dev-envs` (tự vào) |
| Kẹt kỹ thuật quá 30 phút | đồng đội trong team | kênh dự án, trong thread |

| Kênh dự án theo team (tên lúc viết; đổi thì hỏi mentor) | Ghi chú |
|---|---|
| `#project-farm-hub`, `#fn-fl-dev`, `#project-odoo-dev`, `#project-export-system` | |
| `#farmgate-dev` | riêng tư, cần được mời |
| Cách dùng | kênh công khai, trong thread, hạn chế `@channel` |

### Lịch tuần đầu

| Ngày | Business (khoảng 2 giờ mỗi ngày) | Song song (kỹ sư) |
|---|---|---|
| 1 | Bài này; xin mọi quyền; bắt đầu B1 | [Tour monorepo](#l-monorepo-tour) |
| 2 | B1, B2 | [Cài công cụ](#l-lab-setup-tools): `make doctor` xanh |
| 3 | B3; mentor nhắc quyền còn thiếu | [Stack e2e](#l-lab-setup-e2e): không cần secret |
| 4–5 | B3, B4 | [Stack dev tc-api](#l-lab-setup-tc-api): khi có secret |
| 6 | Business practice, ôn tập | Dọn chỗ còn kẹt |
| 7 | Business check với mentor | |

Lab e2e chạy trước khi có secret vì stack e2e không đọc file env dùng chung (`integration/e2e/farmhub/docker-compose.yml`).

## Làm

```check
title: Ngày 1
- [ ] Gửi mentor GitHub handle :: Handle khác tên email
- [ ] Nhờ mentor chạy báo cáo "còn thiếu gì"
- [ ] Xin từng quyền vai mình cần ở Phần A
- [ ] Data: xin warehouse-dev, đọc mục Data handling của dwh dev/README
- [ ] Mobile: hẹn mentor ngày có dev stack anchor, cerify
- [ ] Odoo: hỏi mentor dump FarmNet đã làm sạch
- [ ] Vào #tech-onboarding-sessions, #dev-envs, kênh dự án của team
- [ ] Kỹ sư: cài công cụ Phần B, chạy make doctor
```

```check
title: Ngày 3
- [ ] Làm lại phép thử từng quyền :: Chỉ tính khi chính bạn làm được
- [ ] Gửi mentor danh sách quyền còn thiếu
- [ ] Kỹ sư: stack e2e đã chạy, hoặc ghi bước đang kẹt
```

## Kiểm tra

```quiz
? Chưa có Entra. Quyền nào dùng được ngay?
- AI gateway, chỉ cần email công ty
+ Plane, đăng nhập bằng Google Workspace
- SigNoz, quyền chỉ xem
! Quyền cloud khác đứng sau Entra (`infra:docs/onboarding.md:127-129`).

? Đã được thêm vào nhóm quyền. Khi nào là xong?
- Khi nhận thông báo đã thêm
- Khi lệnh cấp quyền chạy thành công
+ Khi chính bạn làm được việc đó
! Người dùng tự xác nhận là bước cuối (`infra:docs/onboarding.md:186-188`).

? Data đã chạy `make dev-pull`. Việc nào đúng luật?
- Chép dump lên Drive cho đồng nghiệp
+ `make dev-clean` khi xong, không chép đi
- Chụp bảng có tên khách vào ticket
! Bản chụp có dữ liệu cá nhân (`dwh:dev/README.md:186-191`).

? Mobile: ai bật OTP giả cho dev stack anchor?
+ Mentor, vì chỉ bật ở local hoặc test
- Bạn tự bật trên preprod
- Không ai, anchor-server không có OTP giả
! Mã giả là hằng số (`services/anchor-server/cmd/server/main.go:81-87`).
```

## Đọc thêm

- `infra:docs/onboarding.md`: mười hai chỗ cấp quyền và thứ tự.
- `dwh:dev/README.md`: luật dữ liệu; Data đọc hết trước `make dev-pull`.
- Tài liệu "EngineeringOnboarding" trên Drive của team: kênh Slack, văn hoá đội; khác repo thì luật repo thắng.
