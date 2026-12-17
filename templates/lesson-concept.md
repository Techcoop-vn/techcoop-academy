---
# Mẫu bài concept: giải thích một khái niệm hoặc một service. Chép vào content/lessons/<phần>/<id>.md,
# thêm id vào content/plan.json (lessons[] và đúng part), thay mọi <...>, xoá các dòng # này.
id: <id-viet-thuong-co-gach-noi>
title: <Tên bài, ngắn>
level: theory
kind: concept
minutes: 10
roles: [<backend>, <qa>]
prereq: [<id-bai-truoc>]
summary: <Một câu: người học hiểu được gì sau bài này.>
# id trong content/owners.json: academy, farmgate, farmnet-farmlink, platform, tc-services, data,
# people-platform, farmhub, connect, cerify, ai-groot. Chọn nhóm giữ phần code bài trích nhiều nhất.
owner_team: <owner-team-id>
# Ngày bạn đối chiếu bài với code. review_due tự tính = verified + 90 ngày.
verified: <YYYY-MM-DD>
goals:
  - <Việc làm được, đo được: Kể được..., Chỉ ra file...>
  - <Việc thứ hai>
sources:
  - <services/.../README.md>
  - <arch:services/....md>
---

## Khởi động

```reveal
title: <Câu hỏi nhớ lại bài trước>
<Đáp án, ≤ 2 câu.>
```

## Hiểu

<Một câu: bài trả lời câu hỏi gì.>

```tree
title: <Tên sơ đồ>
<gốc> | <chú thích>
  <nhánh> | <chú thích>
```

| <Cột> | <Cột> | Nguồn |
|---|---|---|
| <ô ≤ 12 tiếng> | <ô> | `<services/.../file.go:10-20>` |

## Làm

```reveal
title: 1. <Bài tập: tìm trong code...>
<Đáp án kèm citation `<services/.../file.go:42>`.>
```

## Kiểm tra

```quiz
? <Câu hỏi>
- <Hiểu lầm có thật>
+ <Đáp án đúng, dài xấp xỉ các đáp án khác>
- <Hiểu lầm có thật>
! <Một câu giải thích, có citation nếu cần.>

? <Câu 2>
+ <Đúng; đổi vị trí đáp án đúng giữa các câu>
- <Sai>
- <Sai>
! <Giải thích.>

? <Câu 3>
- <Sai>
- <Sai>
+ <Đúng>
! <Giải thích.>
```

## Đọc thêm

- `<services/.../README.md>`: <≤ 10 tiếng, đọc để làm gì>.
