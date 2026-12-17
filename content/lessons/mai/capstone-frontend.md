---
id: capstone-frontend
title: "Capstone frontend: một màn hình từ contract tới UI"
level: mastery
kind: checkpoint
minutes: 110
roles: [frontend]
prereq: [adv-contracts, adv-security, cp-day60]
summary: Capstone ngày 90 của frontend là một ticket thật mentor chọn khoảng ngày 60 và bạn ship trước ngày 90. Bài nêu sản phẩm phải nộp, rubric, việc mentor kiểm, và một đề dự phòng - màn hình bảng FarmGate v2 từ endpoint có sẵn, đủ trạng thái loading, empty, error, forbidden, có test.
owner_team: farmgate
verified: 2026-12-03
goals:
  - Ship một màn hình bảng từ endpoint có sẵn, đủ các trạng thái DESIGN.md yêu cầu, có test và bằng chứng smoke
  - Viết design doc theo design-loop trước khi code, nêu job, cách làm và điều chưa chắc
  - Tự review PR theo mục Frontend design review của FarmGate trước khi gửi
  - Viết ghi chú rollback cho thay đổi của mình
sources:
  - services/farmgate/DESIGN.md
  - services/farmgate/REVIEW.md
  - services/farmgate/Makefile
  - services/farmgate/frontend/src/app/route-guard.tsx
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
---

## Khởi động

```reveal
title: 1. Trường trong OpenAPI FarmGate đổi tên. Frontend biết bằng cách nào?
Client sinh từ OpenAPI (`services/farmgate/frontend/openapi-ts.config.ts`): sinh lại thì code tên cũ lỗi kiểu khi build ([Đổi contract mà không làm vỡ ai](#l-adv-contracts)).
```

```reveal
title: 2. Ẩn nút trên UI thay được kiểm quyền backend?
Không: request có thể gửi thẳng, backend vẫn phải từ chối ([Bảo mật](#l-adv-security)).
```

```reveal
title: 3. Ticket ngày 60 đã có bằng chứng nào?
PR merge, chạy thật, lên production ([Ticket thật đầu tiên](#l-first-real-ticket), [Kiểm tra mốc ngày 60](#l-cp-day60)).
```

## Hiểu

### Capstone là một ticket thật

Khoảng ngày 60 mentor chọn một ticket frontend thật trên Plane, bạn ship trước ngày 90; đề dự phòng chỉ dùng khi không có ticket phù hợp.

```tree
title: Bốn sản phẩm bạn nộp
Capstone frontend | ticket mentor chọn khoảng ngày 60
  Design doc | theo skill design-loop, trước khi code
  PR | code, test, ảnh desktop và màn hẹp
  Bằng chứng smoke | stack local, dữ liệu giống thật
  Ghi chú rollback | gỡ thế nào nếu lỗi sau deploy
```

| Sản phẩm | Tối thiểu | Nguồn quy tắc |
|---|---|---|
| Design doc | Ai cần gì, cách làm, phương án bỏ, điều chưa chắc | `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:18-30` |
| PR | Test, ảnh hai cỡ, tự review | `services/farmgate/REVIEW.md:17` |
| Smoke | Kịch bản từ diff, kết quả từng cái | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md` |
| Rollback | Cái gì revert được, cái gì cần thêm bước | Bài [Ticket thật đầu tiên](#l-first-real-ticket) |

| Khái niệm | Nghĩa |
|---|---|
| **Trạng thái màn hình** | Không bản ghi, lọc không ra, không quyền, lỗi: bốn thông điệp (`services/farmgate/DESIGN.md:204`) |
| **QueryBoundary** | Chờ `QuerySkeleton`, lỗi hoặc rỗng `EmptyState` (`services/farmgate/DESIGN.md:344`, `services/farmgate/frontend/src/components/patterns/query-boundary.tsx`) |
| **Route guard** | Thiếu khai báo bị từ chối; thiếu quyền ra `ForbiddenState` trước request (`services/farmgate/frontend/src/app/route-guard.tsx:28-31`, `services/farmgate/DESIGN.md:381`) |

> [!rule] Rubric chỉ chấm phần ticket chạm tới: không đụng tiền, migration, sự kiện thì ghi "không áp dụng"; có đụng thì bắt buộc đạt.

### Rubric

| Tiêu chí | Đạt | Chưa đạt |
|---|---|---|
| Job và phạm vi | Doc nêu người dùng, việc, ngoài phạm vi; mentor đồng ý trước | Code trước, doc sau |
| Contract | Client sinh từ OpenAPI; spec đổi thì sinh lại cùng PR | `fetch` tay, tự khai kiểu |
| Trạng thái | Mỗi trạng thái một thông điệp, cách thoát | Một câu "Có lỗi"; hiện 0 khi lỗi |
| Phân quyền | Route khai báo quyền; nút theo quyền; backend vẫn kiểm | Chỉ ẩn trên UI |
| Test | Unit test từng trạng thái, `make test-fe` xanh | Chỉ test có dữ liệu |
| Giao diện | Token, component DESIGN.md; ảnh hai cỡ | Màu tay, bảng tràn màn hẹp |
| Smoke và rollback | Kịch bản, kết quả, ảnh; rollback cụ thể | "Đã test local" không kèm gì |
| Tiền (nếu chạm) | Có đơn vị, tổng khớp dòng | Làm tròn, cộng khác backend |

## Làm

### Đề dự phòng (bài tập, chỉ dùng khi không có ticket thật)

> [!note] Tình huống giả định: mentor chọn endpoint cụ thể; không tạo dữ liệu thật, không deploy.

Vận hành FarmGate v2 cần trang bảng cho một endpoint danh sách đã có trong OpenAPI (mentor chỉ định trong `services/farmgate/frontend/openapi`) nhưng chưa có trang.

| Yêu cầu | |
|---|---|
| 1. Design doc ngắn | Ai dùng, tìm gì, cột, lọc, quyền xem |
| 2. Route | Khai quyền, client OpenAPI, `QueryBoundary`, `DataTable` |
| 3. Trạng thái | Tải, rỗng, lọc không ra (xoá lọc), không quyền, lỗi (thử lại) |
| 4. Test | Từng trạng thái, `make test-fe FILES="<file test>"` (`services/farmgate/Makefile:555-556`) |
| 5. Chạy | Theo [FarmGate frontend](#l-lab-farmgate-frontend), chụp hai cỡ |
| 6. Review, rollback | Theo `services/farmgate/REVIEW.md:17-38`, ghi chú rollback |

```check
title: Trước khi gửi PR capstone
- [ ] Design doc được mentor đồng ý :: Ghi link vào PR
- [ ] Route khai báo quyền, thiếu quyền ra ForbiddenState
- [ ] Bốn trạng thái không dữ liệu khác thông điệp :: DESIGN.md mục States
- [ ] make test-fe xanh
- [ ] Ảnh desktop và màn hẹp trong PR
- [ ] Smoke và ghi chú rollback trong PR
```

```reveal
title: Lời giải mẫu (chỉ mentor xem)
| Phần | Bài đạt |
|---|---|
| Design doc | Vận hành tìm theo trạng thái, mở chi tiết; không sửa; capability có sẵn |
| Route | Yêu cầu trong `handle` để `route-guard.tsx` kiểm; thiếu quyền không request nào đi |
| QueryBoundary | `QuerySkeleton variant="table"`; lỗi có thử lại; 403 thông điệp riêng |
| Rỗng và lọc không ra | "Chưa có bản ghi nào" khác "Không có bản ghi khớp bộ lọc" + "Xoá bộ lọc" |
| Test | Mỗi trạng thái một test, fixture `src/response-fixtures` |
| Rollback | Revert PR là đủ; có cờ trang thì tắt cờ trước |

Lỗi hay gặp: hiện 0 khi lỗi, gom mọi lỗi một câu, chỉ test có dữ liệu, quên ảnh màn hẹp.
```

### Mentor kiểm gì

```check
title: Việc của mentor
- [ ] Ticket ngày 60 đủ lớn để chạm contract và phân quyền
- [ ] Đọc design doc trước khi người học code
- [ ] Chạy lại make test-fe, xem ảnh hai cỡ
- [ ] Bấm qua các trạng thái trên stack local hoặc dev
- [ ] Chấm từng dòng rubric, "không áp dụng" khi không chạm
- [ ] Gửi khảo sát ngày 90 :: Theo mentor-guide
```

## Kiểm tra

```quiz
? Request danh sách lỗi 500. Trang hiện gì?
- Bảng rỗng, dòng "Không có bản ghi"
+ Lỗi riêng, kèm nút thử lại
- Số 0 ở các ô tổng cho gọn
! Rỗng hay 0 là nói sai sự thật (`services/farmgate/DESIGN.md:204-205`).
```

```quiz
? Người thiếu quyền mở route trang mới?
- Gọi API, nhận 403, rồi mới báo
- Bảng rỗng vì backend lọc hết
+ ForbiddenState trước mọi request
! `route-guard.tsx` kiểm trước request (`services/farmgate/DESIGN.md:381`).
```

```quiz
? Route mới quên khai quyền trong handle?
+ Bị từ chối với mọi người
- Mở cho mọi người đăng nhập
- Chỉ mở cho admin
! Theo `services/farmgate/frontend/src/app/route-guard.tsx:28-31`.
```

```quiz
? Capstone chỉ thêm trang đọc, không đụng tiền. Dòng tiền chấm sao?
- Chưa đạt, phải chạm tiền
+ Ghi không áp dụng
- Đạt mặc định
! Rubric chỉ chấm chỗ ticket thật chạm tới.
```

```quiz
? Vì sao design doc phải xong trước khi code?
- CI chặn PR thiếu file design doc
- Reviewer chỉ đọc doc, không đọc code
+ Chốt job, cách làm trước khi tốn công
! Theo `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:18-30`.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `services/farmgate/DESIGN.md` | Token, component, mục States |
| `services/farmgate/REVIEW.md` | Frontend design review, Test layers |
| `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md` | Cách viết design doc |
