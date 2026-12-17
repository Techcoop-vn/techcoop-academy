---
id: first-real-ticket
title: "Ticket thật đầu tiên: từ pool newcomer tới production"
level: practice
kind: lab
minutes: 90
roles: [backend, odoo, frontend, mobile, data, qa, devops]
prereq: [lab-first-pr, cp-khung]
summary: Ngày 21 đến 45. Một item Plane thật trong track của bạn đi hết vòng - design-loop, worktree, test, smoke test có bằng chứng, PR, review, merge, phát hành, kiểm trên production, Done. Ghi giờ làm và giờ chờ riêng. Đây là bằng chứng chính của mốc ngày 60.
owner_team: platform
verified: 2026-12-14
goals:
  - Viết bản thiết kế ngắn (Job, Approach, Details) và phân loại thay đổi là trivial hay cần alignment trước khi code
  - Đưa một PR thật qua smoke test, CI, review và merge, trả lời mọi comment
  - Chứng minh thay đổi đang chạy trên production bằng ba bằng chứng của deploy-watch rồi mới chuyển item sang Done
  - Ghi riêng giờ làm và giờ chờ (review, CI, quyền) cho từng chặng
sources:
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md
  - arch:verification.md
---

## Khởi động

```reveal
title: 1. Test mới xanh ngay lần đầu. Cần thêm gì trước khi ghi vào Claims?
Thấy nó đỏ khi hành vi sai, ví dụ chạy trên `main` trước khi sửa (`arch:verification.md:117`, [PR đầu tiên](#l-lab-first-pr)).
```

```reveal
title: 2. Đọc dữ liệu hệ thống khác. Hỏi gì trước dòng code đầu?
Ai là chủ dữ liệu, qua contract nào; chỉ tc-services được đọc thẳng database khác (`arch:principles.md:38-40`, [Systems check](#l-cp-khung)).
```

## Hiểu

Lab trước dừng ở PR draft; bài này đi tới chỗ người dùng thấy thay đổi.

```seq
title: Một item newcomer đi tới Done
actors: mentor=Mentor | you=Bạn | plane=Plane | gh=GitHub và CI | rv=Reviewer | rel=Phát hành
mentor -> you: Chọn item nhãn newcomer
you -> plane: Thiết kế ngắn trong item @ plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:16-28 :: Việc nhỏ đã rõ dùng Problem / Solution / Impact.
rv --> you: Đồng ý Job và Approach :: Chỉ cần khi không trivial; giờ chờ ghi riêng.
note you: Worktree, test, smoke test trên dữ liệu được phép
you -> gh: PR draft, CI xanh, rồi ready @ plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:329-339
gh -> rv: CODEOWNERS và bot review @ .github/workflows/ai-review.yml:3-13
rv --> you: Comment
rv -> gh: Merge (một người, không phải bot)
gh -> plane: Item vẫn In Progress @ plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:318-321
== Phát hành ==
gh ->> rel: Tag sản phẩm trên main @ services/farmgate/README.md:1660-1671
note rel: Preprod, rồi người duyệt production
you -> rel: deploy-watch: kiểm ba điều @ plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md:16-22
you -> plane: Done, kèm link bằng chứng
```

### Dữ liệu cho smoke test

| Sản phẩm | Dữ liệu được phép trên laptop | Nguồn |
|---|---|---|
| Mọi smoke test | Ghi rồi đọc lại; trang `/login` không tính qua | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:33-36`, `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:66-67` |
| FarmHub, tc-services | Stack e2e, user seed Firebase emulator | `integration/e2e/README.md:44-60` |
| FarmGate | `seed-foundation`, không dump production | `services/farmgate/Makefile:525` |
| Sản phẩm khác | Mentor cấp môi trường đã làm sạch | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:23-26` |
| Bẫy FarmGate | `make run` đầu nạp `.claude/salefarmgate-db.dump`; không đặt dump production | `services/farmgate/Makefile:273-275` |

### Ai làm bước nào

| Bước | Ai |
|---|---|
| Đồng ý Job, Approach | Người chịu trách nhiệm; AI, CI không thay (`plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:54`) |
| Merge | Một người có quyền, không phải bạn |
| Cắt bản phát hành | Người phụ trách xác nhận trên Buzz, Buzz tạo tag (`infra:jenkins/RELEASE-ACCESS.md:45-51`) |
| Duyệt production | Người duyệt trả lời trên Buzz (`infra:jenkins/release-lib/CONTRACT.md:343-348`) |
| Kiểm production, chuyển Done | Bạn |

## Làm

Mentor chọn item `newcomer`, hoặc item một service, tiêu chí rõ, đảo ngược được.

```lab
title: Một item thật tới production
env: Đã xong lab PR đầu tiên và Systems check; mentor đã chọn item; Claude Code có plugin techcoop-workflow
1. Đọc item, ghi giờ bắt đầu, chuyển item sang In Progress
= Viết lại bằng lời mình một câu Job và một câu tiêu chí hoàn thành; mentor gật đầu
2. Thiết kế ngắn và phân loại
$ /design-loop <mã item>
= Bản Problem / Solution / Impact trong item, có dòng "trivial" hoặc "cần alignment" kèm lý do theo verification.md
? Không chắc trivial hay không: coi là cần alignment (arch:verification.md:23).
3. Cần alignment thì đăng thiết kế nơi reviewer đọc được, chờ đồng ý, ghi giờ chờ
= Có link tới câu đồng ý của người chịu trách nhiệm
4. Tạo worktree từ main mới nhất (FarmGate thêm TARGET=farmgate)
$ make add-worktree BRANCH=<type>/<mô-tả-ngắn>
= Thư mục .worktrees/<tên> và "Worktree env is ready."
? Không kèm TARGET thì thiếu env service khác là lỗi; kèm TARGET=<service>.
5. Viết test trước, thấy đỏ trên main, rồi sửa; mỗi tầng một commit
$ make test TARGET=<service>
= Test mới đỏ trước khi sửa, xanh sau khi sửa
6. Cổng trước PR: /simplify trong Claude Code, rồi
$ make fmt TARGET=<service>
$ make lint TARGET=<service>
= Không còn lỗi; commit nếu formatter sửa file
7. Smoke test trên dữ liệu được phép
$ /smoke-test
= Báo cáo từng kịch bản ✓ ✗ hoặc "not run" kèm lý do, có đường ghi và đọc lại
? Cần dữ liệu giống thật thì xin mentor môi trường đã làm sạch.
8. Mở PR draft, chờ CI, chuyển ready khi xanh
$ /ship-ready
= PR draft nhắm main, mô tả có Job kèm mã item, Claims kèm bằng chứng, kết quả smoke test; khi CI xanh PR chuyển ready
9. Trả lời mọi comment: commit sửa, hoặc nói vì sao không; ghi giờ chờ review
= Mọi thread có câu trả lời của bạn; mô tả PR khớp diff cuối
10. Một người có quyền merge. Item vẫn In Progress
= PR ở trạng thái Merged
11. Hỏi bản phát hành nào chứa PR; khi production chạy bản đó, kiểm ba điều
$ /deploy-watch
= Đúng build (tag và commit chứa PR), đã rollout, đang phục vụ, và chính thay đổi của bạn thấy được trên production
? Bạn chỉ kiểm, không kích hoạt deploy production.
12. Chuyển Done, dán link PR, bản phát hành, bằng chứng; dọn worktree
$ /done
= Item Done; bảng giờ và gói bằng chứng gửi mentor
```

### Bảng giờ

Ghi ngay mỗi chặng, không ước lại cuối tuần. Giờ chờ là lúc chờ người hoặc máy.

```reveal
title: Một bảng đã điền (số minh hoạ)
| Chặng | Giờ làm | Giờ chờ | Chờ gì |
|---|---|---|---|
| Đọc item, thiết kế | 1,5 | 4 | Review bản thiết kế |
| Code và test | 3 | 0 | |
| Smoke test | 1 | 0 | |
| PR và CI | 0,5 | 1,5 | CI |
| Review | 1 | 20 | Reviewer (qua đêm) |
| Phát hành và kiểm | 0,5 | 48 | Lịch phát hành |
| Tổng | 7,5 | 73,5 | |

Item chiếm 81 giờ đồng hồ nhưng chỉ 7,5 giờ làm.
```

```check
title: Gói bằng chứng cho mốc ngày 60
- [ ] Item Plane ở Done
- [ ] Bản thiết kế, link đồng ý nếu cần
- [ ] PR đã merge, test mới từng đỏ trên main
- [ ] Báo cáo smoke test, ghi nguồn dữ liệu
- [ ] Mọi comment có trả lời
- [ ] Bản phát hành chứa PR, ba bằng chứng deploy-watch
- [ ] Bảng giờ tách giờ làm, giờ chờ
```

## Kiểm tra

```quiz
? PR vừa merge. Item Plane ở đâu?
- Done, vì code đã trên main
+ In Progress tới khi phát hành
- Under Review, chờ mentor xác nhận
! Merge không tự lên production (`plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md:318-321`).

? Smoke test PR FarmHub trên laptop dùng dữ liệu nào?
- Dump production mới nhất
+ Stack e2e có user seed
- Không cần, unit test và CI đủ
! Không đưa dữ liệu cá nhân về laptop (`integration/e2e/README.md:44-60`, `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:18-21`).

? Chờ reviewer qua đêm. Ghi bảng giờ thế nào?
- Không ghi, đang làm việc khác
+ Cột giờ chờ của chặng Review
- Cộng vào giờ làm
! Gộp thì sai cả ước lượng lẫn chỗ kẹt.
```

## Đọc thêm

- `plugins:plugins/techcoop-workflow/skills/ship-loop/SKILL.md`: cả vòng chín bước lab này đi theo.
- `arch:verification.md`: luật phân loại và mức bằng chứng.
- `plugins:plugins/techcoop-workflow/skills/deploy-watch/SKILL.md`: đọc trước bước kiểm production.
