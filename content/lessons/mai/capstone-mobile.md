---
id: capstone-mobile
title: "Capstone mobile: phát hành an toàn cho bản app cũ"
level: mastery
kind: checkpoint
minutes: 110
roles: [mobile]
prereq: [adv-contracts, adv-security, cp-day60]
summary: Capstone ngày 90 của mobile là một ticket thật mentor chọn khoảng ngày 60 và bạn ship trước ngày 90. Đề dự phòng - một trường API của anchor-server cần đổi; lập kế hoạch thêm, chuyển consumer, gỡ, kiểm bản app cũ, và chỉ dùng cổng bắt cập nhật khi thật cần.
owner_team: connect
verified: 2026-12-03
goals:
  - Lập kế hoạch đổi một trường API ba bước (thêm, chuyển, gỡ) khi app đã phát hành không deploy cùng backend
  - Kiểm một thay đổi với bản app cũ đang chạy, không chỉ bản mới
  - Giải thích cổng bắt cập nhật của app Connect hoạt động và fail-open thế nào
  - Viết design doc, bằng chứng smoke và ghi chú rollback cho thay đổi của mình
sources:
  - arch:principles.md
  - services/anchor-server/api-specs/anchor-server.yaml
  - services/anchor-server/cmd/server/main.go
  - connect-app:anchor-mobile/src/hooks/useForceUpdate.ts
  - connect-app:anchor-mobile/README.md
---

## Khởi động

```reveal
title: 1. Ba trường hợp nào phải giữ tương thích ngược?
App mobile đã phát hành, bên ngoài TechCoop, tin đã trong hàng đợi (`arch:principles.md:32-37`); App Connect thuộc trường hợp đầu.
```

```reveal
title: 2. App Connect gọi service nào?
anchor-server qua HTTP theo `services/anchor-server/api-specs/anchor-server.yaml`, rồi tc-services qua gRPC ([Connect](#l-svc-connect)).
```

```reveal
title: 3. Ticket ngày 60 đã có bằng chứng nào?
PR merge, chạy thật, lên production ([Kiểm tra mốc ngày 60](#l-cp-day60)).
```

## Hiểu

### Vì sao đổi trường API ở mobile khó hơn web

Web deploy là mọi người có bản mới; app đã cài thì người dùng cập nhật khi họ muốn, nên nhiều bản app cùng gọi một anchor-server.

```seq
title: Đổi tên một trường theo ba bước
actors: old=App bản cũ | new=App bản mới | srv=anchor-server
== Bước 1: thêm ==
srv --> old: trả cả trường cũ và mới
srv --> new: trả cả trường cũ và mới
== Bước 2: chuyển ==
new -> srv: đọc trường mới
old -> srv: vẫn đọc trường cũ :: Bản cũ chưa cập nhật vẫn chạy đúng.
note old, srv: Đo số người còn ở bản cũ
== Bước 3: gỡ ==
srv --> new: chỉ trả trường mới :: Chỉ gỡ khi bản cũ không còn đáng kể hoặc đã bị chặn bằng cổng cập nhật.
```

| Khái niệm | Nghĩa | Ở đâu trong code |
|---|---|---|
| Thêm, chuyển, gỡ | Ba lần phát hành, bản cũ không vỡ | `arch:principles.md:32-37` |
| Cổng bắt cập nhật | Mở app gọi `GET /api/v1/app-config`; dưới mức tối thiểu thì chặn | `services/anchor-server/api-specs/anchor-server.yaml:735-745`, `connect-app:anchor-mobile/src/hooks/useForceUpdate.ts:1-15` |
| Fail-open | Lỗi mạng, parse, không có mức thì không chặn | `connect-app:anchor-mobile/src/hooks/useForceUpdate.ts:8-10` |
| Mức tối thiểu | `APP_MIN_VERSION_IOS`, `APP_MIN_VERSION_ANDROID`; trống là tắt; nâng là quyết định sản phẩm | `services/anchor-server/cmd/server/main.go:61-62` |
| Cập nhật chỉ JavaScript | Không cứu thay đổi native; không chắc tới mọi bản cũ | `connect-app:anchor-mobile/app.config.js:153-161`, `connect-app:anchor-mobile/README.md:330` |

### Rubric

| Tiêu chí | Đạt | Chưa đạt |
|---|---|---|
| Job và phạm vi | Doc theo design-loop, mentor đồng ý trước | Code trước, doc sau |
| Kế hoạch contract | Ba bước, mỗi bước một lần phát hành, có điều kiện sang bước | Đổi tên thẳng một lần |
| Bản app cũ | Chạy bản cũ (tag cũ) với backend mới, ghi kết quả | Chỉ test bản mới |
| Phía app | Đọc trường mới, lùi khi thiếu; test cả hai | App chết khi thiếu trường |
| Phía server | OpenAPI cùng PR, `make generate-api` | Sửa handler, quên spec |
| Cổng cập nhật | Có cần nâng mức không, vì sao, ai quyết | Nâng mức để né tương thích |
| Smoke và rollback | Kịch bản simulator, ảnh; rollback từng bước | Không có |
| Tiền, sự kiện (nếu chạm) | Hiển thị đúng ở bản cũ và mới | Không xét |

## Làm

### Đề dự phòng (bài tập, chỉ dùng khi không có ticket thật)

> [!note] Tình huống giả định: mentor chỉ định một trường trong response anchor-server; không phát hành lên store, không đổi biến môi trường thật.

Một trường trong response anchor-server có tên hoặc kiểu không còn hợp (ví dụ số tiền dạng chuỗi cần dạng số), trong khi bản app hiện tại và ít nhất một bản cũ vẫn đang dùng.

| Yêu cầu | |
|---|---|
| 1. Design doc | Trường nào, ai đọc, ba bước, điều kiện, cổng cập nhật |
| 2. Bước 1, server | Thêm trường cạnh trường cũ, `make generate-api` (`services/anchor-server/Makefile:96-97`), handler, test |
| 3. Bước 2, app | Đọc mới, lùi về cũ, test hai nhánh; [Chạy app mobile](#l-lab-mobile) |
| 4. Bản cũ | Build bản cũ, chạy với server mới, ghi kết quả |
| 5. Kế hoạch bước 3 | Khi nào gỡ, đo gì, ai quyết nâng mức |
| 6. Rollback | Cho từng bước |

```reveal
title: Lời giải mẫu (chỉ mentor xem)
| Phần | Bài đạt | Rollback |
|---|---|---|
| Design doc | Tìm mọi client; không tìm được ghi lỗ hổng | |
| Bước 1 | Thêm trường mới, giữ cũ, cùng giá trị | Revert PR server |
| Bước 2 | Đọc mới, thiếu thì cũ (tiền lệ `review_note` thành `failReason`, `connect-app:anchor-mobile/README.md:130-131`); test cũ, mới, cả hai | Phát hành lại bản trước |
| Bản cũ | Với server bước 1, hiển thị như trước | |
| Bước 3 | Gỡ khi bản cũ đủ nhỏ theo số liệu, hoặc chủ sản phẩm nâng `APP_MIN_VERSION_*` | Thêm lại trường cũ; hạ mức tối thiểu |

Lỗi hay gặp: đổi tên một lần vì "app mới đã sẵn"; quên client khác; nâng mức để né tương thích.
```

### Mentor kiểm gì

```check
title: Việc của mentor
- [ ] Ticket ngày 60 chạm API hoặc hành vi bản app đã phát hành
- [ ] Đọc design doc và kế hoạch ba bước trước khi code
- [ ] Xem bằng chứng bản app cũ với backend mới
- [ ] Hỏi ai quyết nâng mức tối thiểu, đã hỏi chưa
- [ ] Chấm từng dòng rubric, "không áp dụng" khi không chạm
- [ ] Gửi khảo sát ngày 90 :: Theo mentor-guide
```

## Kiểm tra

```quiz
? App mới đã đọc trường mới. Gỡ trường cũ ngay được?
- Được, app mới đã lên store
+ Chưa, bản cũ vẫn đọc trường cũ
- Được, nếu đẩy JavaScript mọi bản
! Thêm, chuyển, rồi mới gỡ (`arch:principles.md:32-37`).
```

```quiz
? /api/v1/app-config trả lỗi 500. App làm gì?
- Chặn tới khi đọc được mức
- Hiện màn hình bắt cập nhật
+ Chạy tiếp như không có cổng
! Cổng fail-open (`connect-app:anchor-mobile/src/hooks/useForceUpdate.ts:8-10`).
```

```quiz
? Tắt cổng cập nhật cho Android ở anchor-server?
- Xoá endpoint app-config
+ Để trống APP_MIN_VERSION_ANDROID
- Đặt mức 0.0.0 rồi deploy app
! Biến trống thì trường bị bỏ khỏi response (`services/anchor-server/cmd/server/main.go:62`, `services/anchor-server/api-specs/anchor-server.yaml:3966-3970`).
```

```quiz
? Ai quyết nâng mức phiên bản tối thiểu?
- Người làm ticket, khi test xong
+ Chủ sản phẩm, vì chặn bản cũ
- CI, khi trường bị gỡ khỏi spec
! Người làm ticket chỉ đề xuất.
```

```quiz
? Bằng chứng nào cho thấy bước 1 an toàn cho bản cũ?
- Unit test handler server xanh
- Bản mới đúng trên simulator
+ Bản cũ chạy với server mới vẫn đúng
! Test server và bản mới không thay được.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `arch:principles.md` | Nguyên tắc 9, 10: giữ tương thích ngược |
| `connect-app:anchor-mobile/docs/app-config-endpoint-spec.md` | Thiết kế cổng cập nhật |
| `services/anchor-server/api-specs/anchor-server.yaml` | Contract HTTP app Connect đọc |
