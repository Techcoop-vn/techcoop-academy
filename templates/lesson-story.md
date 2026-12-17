---
# Mẫu bài story: kể một tình huống nghiệp vụ trên scene isometric. Chép vào content/lessons/<phần>/<id>.md,
# thêm id vào content/plan.json, tạo scene content/scenes/<scene-id>.json (xem SCENES.md), thay mọi <...>.
# Bài có scene bỏ phần Hiểu: scene thay cho nó. Khởi động không bắt buộc.
# Dữ kiện chính sách có hạn: thêm fact_owner (chủ nghiệp vụ, không phải GitHub handle), valid_until hoặc
# valid_from, và review_due khi có hạn thật. Xoá các dòng không dùng.
id: <id-viet-thuong-co-gach-noi>-story
title: <Tên câu chuyện>
level: foundation
kind: story
minutes: 8
roles: [all]
prereq: [<id-bai-truoc>]
scene: <scene-id>
summary: <Một câu: nhân vật gặp chuyện gì, người học rút ra gì.>
owner_team: academy
verified: <YYYY-MM-DD>
fact_owner: <Credit Ops>
valid_until: <YYYY-MM-DD>
goals:
  - <Tính được ... từ ... con số>
  - <Giải thích vì sao ...>
sources:
  - <https://nguon-chinh-thuc...>
  - <frappe:techcoop_frappe/.../handbook_content/....md>
---

## Khởi động

```reveal
title: <Câu hỏi nhớ lại bài trước>
<Đáp án, ≤ 2 câu.>
```

## Làm

```reveal
title: 1. <Bài tính hoặc tình huống với số mới>
<Đáp án, ≤ 2 câu.>
```

## Kiểm tra

```quiz
? <Câu hỏi>
- <Hiểu lầm có thật>
+ <Đáp án đúng>
- <Hiểu lầm có thật>
! <Một câu giải thích; trỏ về bước của scene.>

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

- [<Tên văn bản gốc>](https://...): <≤ 10 tiếng, đọc để làm gì>.
