---
# Mẫu bài lab: làm tay trên máy local. Chép vào content/lessons/<phần>/<id>.md,
# thêm id vào content/plan.json, thay mọi <...>, xoá các dòng # này.
# Chỉ dùng lệnh có thật, chép y nguyên từ Makefile/README; --check kiểm từng `make <target>`.
# Dòng $ được hiện như lệnh bash có nút Chép: lệnh cho Console trình duyệt hay REPL đặt vào chữ của bước.
id: <id-viet-thuong-co-gach-noi>
title: <Làm việc gì trên máy>
level: practice
kind: lab
minutes: 30
roles: [<backend>, <qa>]
prereq: [<lab-setup-tc-api>]
summary: <Một câu: làm xong thì có gì chạy được, chứng minh được gì.>
owner_team: <owner-team-id>
verified: <YYYY-MM-DD>
goals:
  - <Chạy được ... trên máy>
  - <Chứng minh ... bằng test hoặc log>
sources:
  - <tc-api:Makefile>
  - <services/.../README.md>
---

## Khởi động

```reveal
title: <Câu hỏi nhớ lại bài trước>
<Đáp án, ≤ 2 câu.>
```

## Hiểu

| <Thành phần> | Nguồn |
|---|---|
| <Cổng, stack, seed> | `<integration/.../README.md:3>` |

## Làm

```lab
title: <Tên lab>
env: <macOS hoặc Linux, đã clone `tc-api`, có Docker>
1. <Bước 1>
$ make <target> TARGET=<service>
= <Kết quả mong đợi>
? <Gợi ý khi kẹt>
2. <Bước 2>
$ <lệnh thật>
= <Kết quả mong đợi>
```

```check
title: <Trước khi xong>
- [ ] <Việc tự kiểm> :: <Gợi ý, nguồn>
```

## Kiểm tra

```quiz
? <Câu hỏi về điều lab vừa chứng minh>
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

- `<services/.../README.md>`: <≤ 10 tiếng, đọc để làm gì>.
