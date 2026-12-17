---
id: lab-qa-smoke
title: Smoke test một PR và ghi bằng chứng
level: practice
kind: lab
minutes: 50
roles: [qa]
prereq: [lab-test-data]
summary: Lập kịch bản smoke từ diff và tiêu chí chấp nhận, chạy trên fixture mặc định qua giao diện và API, ghi kết quả passed, failed, blocked, not run kèm mức bằng chứng. Hai mươi phút cuối viết một báo lỗi có tác động nghiệp vụ, giá trị cờ và mức độ.
owner_team: platform
verified: 2026-12-02
goals:
  - Lập danh sách kịch bản smoke từ diff và tiêu chí chấp nhận, có đường ghi và vai trò khác
  - Chọn đúng nguồn dữ liệu cho PR theo hệ thống, và nói mức bằng chứng nào đạt được khi không có snapshot
  - Ghi kết quả từng kịch bản bằng passed, failed, blocked hoặc not run với một dòng bằng chứng
  - Viết một báo lỗi đủ mười trường, mức độ theo luật chạm tiền hoặc quyền
sources:
  - plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md
  - arch:verification.md
  - plugins:plugins/techcoop-workflow/skills/pr-ui-evidence/SKILL.md
---

## Khởi động

```reveal
title: make test xanh và CI xanh. PR đã được smoke test chưa?
Chưa: smoke là dùng app thật trên dữ liệu giống production, kể cả đường ghi (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:18-21`).
```

```reveal
title: Chưa có FarmNet worktree, kịch bản confirm DR ghi gì?
`blocked`, kèm lý do chờ môi trường, không chạy tạm chỗ khác rồi ghi passed ([Dữ liệu thử và kịch bản theo rủi ro](#l-lab-test-data)).
```

## Hiểu

Một lần smoke đi bốn bước: lập kịch bản, dựng môi trường, chạy, báo cáo.

```layers
title: Mức bằng chứng, từ yếu tới mạnh (arch:verification.md:128-136)
Đọc code :: Source inspection ~ code có vẻ làm gì
Báo cáo :: Tác giả hoặc CI ~ người khác nói đã kiểm
Chạy lại :: Reviewer chạy lại ~ ở commit, môi trường đã ghi
Luồng thật :: Native integration ~ app chạy, nêu phần giả
Đã deploy :: Deployed verification ~ môi trường, phiên bản có tên
```

| Kết quả (`arch:verification.md:138-140`) | Khi nào |
|---|---|
| `passed` | Chạy đủ, đúng kỳ vọng |
| `failed` | Chạy đủ, sai kỳ vọng |
| `blocked` | Môi trường hỏng hoặc chờ cấp |
| `not run` | Chưa chạy, ghi vì sao |

Dùng stub hay stack thiếu thì không phải passed: nói ra là giới hạn.

### Kịch bản từ diff (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:30-40`)

| Nguồn | Kịch bản |
|---|---|
| Hành vi đổi trong diff | Trang, vai, thao tác, kết quả |
| Đường ghi | Ghi rồi đọc lại; chỉ xem không tính |
| Cạnh nghiệp vụ | Vai khác, giá trị cũ, rỗng, lớn |
| Hàng xóm | Trang dùng chung query, component |
| Tiêu chí chấp nhận | Mỗi tiêu chí một, kể cả "không được" ([Mô hình kiểm thử](#l-qa-test-model)) |

### Dữ liệu: fixture mặc định

| PR chạm | Dữ liệu | Chạy ở |
|---|---|---|
| tc-services, FarmHub, FarmHub web | `SeedDemoOrg` của `make e2e` | Laptop |
| FarmGate | `make seed-foundation` | Stack FarmGate local |
| FarmNet, FarmLink | Seed Odoo e2e (`integration/e2e/odoo/README.md:19-23`) | VM test của mentor |
| Cần dữ liệu giống thật (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:52-55`) | Snapshot làm sạch, mentor dựng | Chế độ **hand off** (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:79-93`) |

Không có snapshot thì chỉ đạt tới luồng thật trên fixture; báo cáo ghi hai giới hạn: chưa có hình dạng dữ liệu thật, chưa có deploy.

### Chạy và viết lỗi

| Việc | Nguồn |
|---|---|
| Bị đẩy về `/login` không phải passed | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:66-67` |
| Xem console, network; đọc lại DB | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:68-71` |
| Xuyên service: test `integration/` | `integration/e2e/README.md:75-81` |
| Ảnh desktop, mobile: `pr-ui-evidence` | `plugins:plugins/techcoop-workflow/skills/pr-ui-evidence/SKILL.md:1-4` |

| Trường | Viết gì |
|---|---|
| Tiêu đề | Hành vi sai, có tên hệ thống |
| Môi trường và cờ | Stack, commit, dữ liệu, giá trị cờ |
| Vai trò | Ai đăng nhập, quyền nào, admin? |
| Bước | Đánh số, lặp lại được |
| Mong đợi | Theo tiêu chí hoặc chính sách |
| Thực tế | Điều đã thấy, nguyên văn |
| Oracle | So với gì, bậc nào |
| Tác động nghiệp vụ | Số VND (minh hoạ), vai lộ quyền |
| Kiểm soát gãy | Tách quyền, đối soát, dấu vết sửa |
| Mức độ và bằng chứng | Theo luật dưới; mức bằng chứng, file |

> [!rule] Chạm tiền hoặc quyền thì mức độ cao
> Tiền đi sai, đi hai lần, dư nợ sai, hay làm được việc vai khác: cao dù ít người gặp. Chỉ sai hiển thị, oracle vẫn đúng: thấp hơn.

## Làm

```lab
title: Smoke một PR trên fixture, rồi viết một lỗi
env: PR mentor giao (hoặc PR đã merge chạm services/farmhub, services/tc-services, services/farmgate); gh đã đăng nhập; ở gốc worktree tc-api
1. Đọc diff và mô tả PR (10 phút)
$ gh pr view <số-PR>
$ gh pr diff <số-PR> --name-only
= Danh sách file đổi và tiêu chí chấp nhận trong mô tả
2. Viết kịch bản theo bảng "Kịch bản từ diff"
= 3 đến 6 kịch bản, ít nhất một đường ghi và một vai khác
3. Xem CI: mức "báo cáo", chưa phải smoke
$ gh pr checks <số-PR>
= Danh sách check và trạng thái
4. Dựng môi trường: FarmHub, tc-services dùng make e2e-up; FarmGate dùng make seed-foundation (10 phút)
= Web mở được, đăng nhập được bằng persona đúng vai, không bị đẩy về /login
5. Chạy từng kịch bản qua giao diện và API (15 phút)
= Mỗi kịch bản một dòng: passed, failed, blocked hoặc not run, kèm URL, thứ đã thấy, dòng dữ liệu
6. Viết báo cáo theo mẫu dưới (10 phút)
= Báo cáo không có chữ "đã smoke test" trên một danh sách còn kịch bản chưa chạy
7. Viết một báo lỗi mười trường từ bước 5, không thì viết lại ví dụ (20 phút)
= Báo lỗi gửi mentor đọc trước khi đưa lên Plane
```

Mẫu báo cáo (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:95-106`):

```text
smoke-test — <PR> trên <seed e2e | seed-foundation | môi trường mentor, snapshot ngày ...>
  passed  <kịch bản> — <bằng chứng: URL, thứ hiện ra, dòng dữ liệu>
  failed  <kịch bản> — <đã xảy ra gì> → <báo lỗi số ...>
  blocked <kịch bản> — <thiếu gì, ai cấp>
  not run <kịch bản> — <vì sao>
  mức bằng chứng: luồng thật trên fixture; chưa có dữ liệu giống thật, chưa có deploy
  stack: <đang chạy ở URL | đã tắt>
```

### Ví dụ: FarmNet confirm DR không kiểm trạng thái

```reveal
title: Báo lỗi mẫu
| Trường | Nội dung |
|---|---|
| Tiêu đề | `action_confirm` của `sale.disbursement` không kiểm to_check, người To Check |
| Môi trường và cờ | Đọc code; `FARMNET_DISBURSEMENT_APPLY` không ảnh hưởng |
| Vai trò | Nhóm duyệt giải ngân, hoặc BO đã To Check |
| Bước | 1. DR draft. 2. `action_confirm` qua RPC. 3. Lặp với DR to_check |
| Mong đợi | Server từ chối cả hai |
| Thực tế (code) | Ghi `state = confirmed` (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1078`); chỉ giao diện chặn nút (`services/farmnet/src/farmnet_sale_order/views/disbursement_views.xml:128`); `to_check_uid` không được so (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1145-1151`) |
| Oracle | state, `to_check_uid`, `confirm_uid` |
| Tác động | DR 1 tỷ (minh hoạ) sang FarmLink chi |
| Kiểm soát gãy | Tách người kiểm và người duyệt |
| Mức độ, bằng chứng | Cao; mức đọc code, cần chạy lại trên FarmNet worktree |
```

Bài [Mốc 60 ngày](#l-cp-day60) chấm một báo lỗi theo mẫu này.

```check
title: Xong lab khi
- [ ] Kịch bản có đường ghi, vai khác, hàng xóm
- [ ] Mỗi kịch bản một kết quả, một dòng bằng chứng
- [ ] Báo cáo ghi dữ liệu, mức bằng chứng, hai giới hạn
- [ ] Một báo lỗi mười trường, mentor đã đọc
```

## Kiểm tra

```quiz
? Mở trang mới của PR, bị đẩy về /login. Ghi gì?
- passed, vì không có lỗi 5xx
+ blocked hoặc failed, chưa tới trang
- not run, ngoài phạm vi PR
! PR hỏng đăng nhập là failed, môi trường hỏng là blocked (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:66-67`).

? PR đổi cách lưu trạng thái phiếu; danh sách hiện đúng màu. Đủ chưa?
+ Chưa, phải chuyển trạng thái rồi đọc lại
- Đủ, danh sách đọc từ bảng vừa sửa
- Đủ, nếu CI đã chạy hết test Odoo
! Đường ghi thì ghi rồi đọc lại (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:35-36`).

? PR FarmHub cần dữ liệu giống production. Làm gì?
- Tự tải dump mới nhất, chạy chế độ drive
+ Xin mentor snapshot làm sạch, chế độ hand off
- Bỏ kịch bản đó, ghi passed phần còn lại
! Snapshot chỉ khi mentor cấp (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:79-93`).

? Báo lỗi FarmNet confirm dựa trên đọc code. Mức bằng chứng?
- Luồng thật, vì code là nguồn đúng
- Đã deploy, vì code đó chạy production
+ Đọc code, cần chạy lại trên worktree
! Đọc code chỉ cho biết code có vẻ làm gì (`arch:verification.md:132`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:28-106` | Bốn bước, mẫu hand off, báo cáo |
| `arch:verification.md` | Mức bằng chứng, bốn kết quả |
