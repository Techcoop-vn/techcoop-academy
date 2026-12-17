---
id: lab-first-pr
title: PR đầu tiên theo quy trình của team
level: practice
kind: lab
minutes: 40
roles: [backend, odoo, frontend, mobile, data, qa, devops]
prereq: [ways-of-working, lab-setup-tc-api]
summary: Từ một item Plane tới một PR draft có CI chạy - worktree riêng, một test integration chạy trong stack e2e, cổng kiểm trước PR, mô tả PR theo mẫu của team, đọc lane CI và người review. Dừng ở draft, không merge.
owner_team: platform
verified: 2026-12-14
goals:
  - Tạo worktree bằng make add-worktree và chạy stack e2e trên đúng mã của worktree đó
  - Thêm một case test integration, thấy nó đỏ khi kỳ vọng sai rồi xanh khi đúng
  - Đoán trước lane CI nào sẽ chạy bằng scripts/ci/detect-changes.sh, rồi đối chiếu với check trên PR
  - Mở PR draft có tiêu đề type(scope) và mô tả có Job, Claims kèm bằng chứng, Review requested
sources:
  - tc-api:CLAUDE.md
  - tc-api:Makefile
  - scripts/ci/detect-changes.sh
  - integration/e2e/README.md
  - plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md
  - plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md
---

## Khởi động

```reveal
title: 1. PR merge vào main, item Plane ở trạng thái nào?
Vẫn **In Progress**; **Done** khi bản phát hành chứa PR đã chạy (`plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:318-321`, [Cách team Tech làm việc](#l-ways-of-working)).
```

```reveal
title: 2. Vì sao dùng make add-worktree, không git worktree add?
`make add-worktree` chạy thêm `make setup`: nối env dùng chung, bật hook pre-commit (`tc-api:Makefile:326-345`, `tc-api:CLAUDE.md:84`).
```

## Hiểu

Năm chặng trước khi có người review, với một thay đổi nhỏ là một case test.

```seq
title: Từ item Plane tới PR draft có CI
actors: plane=Plane | wt=Worktree | e2e=Stack e2e | gh=GitHub PR | ci=Jenkins
plane -> wt: Item có mã; make add-worktree @ tc-api:Makefile:380-390 :: Mã item vào mô tả PR làm nguồn việc.
wt -> e2e: make e2e-up trong worktree @ integration/e2e/farmhub/docker-compose.ci.yml:132 :: Runner gắn thư mục bạn gõ lệnh vào /workspace.
e2e --> wt: go test xanh, rồi đỏ khi kỳ vọng sai
note wt: Cổng trước PR: /simplify, fmt, lint, test
wt -> gh: gh pr create --draft --base main @ tc-api:CLAUDE.md:119 :: Mô tả truyền bằng --body-file.
gh -> ci: Detect Changes chọn lane @ scripts/ci/change-routing/contract-inputs.tsv:67-68 :: integration/ bật lane farmhub-e2e và ci-scripts.
ci --> gh: ci/<lane> xanh, CI Gate @ Jenkinsfile:2988-2997
note gh, ci: Dừng ở đây: mentor đọc, rồi đóng PR
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| Một việc, một worktree | Chạy stack e2e từ trong worktree | `tc-api:CLAUDE.md:86-87`, `integration/e2e/farmhub/docker-compose.ci.yml:132` |
| Cổng trước PR | Hook pre-commit không kiểm `integration/`, nên tự chạy | `tc-api:CLAUDE.md:86`, `scripts/ci/run-pre-commit.py:19-25` |

### Mô tả PR: mẫu nào

| Mẫu | Có dùng không |
|---|---|
| `pull_request_template.md` ở gốc `tc-api` | Không có |
| `services/farmnet/.github/pull_request_template.md` | GitHub không đọc mẫu thư mục con |
| Mẫu chung của `pr-readiness`, `ship-ready`, `ship-loop` | Team dùng (`plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:1-4`) |
| Tiêu đề `<type>(<scope>): <mô tả>` | Quy ước, không bot kiểm (`plugins:plugins/techcoop-workflow/skills/ship-loop/references/farmgate.md:25`) |

### Ai review

| Người review | Khi nào | Nguồn |
|---|---|---|
| CODEOWNERS | Khi PR ready; `integration/` không có, hỏi mentor | `.github/CODEOWNERS:10-22` |
| Bot Codex và Claude | PR mở, chuyển ready; gọi lại `/ci-review codex` hoặc `/ci-review claude` | `.github/workflows/ai-review.yml:3-13` |
| Người merge | Luôn là người; lab này không merge ([ticket thật đầu tiên](#l-first-real-ticket)) | `plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:481-482` |

## Làm

> [!note] QA làm nguyên lab này; Odoo, Data, Mobile có thể nhờ mentor chọn thay đổi trong track của mình.

```lab
title: Một case test integration tới PR draft
env: macOS, xong ba lab dựng máy, có env từ make secrets, gh đã đăng nhập, Claude Code có techcoop-workflow
1. Nhận item luyện tập từ mentor, ghi mã item
= Có mã item và một câu mục tiêu, ví dụ "thêm một case lỗi cho API customer overview"
2. Tắt stack e2e đang chạy ở checkout chính, nếu có
$ make e2e-down
= Container dừng; cache còn lại
? Chạy ở checkout chính thì runner gắn mã checkout chính, không phải worktree.
3. Ở checkout chính, cập nhật main rồi tạo worktree
$ git switch main && git pull --ff-only
$ make add-worktree BRANCH=chore/onboarding-<tên-bạn> TARGET=farmhub
= Có thư mục .worktrees/chore-onboarding-<tên-bạn> và dòng "Worktree env is ready."
? "Worktree env setup failed": chạy make secrets TARGET=farmhub, rồi make setup TARGET=farmhub trong worktree.
4. Vào worktree, dựng stack e2e từ đây
$ cd .worktrees/chore-onboarding-<tên-bạn>
$ make e2e-up
= Lệnh thoát không lỗi; mọi service có healthcheck đều healthy
5. Chạy test có sẵn để có mốc
$ make e2e-shell
$ cd /workspace/integration && go test -run TestE2E_CustomerOverview_Errors ./...
= ok, kèm thời gian chạy
6. Thêm subtest vào integration/customer_overview_test.go với kỳ vọng sai cố ý, chạy lại bước 5
= FAIL ở đúng subtest mới, báo mã trạng thái thật khác mã bạn đặt
? Không đỏ thì kiểm tên trong -run và t.Run.
7. Sửa kỳ vọng cho đúng, chạy lại, thoát runner
= ok
8. Commit với thông điệp type(scope)
$ git add integration/customer_overview_test.go
$ git commit -m "test(integration): <mô tả ngắn>"
= Commit tạo được; hook không có việc gì với integration/
9. Chạy /simplify, rồi format và lint module integration bằng lệnh make fmt, make lint dùng
$ cd integration && go run github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.12.2 fmt ./... && cd ..
$ cd integration && go run github.com/golangci/golangci-lint/v2/cmd/golangci-lint@v2.12.2 run --fix && cd ..
= Không còn lỗi lint; nếu fmt sửa file thì commit thêm
? make fmt, make lint không kèm TARGET chạy mọi service, lâu hơn nhiều.
10. Đoán lane CI trước khi đẩy
$ git fetch origin main && scripts/ci/detect-changes.sh --base origin/main --format json
= Chỉ hai cờ true: run_ci_script_tests và run_farmhub_e2e
? Lỗi mapfile: cần bash 4 trở lên từ lab công cụ.
11. Viết mô tả PR ra file ngoài repo theo mẫu dưới, đẩy nhánh, mở PR draft
$ git push -u origin HEAD
$ gh pr create --draft --base main --title "test(integration): <mô tả ngắn>" --body-file <đường-dẫn>/pr-body.md
$ gh pr view --json isDraft -q .isDraft
= true
12. Theo dõi CI tới khi xong
$ gh pr checks --watch
= ci/ci-scripts và ci/farmhub-e2e xanh
? Lane đỏ: đọc log, sửa bằng commit mới, không dùng --no-verify.
13. Gửi link PR cho mentor; mentor đọc xong thì đóng PR và dọn
$ gh pr close --comment "Bài luyện tập onboarding, đóng sau khi CI chạy"
$ make e2e-down
= PR ở trạng thái Closed; dọn worktree và nhánh bằng skill /done, hoặc git worktree remove từ checkout chính
```

Mẫu mô tả PR, rút gọn từ `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:28-66`:

```markdown
**Job:** <ai cần gì> — source: <mã item Plane>
**Approach:** thêm subtest vào TestE2E_CustomerOverview_Errors; rejected: <phương án khác>
**Start here:** `integration/customer_overview_test.go:<dòng>`

## Claims
- <hành vi> — `go test -run TestE2E_CustomerOverview_Errors ./...` → ok
- Kỳ vọng sai thì FAIL ở subtest mới (đã chạy)

## Review requested
code review only. Bài luyện tập, không merge.
```

```reveal
title: Đối chiếu sau bước 12
| Thấy trên PR | Vì sao |
|---|---|
| `ci/farmhub-e2e` | Runner chạy module `integration/` (`scripts/ci/change-routing/contract-inputs.tsv:67-68`) |
| `ci/ci-scripts` | `integration/` ngoài danh sách bỏ qua (`scripts/ci/change-routing/planner.sh:366-367`) |
| Không có comment coverage | Chỉ cho package Go backend (`Jenkinsfile:1042-1132`) |
| Bot AI có thể chưa review | Gọi `/ci-review codex` khi cần |
```

```check
title: Gửi mentor khi
- [ ] Worktree tạo bằng make add-worktree
- [ ] Subtest từng đỏ rồi xanh :: Ghi cả hai vào Claims
- [ ] Đã /simplify, fmt, lint
- [ ] Hai cờ detect-changes khớp hai check
- [ ] PR draft, nhắm main, type(scope), có mã Plane
- [ ] Sau khi mentor xem: đóng PR, tắt e2e, dọn worktree
```

## Kiểm tra

```quiz
? Stack e2e bật từ checkout chính; sửa test trong worktree không thấy. Vì sao?
- Go cache giữ bản cũ
+ Runner gắn checkout chính
- Test chỉ đọc mã đã đẩy lên GitHub
! Compose gắn `../../../` vào `/workspace` (`integration/e2e/farmhub/docker-compose.ci.yml:132`).

? Subtest xanh ngay lần đầu. Đủ chưa?
- Đủ, xanh là đúng
- Đủ nếu CI cũng xanh
+ Chưa, phải thấy nó đỏ
! Test không bao giờ đỏ thì không bắt lỗi (`arch:verification.md:117`).

? Phần Claims viết thế nào?
- "Đã test kỹ, CI xanh"
+ Mỗi hành vi kèm lệnh và kết quả
- Dán toàn bộ log go test
! Mỗi khẳng định mang bằng chứng (`plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:74-76`).

? CI xanh hết. Bước tiếp trong lab?
- Chuyển ready và tự merge
- Nhờ bot approve rồi merge
+ Gửi mentor, rồi đóng PR, dọn
! Merge luôn do người (`plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:481-482`).
```

## Đọc thêm

- `tc-api:CLAUDE.md`: Workflow và Rules (dòng 84–101), đọc lại trước mỗi PR.
- `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md`: mẫu mô tả PR.
- `scripts/ci/detect-changes.sh`: đường dẫn sang lane CI.
