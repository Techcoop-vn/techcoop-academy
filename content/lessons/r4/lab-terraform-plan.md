---
id: lab-terraform-plan
title: Một PR Terraform: plan, review, apply
level: practice
kind: lab
minutes: 30
roles: [devops]
prereq: [lab-deploy-trace]
summary: Hạ tầng TechCoop nằm trong techcoop-infrastructure và chỉ đổi qua PR Terraform. Lab đọc một PR đã apply, kiểm cấu hình offline trong worktree sạch, đọc biên bản apply và lần drift check, rồi giải thích apply đã đổi gì. Không apply, không plan bằng quyền ghi.
owner_team: platform
verified: 2026-12-02
goals:
  - Kể đúng thứ tự PR, kiểm offline, merge, plan đã lưu, apply bởi người, biên bản, kiểm drift, và nói bước nào do máy, bước nào do người
  - Chạy terraform fmt, init -backend=false và validate cho một environment trong worktree sạch, không cần quyền cloud
  - Đọc biên bản "Applied at" của một PR và giải thích từng con số thêm, đổi, xoá
  - Nhận ra ba lỗi review hay gặp trong PR Terraform - destroy không chủ đích, -var cho giá trị sống, tạo lại tài nguyên đã có thay vì đọc bằng data
sources:
  - infra:AGENTS.md
  - infra:README.md
  - infra:.github/workflows/terraform-drift.yml
---

## Khởi động

```reveal
title: FarmHub lên production: máy hay người quyết?
Máy làm gần hết, người duyệt `production-gate`; Terraform thì không CI nào apply, người apply (`infra:AGENTS.md:84-86`).
```

## Hiểu

Mọi tài nguyên Azure tạo bằng Terraform trong `techcoop-infrastructure`, qua PR; không tạo tay (`infra:AGENTS.md:3-13`).

```seq
title: Một PR Terraform từ nhánh tới hạ tầng thật
actors: eng=Kỹ sư | jk=Jenkins | gh=GitHub | op=Người apply | cloud=Azure/AWS | drift=terraform-drift
eng -> gh: PR vào main @ infra:AGENTS.md:70-80
gh ->> jk: Core validation @ infra:Jenkinsfile:14-62 :: Kiểm offline, không plan thật.
gh ->> drift: merge kích plan chỉ đọc @ infra:.github/workflows/terraform-drift.yml:8-36
op -> cloud: apply plan đã lưu, sinh từ main @ infra:AGENTS.md:109-115 :: Không apply destroy ngoài ý muốn.
op -> gh: comment Applied at <sha> @ infra:AGENTS.md:116-119
op ->> drift: dispatch với expected_sha @ infra:README.md:29-38
drift ->> gh: kiểm hằng ngày, lệch thì báo @ infra:AGENTS.md:120-125
```

| Khái niệm | Điều phải nhớ | Bằng chứng |
|---|---|---|
| Drift | `main` khác hạ tầng thật; kiểm 01:00 UTC | `infra:README.md:21-27` |

| Luật review | Bằng chứng |
|---|---|
| Giá trị sống trong `*.auto.tfvars.json`, không `-var` | `infra:AGENTS.md:93-98` |
| Tài nguyên có sẵn đọc bằng `data` | `infra:AGENTS.md:28-30` |

> [!trap] Merge định nghĩa Dokploy trong cùng repo là áp ngay (`infra:docs/deployment-operations.md:296`).

## Làm

Bước 1–7 không cần quyền cloud; bước 8 chỉ khi mentor ngồi cùng.

```lab
title: Đọc và kiểm lại một PR Terraform đã apply
env: Quyền đọc Techcoop-vn/techcoop-infrastructure, gh đã đăng nhập, Terraform >= 1.14 (thấp hơn không init được mọi environment). Không cần az login hay AWS credentials.
1. Clone repo hạ tầng, tìm PR đã có biên bản apply.
$ gh repo clone Techcoop-vn/techcoop-infrastructure
$ gh search prs --repo Techcoop-vn/techcoop-infrastructure "Applied at" --merged --limit 5
= Năm PR đã merge, tiêu đề dạng feat(azure): ..., chore(azure): ...
2. Chọn PR N, xem file đổi.
$ gh pr view N --repo Techcoop-vn/techcoop-infrastructure --json files --jq '.files[].path'
= Đường dẫn dưới terraform/environments/<env>/, thường có cả file *.auto.tfvars.json
3. Đọc biên bản apply.
$ gh pr view N --repo Techcoop-vn/techcoop-infrastructure --comments
= Một comment bắt đầu bằng "Applied at <sha>", có số thêm, đổi, xoá của plan và phần đọc lại sau apply
4. Tạo worktree sạch ở commit merge của PR.
$ git -C techcoop-infrastructure fetch origin
$ git -C techcoop-infrastructure worktree add ../infra-review-N MERGE_SHA
= Thư mục infra-review-N ở đúng commit đó
? Lấy MERGE_SHA bằng gh pr view N --repo Techcoop-vn/techcoop-infrastructure --json mergeCommit --jq .mergeCommit.oid
5. Xem environment đòi Terraform bản nào.
$ grep -n required_version infra-review-N/terraform/environments/ENV/main.tf
= Một dòng required_version, từ >= 1.5 tới >= 1.14 tuỳ environment
6. Kiểm định dạng và cấu hình, không chạm state.
$ cd infra-review-N/terraform/environments/ENV
$ terraform fmt -check
$ terraform init -backend=false
$ terraform validate
= fmt không in file nào; validate báo Success! The configuration is valid.
? init đòi bản cao hơn: cài >= 1.14.
7. Xem các lần kiểm drift, tìm lần sau giờ apply.
$ gh run list --repo Techcoop-vn/techcoop-infrastructure --workflow terraform-drift.yml --limit 10
= Các run do push, schedule hoặc workflow_dispatch; run dispatch sau apply là lần kiểm đúng revision đã apply
8. (Chỉ khi mentor ngồi cùng) Mentor chạy plan chỉ đọc từ origin/main; bạn đọc, không apply.
= "No changes" nếu hạ tầng khớp main; nếu có thay đổi, đó là drift hoặc PR khác chưa apply
```

Lệnh theo `infra:AGENTS.md:79-80`; dọn: `git -C techcoop-infrastructure worktree remove ../infra-review-N`.

### Bài tập: giải thích PR cho người không đọc Terraform

```
PR N: <tiêu đề>
  environment:   <env nào, vì sao>
  đổi gì:        <thêm, đổi, xoá theo biên bản>
  destroy:       <có không, vì sao>
  giá trị sống:  <*.auto.tfvars.json nào, có -var không>
  kiểm sau:      <run drift nào xác nhận>
```

```reveal
title: Biên bản "targeted plan ... 2 destroyed". Hỏi gì?
Hai destroy có đúng chủ đích không, và vì sao "targeted": env còn thay đổi chưa apply (`infra:AGENTS.md:112-113`).
```

```reveal
title: PR thêm máy ảo vào environments/azure-tools-new/. Review gì?
Service mới đặt trong `azure-prod`, mỗi service một file; env mới chỉ cho vùng tách biệt (`infra:AGENTS.md:17-22`).
```

## Kiểm tra

```quiz
? PR Terraform đã merge. Hạ tầng đổi lúc nào?
- Ngay khi merge, CI apply
+ Khi một người apply plan đã lưu
- Đêm đó, drift check tự apply
! "No CI applies Terraform: every environment is applied by a person" (`infra:AGENTS.md:84-86`).

? Plan máy bạn đòi xoá Jenkins agent, máy mentor thì không. Vì sao?
- State S3 bị khoá, đọc state cũ
+ Giá trị sống chỉ có trên máy mentor
- Provider máy bạn mới hơn
! Đưa giá trị vào `*.auto.tfvars.json` được track (`infra:AGENTS.md:93-98`).

? Lệnh nào chạy được không cần quyền cloud?
- terraform plan -lock=false
- terraform init rồi plan -refresh=false
+ terraform init -backend=false rồi validate
! Plan nào cũng cần state (`infra:AGENTS.md:79-80`).

? Tham chiếu TechCoop_RG có sẵn. Viết thế nào?
+ Đọc bằng khối data
- Khai resource rồi import
- Ghi cứng ID vào -var
! Có sẵn thì đọc bằng `data` (`infra:AGENTS.md:28-30`).
```

## Đọc thêm

- `infra:AGENTS.md`: mục Applying, luật plan, apply, drift.
- `infra:README.md`: mục Drift checks, mỗi lần kiểm phủ gì.
- `infra:.github/workflows/terraform-drift.yml`: file nào kích kiểm drift.
