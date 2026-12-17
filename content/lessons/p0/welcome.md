---
id: welcome
title: Học ở TechCoop Academy thế nào
level: start
kind: concept
minutes: 6
roles: [all]
prereq: []
summary: Các phần của lộ trình (Orientation, Business, Systems, Tracks, Milestones), cấu trúc một bài, cách học một bài kể chuyện, ôn giãn cách, đọc citation và báo bài sai.
owner_team: academy
verified: 2026-11-26
goals:
  - Nói được vai trò của mình đi qua những phần và track nào, và các mốc 7, 21, 30, 60, 90 ngày
  - Học một bài kể chuyện đúng cách: đoán trước khi bấm Tiếp, tự kiểm số trên thanh số liệu
  - Mở đúng file từ một citation, và biết báo bài sai cho ai, kèm thông tin gì
sources:
  - arch:README.md
  - tc-api:.github/CODEOWNERS
---

## Khởi động

```reveal
title: Đọc lại ba lần, hay đọc một lần rồi tự trả lời năm câu?
Tự trả lời: quen không phải là nhớ, tự lôi một ý ra khỏi đầu thì ý đó bám chắc hơn.
```

```reveal
title: Đoán một con số rồi đoán sai. Có phí công không?
Không: đáp án đúng đập vào kỳ vọng vừa có nên dễ nhớ hơn chỉ đọc.
```

## Hiểu

Học theo thứ tự: Business trước, Systems sau, rồi mới vào track của vai trò.

```tree
title: Lộ trình TechCoop Academy
TechCoop Academy | đi từ trên xuống theo thứ tự học
  Orientation | tuần đầu: quyền, công cụ, cách làm việc
  Business (B1 đến B4) | nghiệp vụ cho mọi người, không code
    B1 Thế giới nông sản | kiểm nhanh cuối chặng
    B2 Bài toán tiền | kiểm nhanh cuối chặng
    B3 TechCoop làm ăn thế nào | TechCoop trong 60 giây
    B4 Rủi ro, con người, con số | Business check ngày 7
  Systems (S1, S2) | hệ thống hiện thực nghiệp vụ
    S1 Bản đồ và luật kiến trúc | hệ thống, ai sở hữu dữ liệu
    S2 Nghiệp vụ chạy qua hệ thống | qua code; Systems check ngày 21
  Tracks (T0 đến T5) | track theo vai: lab, code, ticket thật
  Milestones | mốc 30 và 60 ngày, capstone ngày 90
```

```facts
title: Các mốc, mentor xác nhận từng cổng
Ngày 7 :: kể lại TechCoop bằng lời mình
Ngày 21 :: vẽ lại một luồng
Ngày 30 :: một luồng trong track chạy thật
Ngày 60 :: thay đổi nhỏ lên production
Ngày 90 :: capstone là ticket thật
```

| Ghi chú lộ trình | |
|---|---|
| Kỹ sư | Tour monorepo và ba lab dựng máy song song phần Business ([Tuần đầu](#l-first-week)) |
| Tiến độ | Lưu trên trình duyệt; mentor xem ở **Tiến độ nhóm** |

### Vai trò của bạn đi qua track nào

| Vai trò | Track chính | Ghé thêm | Giờ nội dung | Giờ thực tế (ước tính) |
|---|---|---|---|---|
| Backend | T1 ERP, tiền, dữ liệu lõi | T0, T2, T4 | 40 | khoảng 64 |
| Odoo | T1 ERP, tiền, dữ liệu lõi | T0, T3 | 41 | khoảng 66 |
| Frontend | T2 Ứng dụng người dùng | T0 | 33 | khoảng 51 |
| Mobile | T2 Ứng dụng người dùng | T0 | 30 | khoảng 45 |
| Data | T3 Dữ liệu | T0, T1 | 37 | khoảng 58 |
| QA | T5 Chất lượng và sản phẩm | T0, T1, T2 | 45 | khoảng 74 |
| Platform | T4 Vận hành và nền tảng | T0, T1 | 32 | khoảng 50 |
| Product | T5 Chất lượng và sản phẩm | T3 | 27 | khoảng 39 |
| T0 | Engineering core, nền chung của kỹ sư | | | |
| Giờ thực tế | Cộng giờ chạy lab, đọc lại | Không tính chờ quyền, review, CI | | Tính lại sau đợt đầu |

### Cấu trúc một bài

| Phần | Làm gì |
|---|---|
| Khởi động | 2–3 câu nhớ lại, trả lời rồi mới mở |
| Hiểu | Một sơ đồ, một bảng, tối đa ba khái niệm |
| Làm | Bài tập đáp án ẩn, trace code, hoặc lab |
| Kiểm tra | 4–6 câu, câu nào cũng có giải thích |
| Đọc thêm | 1–3 nguồn, ghi đọc để làm gì |

| Loại bài | Là gì |
|---|---|
| Khái niệm | Giải thích một ý |
| Kể chuyện | Sân khấu từng bước |
| Luồng | Một yêu cầu qua nhiều hệ thống; lớp code gập lại |
| Thực hành | Lab có lệnh chép được |
| Tra cứu | Bảng mở lại khi cần |
| Kiểm tra mốc | Cổng do mentor chấm |

### Học một bài kể chuyện

```check
title: Mỗi bài kể chuyện
- [ ] Bấm Tiếp từng bước, tự nói bước này đổi gì
- [ ] Nhẩm số trên thanh số liệu trước khi bấm :: Số minh hoạ, không phải số khách thật
- [ ] Ghi số đoán ra giấy rồi mới xem; đánh dấu chỗ sai
- [ ] Bước tình huống cố ý làm hỏng thứ vừa dựng
- [ ] Bước cuối là tổng kết có thẻ số liệu
```

### Ôn tập giãn cách

```facts
title: "Đánh dấu đã xong" đưa câu hỏi vào Ôn tập
Đúng :: quay lại sau 1, 3, 7, 16, 35 ngày
! Sai :: về hộp đầu, hỏi lại sớm
+ 10 phút :: ôn mỗi sáng
```

### Citation và báo bài sai

| Citation | Mở ở đâu |
|---|---|
| Không tiền tố, ví dụ `services/farmgate/Makefile` | Monorepo `tc-api` |
| `tc-api:`, ví dụ `tc-api:.github/CODEOWNERS` | Gốc monorepo |
| `arch:` / `infra:` / `dwh:` | `techcoop-architecture` / `techcoop-infrastructure` / `datawarehouse` |
| Đuôi `:12` hoặc `:12-30` | Số dòng; mở GitHub, nhánh `main` |
| Bài và code khác nhau | Tin code (`arch:README.md:4`) |

| Báo bài sai | |
|---|---|
| Khi nào | Citation gãy, lệnh hỏng, số lệch, nội dung cũ |
| Báo ai | Mentor; hỏi Bảo An trước |
| Báo gì | Id bài (sau `#l-`), bước, thấy gì, kỳ vọng gì |
| Ai sửa | **Owner** theo `CODEOWNERS`, hoặc chủ nghiệp vụ |
| Bao lâu | 5 ngày làm việc |

## Làm

```check
title: Trước khi sang bài Tuần đầu
- [ ] Chọn vai trò ở góc trên bên phải :: Đổi lúc nào cũng được
- [ ] Trên trang Lộ trình, tìm track của mình và mốc ngày 7
- [ ] Bấm citation `arch:README.md:4` :: 404 là chưa có quyền đọc repo
- [ ] Tìm ô Hỏi Bảo An cuối bài
- [ ] Đoán số phút cho bài này, rồi so với thật
```

## Kiểm tra

```quiz
? Bài nói một điều, code trên main làm khác?
- Tin bài, đã đối chiếu kỹ
+ Tin code, báo bài sai kèm id và chỗ lệch
- Tin tài liệu cũ trên Drive
! Bài là bản tóm tắt tại một ngày (`arch:README.md:4`).

? Citation `dwh:dev/README.md` mở ở đâu?
- `dwh/dev/` trong `tc-api`
+ `dev/README.md` trong repo `datawarehouse`
- `dev/README.md` trong `techcoop-infrastructure`
! Không tiền tố mới là `tc-api`.

? Báo một citation gãy. Ai sửa, bao lâu?
+ Owner, trong 5 ngày làm việc
- Người báo tự sửa trong ngày
- Mentor sửa cuối đợt học
! Bạn chỉ cần báo id bài, bước và mô tả.
```

## Đọc thêm

- `arch:README.md`: repo kiến trúc ghi cái gì thuộc về đâu.
- `tc-api:.github/CODEOWNERS`: ai review đường dẫn nào, owner của bài.
- Peter C. Brown, Henry L. Roediger, Mark A. McDaniel, *Make It Stick* (2014): bằng chứng cho cách học này.
