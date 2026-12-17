---
id: lab-deploy-trace
title: Đọc lại đường đi của một bản deploy thật, chỉ đọc
level: practice
kind: lab
minutes: 30
roles: [devops]
prereq: [flow-change-to-prod-story, lab-observability]
summary: Chọn một bản phát hành FarmHub đã lên production, lần ngược từ tag tới các PR, lane CI và .ci-flags.json, job phát hành Jenkins với bốn image, bước duyệt Buzz, lần deploy trên Dokploy và log SigNoz quanh giờ đó; viết lại dòng thời gian và kế hoạch rollback cho đúng bản đó. Không bấm deploy, không restart.
owner_team: platform
verified: 2026-12-14
goals:
  - Từ một tag farmhub/v*, liệt kê được các PR nằm trong bản phát hành và lane CI mỗi PR đã chạy
  - Dựng lại .ci-flags.json của một PR bằng scripts/ci/detect-changes.sh và giải thích chỗ khác với check trên PR
  - Viết dòng thời gian tag, build, duyệt, deploy, health với giờ lấy từ Jenkins và SigNoz
  - Viết kế hoạch rollback cho chính bản đó, nêu bản đích, người duyệt, receipt và rủi ro schema
sources:
  - tc-api:deploy/farmhub/Jenkinsfile.release-tag
  - infra:jenkins/Jenkinsfile.farmhub-release
  - infra:jenkins/release-lib/CONTRACT.md
  - scripts/ci/detect-changes.sh
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
---

## Khởi động

```reveal
title: Job phát hành FarmHub dừng chờ ai?
Sau preprod, job `releases/farmhub/run` ghi `Waiting for Buzz production approval` và chờ người duyệt trên Buzz, tối đa 24 giờ (`infra:jenkins/release-lib/CONTRACT.md:343-348`).
```

## Hiểu

```seq
title: Dấu vết của tag farmhub/vX.Y.Z
actors: jk=Jenkins CI | rel=Jenkins phát hành | buzz=Buzz | dok=Dokploy | sz=SigNoz
jk -> jk: ci/<lane> trên từng PR @ tc-api:Jenkinsfile:263-290
buzz ->> rel: tag mới kích job phát hành @ tc-api:deploy/farmhub/Jenkinsfile.release-tag:11-63 :: Kiểm tag, gửi đúng commit.
rel -> rel: build bốn image song song @ infra:jenkins/Jenkinsfile.farmhub-release:3-20 :: Mỗi image một digest.
rel -> dok: deploy preprod, kiểm health @ infra:jenkins/Jenkinsfile.farmhub-release:56-69
rel -> buzz: chờ duyệt production @ infra:jenkins/release-lib/CONTRACT.md:343-348 :: Tối đa 24 giờ.
buzz --> rel: người duyệt trả lời
rel -> dok: ghim bốn digest, kiểm container @ infra:jenkins/release-lib/CONTRACT.md:357-361
dok ->> sz: log của container mới @ tc-api:CLAUDE.md:113
```

| Câu hỏi | Đọc bằng gì |
|---|---|
| Bản phát hành gồm thay đổi nào | `git log` |
| Mỗi PR qua lane nào | `gh pr checks`, `scripts/ci/detect-changes.sh` |
| Image nào build, lúc nào | Jenkins `releases/farmhub/run` |
| Ai duyệt, deploy bao lâu | Jenkins, tin duyệt trên Buzz |
| Bản mới có lỗi không | SigNoz |
| Lịch sử deploy của stack | Dokploy, trang deployments |

> [!rule] Lab này chỉ đọc: không Build, Replay, duyệt, không mở env stack Dokploy
> Env chứa thông tin đăng nhập runtime (`deploy/dev/README.md:133-138`).

## Làm

```lab
title: Lần ngược một bản phát hành FarmHub
env: Clone tc-api mới, gh có quyền đọc Techcoop-vn/tc-api, quyền xem job Jenkins `releases/farmhub/run`, quyền đọc SigNoz; Dokploy chỉ khi mentor cho xem. Chạy ở gốc clone, macOS dùng bash 5.
1. Lấy tag, chọn bản đã lên production ít nhất một ngày: T, tag ngay trước là P.
$ git fetch --tags origin
$ git tag --list 'farmhub/v*' --sort=-v:refname | head -5
= Năm tag mới nhất, dạng farmhub/v0.x.y
? Bản trước 11/12/2026 phát hành bằng GitHub Actions, không có trên Jenkins: chọn bản sau ngày đó.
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
5. Trên Jenkins, mở job releases/farmhub/run, tìm lần chạy publish-and-deploy của T.
= Một lần chạy mang tag T và commit của tag
? Không thấy thư mục releases: xin mentor quyền xem, hoặc ghi "not checked".
6. Đọc giờ bắt đầu, kết thúc từng stage và lúc qua bước duyệt.
= Giờ build, preprod, duyệt, deploy production
? Mô tả còn "Waiting for Buzz production approval": T chưa duyệt, chọn tag cũ hơn.
7. Mở artifact của lần chạy đó, đọc receipt. Không tải về.
= preprod-rollout.json và rollout.json ghi tag, commit, bốn digest
8. Cùng mentor, xem trang deployments của stack FarmHub production trên Dokploy.
= Một lần deploy kết thúc ở trạng thái done, giờ khớp stage deploy production
? Không có quyền Dokploy: ghi "not checked: không có quyền", đừng đoán.
9. Trên SigNoz, tìm tên service farmhub production, đếm log lỗi 30 phút trước và sau giờ deploy.
= Hai con số, kèm link SigNoz trả về
```

| Giới hạn của `--files-from` | Bằng chứng |
|---|---|
| Không biết base: không bỏ được e2e | `scripts/ci/change-routing/git-inputs.sh:99-101`, `scripts/ci/change-routing/planner.sh:262-266` |

### Bài tập: dòng thời gian và kế hoạch rollback

Mỗi dòng có nguồn hoặc "not checked" kèm lý do (`plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:82-92`).

```
Bản phát hành T (tag trước: P)
  PR, lane:       <số PR> | <ci/...> | <cờ true>
  tag, build:     <giờ UTC> | <4/4>
  duyệt, deploy:  <giờ duyệt trên Buzz> | <giờ deploy xong>
  Dokploy:        <done lúc ... | not checked: vì sao>
  log lỗi:        <trước / sau, link SigNoz>
Rollback về P
  cách chạy:      <lệnh lùi Buzz, người duyệt>
  receipt:        <digest bản trước trong receipt của T>
  schema:         <migration trong T; P chạy được không>
```

```reveal
title: Mentor chấm theo gì
| Dòng | Đúng khi | Bằng chứng |
|---|---|---|
| Cách lùi | Buzz lùi bản production mới nhất về bản trước | `infra:jenkins/release-lib/CONTRACT.md:362-367` |
| Receipt | Digest của P nằm trong receipt lần deploy T | `infra:jenkins/release-lib/CONTRACT.md:362-365` |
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
! FarmNet có job phát hành riêng (`infra:jenkins/release-lib/resources/techcoop/release/registry/farmnet.json:6-7`).

? Job releases/farmhub/run chờ từ 14 giờ. Nghĩa là gì?
- Một build đang treo
- Dokploy đang xếp hàng deploy
+ Preprod xong, chờ duyệt trên Buzz
! Sau preprod, job chờ duyệt tối đa 24 giờ (`infra:jenkins/release-lib/CONTRACT.md:343-348`).

? Chắc production chạy đúng image của T. Bằng chứng nào đủ?
- Lần chạy phát hành T thành công
- /api/health trả 200
+ Digest container đang chạy khớp receipt T
! Receipt ghi digest lúc deploy; bản sau có thể đã thay (`infra:jenkins/release-lib/CONTRACT.md:435-456`).

? Kế hoạch lùi về P thiếu kiểm tra nào quan trọng nhất?
- Xin admin Dokploy deploy thẳng
+ Migration trong T có để P chạy không
- Đợi giờ ít người dùng
! Schema không lùi (`services/tc-services/scripts/docker-entrypoint.sh:54-61`).
```

## Đọc thêm

- `infra:jenkins/release-lib/CONTRACT.md`: mỗi bước phát hành chứng minh gì.
- `infra:jenkins/RELEASE-ACCESS.md`: ai được chạy, ai được duyệt.
- `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md`: mẫu báo cáo sau deploy.
