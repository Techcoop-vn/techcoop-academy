---
id: lab-deploy-trace
title: Đọc lại đường đi của một bản deploy thật, chỉ đọc
level: practice
kind: lab
minutes: 30
roles: [devops]
prereq: [flow-change-to-prod-story, lab-observability]
summary: Chọn một bản phát hành FarmHub đã lên production, lần ngược từ tag tới các PR, lane CI và .ci-flags.json, bốn workflow build, run production với người duyệt, lần deploy trên Dokploy và log SigNoz quanh giờ đó; viết lại dòng thời gian và kế hoạch rollback cho đúng bản đó. Không bấm deploy, không restart.
verified: 2026-12-02
goals:
  - Từ một tag farmhub/v*, liệt kê được các PR nằm trong bản phát hành và lane CI mỗi PR đã chạy
  - Dựng lại .ci-flags.json của một PR bằng scripts/ci/detect-changes.sh và giải thích chỗ khác với check trên PR
  - Viết dòng thời gian tag, build, duyệt, deploy, health với giờ lấy từ GitHub Actions và SigNoz
  - Viết kế hoạch rollback cho chính bản đó, nêu tag đích, cổng duyệt, hạn receipt và rủi ro schema
sources:
  - tc-api:.github/workflows/release-production.yml
  - tc-api:.github/workflows/build-release-tag-farmhub-be.yml
  - scripts/ci/detect-changes.sh
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
---

## Khởi động

```reveal
title: Job nào trong release-production.yml cần người duyệt?
`deploy-production`, gắn `production-gate`; chờ `await-builds` và `supersede-stale-gates` trước (`tc-api:.github/workflows/release-production.yml:209-212`).
```

## Hiểu

```seq
title: Dấu vết của tag farmhub/vX.Y.Z
actors: git=git tag | jk=Jenkins | gha=GitHub Actions | dok=Dokploy | sz=SigNoz
jk -> git: ci/<lane> trên từng PR @ tc-api:Jenkinsfile:277-293
git ->> gha: đẩy tag kích 4 build @ tc-api:.github/workflows/build-release-tag-farmhub-be.yml:15-18 :: Receipt giữ 90 ngày.
gha -> gha: await-builds chờ đủ 4 build @ tc-api:.github/workflows/release-production.yml:136-143 :: Tối đa 45 phút.
note gha: deploy-production đứng ở production-gate chờ duyệt
gha -> dok: ghim image, compose.deploy @ tc-api:.github/workflows/release-production.yml:246-251
gha -> dok: kiểm /api/health tới khi 200 @ tc-api:.github/workflows/release-production.yml:393-410 :: Tối đa 10 phút.
dok ->> sz: log của container mới @ tc-api:CLAUDE.md:93
```

| Câu hỏi | Đọc bằng gì |
|---|---|
| Bản phát hành gồm thay đổi nào | `git log` |
| Mỗi PR qua lane nào | `gh pr checks`, `scripts/ci/detect-changes.sh` |
| Image nào build, lúc nào | `gh run list`, `gh run view` |
| Ai duyệt, deploy bao lâu | `gh run view`, API approvals |
| Bản mới có lỗi không | SigNoz |
| Lịch sử deploy của stack | Dokploy, trang deployments |

> [!rule] Lab này chỉ đọc: không `gh workflow run`, Re-run, duyệt, không mở env stack Dokploy
> Env chứa thông tin đăng nhập runtime (`deploy/dev/README.md:133-138`).

## Làm

```lab
title: Lần ngược một bản phát hành FarmHub
env: Clone tc-api mới, gh có quyền đọc Techcoop-vn/tc-api, quyền đọc SigNoz; Dokploy chỉ khi mentor cho xem. Chạy ở gốc clone, macOS dùng bash 5.
1. Lấy tag, chọn bản đã lên production ít nhất một ngày: T, tag ngay trước là P.
$ git fetch --tags origin
$ git tag --list 'farmhub/v*' --sort=-v:refname | head -5
= Năm tag mới nhất, dạng farmhub/v0.x.y
2. Liệt kê commit; mỗi commit squash kết thúc bằng số PR.
$ git log --oneline P..T
= Vài tới vài chục dòng; có cả commit feat(farmnet), feat(cerify)
? Không ra dòng nào: P và T trỏ cùng commit.
3. Chọn PR N chạm services/farmhub/ hoặc services/tc-services/, xem check.
$ gh pr checks N --repo Techcoop-vn/tc-api
= Các dòng ci/<lane> dẫn tới jenkins.techcoop.dev, cùng các check AI review chạy trên GitHub Actions
4. Dựng lại Detect Changes từ danh sách file của PR.
$ gh pr diff N --repo Techcoop-vn/tc-api --name-only > /tmp/pr-files.txt
$ scripts/ci/detect-changes.sh --files-from /tmp/pr-files.txt --format json
= Các cờ true khớp các lane ci/<lane> ở bước 3
? "mapfile: command not found": đang là bash 3.2 của macOS, chạy bằng bash 5.
5. Tìm run production của T, đọc các job.
$ gh run list --repo Techcoop-vn/tc-api --workflow release-production.yml --limit 10
$ gh run view RUN_ID --repo Techcoop-vn/tc-api
= Bốn job await-builds, supersede-stale-gates, deploy-production, report; ghi chú "all four builds succeeded" và "production healthy after ...s"
? Run waiting: đang chờ duyệt ở production-gate, chọn tag cũ hơn.
6. Lấy giờ bắt đầu, kết thúc từng job và trạng thái duyệt.
$ gh run view RUN_ID --repo Techcoop-vn/tc-api --json jobs --jq '.jobs[] | [.name, .startedAt, .completedAt] | @tsv'
$ gh api repos/Techcoop-vn/tc-api/actions/runs/RUN_ID/approvals --jq '.[] | [.state, .environments[].name] | @tsv'
= Giờ UTC của bốn job; một dòng approved production-gate
7. Tìm run build farmhub BE của T, xem receipt trong artifact. Không tải về.
$ gh run list --repo Techcoop-vn/tc-api --workflow build-release-tag-farmhub-be.yml --limit 10
$ gh run view BUILD_RUN_ID --repo Techcoop-vn/tc-api
= Mục ARTIFACTS có farmhub-release-tc-api-1 (số cuối là lần chạy)
8. Cùng mentor, xem trang deployments của stack FarmHub production trên Dokploy.
= Một lần deploy kết thúc ở trạng thái done, giờ khớp job deploy-production
? Không có quyền Dokploy: ghi "not checked: không có quyền", đừng đoán.
9. Trên SigNoz, tìm tên service farmhub production, đếm log lỗi 30 phút trước và sau giờ deploy.
= Hai con số, kèm link SigNoz trả về
```

| Giới hạn của `--files-from` | Bằng chứng |
|---|---|
| Không biết base: không bỏ được e2e | `scripts/ci/detect-changes.sh:136-149` |

### Bài tập: dòng thời gian và kế hoạch rollback

Mỗi dòng có nguồn hoặc "not checked" kèm lý do (`plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:82-92`).

```
Bản phát hành T (tag trước: P)
  PR, lane:       <số PR> | <ci/...> | <cờ true>
  tag, build:     <giờ UTC> | <4/4>
  duyệt, deploy:  <giờ> | <giờ>, health sau <giây>
  Dokploy:        <done lúc ... | not checked: vì sao>
  log lỗi:        <trước / sau, link SigNoz>
Rollback về P
  cách chạy:      <workflow, input, cổng duyệt>
  receipt:        <còn hạn tới ngày nào>
  schema:         <migration trong T; P chạy được không>
```

```reveal
title: Mentor chấm theo gì
| Dòng | Đúng khi | Bằng chứng |
|---|---|---|
| Cách lùi | `version_tag` = P, qua `production-gate` | `tc-api:.github/workflows/release-production.yml:25-33` |
| Receipt | Ngày build của P cộng 90 ngày | `tc-api:.github/workflows/build-release-tag-farmhub-be.yml:143-150` |
| Schema | Container `migrate up`, không lùi | `services/tc-services/scripts/docker-entrypoint.sh:54-61` |
```

```check
title: Trước khi nộp
- [ ] Không chạy lệnh nào ghi lên GitHub, Jenkins, Dokploy, SigNoz
- [ ] Mỗi giờ có nguồn, ghi rõ UTC
- [ ] Đã tìm migration giữa P và T
- [ ] Chỗ không kiểm được ghi "not checked" kèm lý do
```

## Kiểm tra

```quiz
? Tag farmhub/v0.42.0 có commit feat(farmnet). Có deploy FarmNet?
- Có, mọi commit trong tag đều deploy
+ Không, chỉ bốn image FarmHub
- Có, nhưng chỉ lên preprod
! FarmNet có workflow riêng (`tc-api:.github/workflows/release-farmnet.yml:1-23`).

? Run release-production waiting từ 14 giờ. Nghĩa là gì?
- Một build đang treo
- Dokploy đang xếp hàng deploy
+ deploy-production chờ người duyệt gate
! `await-builds` thất bại sau 45 phút (`tc-api:.github/workflows/release-production.yml:41-49`).

? Chắc production chạy đúng image của T. Bằng chứng nào đủ?
- Run release-production của T success
- /api/health trả 200
+ Digest container đang chạy khớp receipt T
! Deploy sau có thể đã đổi (`tc-api:.github/workflows/release-production.yml:340-363`).

? Kế hoạch lùi về P thiếu kiểm tra nào quan trọng nhất?
- Xin admin Dokploy deploy thẳng
+ Migration trong T có để P chạy không
- Đợi giờ ít người dùng
! Schema không lùi (`services/tc-services/scripts/docker-entrypoint.sh:54-61`).
```

## Đọc thêm

- `tc-api:.github/workflows/release-production.yml`: mỗi job chứng minh gì.
- `deploy/dev/README.md`: receipt, digest, phát lại bản cũ.
- `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md`: mẫu báo cáo sau deploy.
