---
# Mẫu bài reference: bảng tra. Chép vào content/lessons/<phần>/<id>.md,
# thêm id vào content/plan.json, thay mọi <...>, xoá các dòng # này.
# Reference được dài hơn ngân sách 120 chữ, được bỏ Khởi động và Làm.
id: ref-<id-viet-thuong-co-gach-noi>
title: <Atlas / Bảng tra ...>
level: theory
kind: reference
minutes: 15
roles: [<odoo>, <data>, <qa>]
prereq: [<id-bai-truoc>]
summary: <Một câu: tra được gì, mỗi dòng là gì.>
owner_team: <owner-team-id>
verified: <YYYY-MM-DD>
goals:
  - <Tra được ... trong một phút>
sources:
  - <services/.../models/....py>
---

## Hiểu

<Một câu: bảng này dùng khi nào.>

| <Model> | <Bảng> | <Trạng thái> | Nguồn |
|---|---|---|---|
| <...> | <...> | <...> | `<services/.../file.py:10>` |

## Làm

```reveal
title: 1. <Tra thử: ... nằm ở đâu?>
<Đáp án kèm citation.>
```

## Kiểm tra

```quiz
? <Câu hỏi tra bảng>
- <Sai>
+ <Đúng>
- <Sai>
! <Một câu giải thích.>

? <Câu 2>
+ <Đúng>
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
