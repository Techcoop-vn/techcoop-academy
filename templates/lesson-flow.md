---
# Mẫu bài flow: đi theo một luồng qua nhiều hệ thống. Chép vào content/lessons/<phần>/<id>.md,
# thêm id vào content/plan.json, thay mọi <...>, xoá các dòng # này.
# Bài flow có scene (thêm dòng scene: <id> trong content/scenes/) thì bỏ phần Hiểu: scene thay cho nó.
id: <id-viet-thuong-co-gach-noi>
title: <Một ... đi qua ...>
level: theory
kind: flow
minutes: 15
roles: [<backend>, <odoo>, <qa>]
prereq: [<id-bai-truoc>]
summary: <Một câu: luồng bắt đầu ở đâu, đi qua đâu, kết thúc ở đâu.>
owner_team: <owner-team-id>
verified: <YYYY-MM-DD>
goals:
  - <Kể được các chặng của luồng và hệ thống ở từng chặng>
  - <Chỉ ra file code đổi trạng thái ở chặng ...>
sources:
  - <services/.../handler.go>
  - <arch:flows/....md>
---

## Khởi động

```reveal
title: <Câu hỏi nhớ lại bài trước>
<Đáp án, ≤ 2 câu.>
```

## Hiểu

<Một câu: luồng này giải quyết việc gì.>

```seq
title: <Tên luồng>
actors: a=<Hệ thống A> | b=<Hệ thống B> | db=<Postgres> | bus=<Service Bus>
a -> b: <Gọi gì, < 40 ký tự> @ <services/.../file.go:10> :: <Giải thích hiện khi bấm.>
b -> db: <Truy vấn>
db --> b: <rows>
b --> a: <Response>
== <Giai đoạn> ==
b ->> bus: <sự-kiện.phát-ra>
```

```states
title: <Trạng thái của bản ghi>
flow: <draft> > <confirmed> > <done>
labels: <draft>=<Nháp> | <confirmed>=<Đã duyệt> | <done>=<Xong>
```

## Làm

```reveal
title: 1. <Trace: bước ... nằm ở file nào?>
<Đáp án kèm citation.>
```

## Kiểm tra

```quiz
? <Câu hỏi>
- <Hiểu lầm có thật>
+ <Đáp án đúng>
- <Hiểu lầm có thật>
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

- `<arch:flows/....md>`: <≤ 10 tiếng, đọc để làm gì>.
