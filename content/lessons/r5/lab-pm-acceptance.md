---
id: lab-pm-acceptance
title: Nghiệm thu một tính năng trên môi trường mentor dựng sẵn
level: practice
kind: lab
minutes: 30
roles: [pm]
prereq: [cp-khung, prod-farmhub]
summary: Mentor dựng môi trường theo sản phẩm và đưa URL, tài khoản seed, checklist. Bạn đọc tiêu chí chấp nhận của một ticket đã xong, đi đúng luồng nghiệp vụ trên giao diện, ghi passed, failed, blocked hoặc not run kèm bằng chứng, rồi viết một dòng giá trị nghiệp vụ đã có chưa.
owner_team: farmgate
verified: 2026-12-02
goals:
  - Đọc một tiêu chí chấp nhận và biến nó thành kịch bản có vai, hành động, kết quả mong đợi
  - Ghi đúng một trong bốn kết quả cho mỗi kịch bản, kèm một dòng bằng chứng
  - Phân biệt "đã làm đúng như ticket" với "người dùng đã có giá trị"
  - Không tự lấy dữ liệu production; biết môi trường nào hợp với sản phẩm nào
sources:
  - plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md
  - arch:verification.md
  - integration/e2e/README.md
  - services/farmgate/Makefile
---

## Khởi động

```reveal
title: FarmHub ẩn mục Admin với AM. Đủ chặn chưa?
Chưa: luật nằm ở BFF FarmHub, phải thử mở thẳng đường dẫn.
```

## Hiểu

Kỹ sư smoke test trước merge; Product hỏi thứ đã làm có đúng điều ticket hứa với người dùng không.

```seq
title: Một lần nghiệm thu
actors: you=Bạn | mentor=Mentor | env=Môi trường | ticket=Ticket Plane
you -> ticket: Đọc tiêu chí chấp nhận
you -> mentor: Danh sách kịch bản :: Vai, hành động, kết quả mong đợi.
mentor -> env: Dựng môi trường, seed tài khoản @ plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:79-90
mentor --> you: URL, tài khoản, checklist
you -> env: Đi luồng theo từng vai :: Bị đẩy về /login không tính là qua.
note you: Mỗi kịch bản: passed, failed, blocked hoặc not run
you -> ticket: Báo cáo và một dòng giá trị nghiệp vụ
```

| Sản phẩm (không dump production) | Môi trường, tài khoản | Nguồn |
|---|---|---|
| FarmHub | Stack e2e, user seed Firebase emulator | `integration/e2e/README.md:59` |
| FarmGate | `make seed-foundation` hoặc dev slot | `services/farmgate/Makefile:535` |
| FarmNet | Dữ liệu đã làm sạch, mentor seed | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:79-90` |

| Khái niệm | Nghĩa | Nguồn |
|---|---|---|
| Kịch bản | Có đường ghi thì ghi rồi đọc lại | `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:30-36` |
| Bốn kết quả | Môi trường hỏng là chưa chạy | `arch:verification.md:137-140` |

> [!trap] "Trang hiện đúng" không phải bằng chứng; ghi URL, vai, điều thấy.

## Làm

Mentor chọn một ticket đã xong có tiêu chí chấp nhận viết sẵn.

```lab
title: Nghiệm thu một ticket đã xong
env: Mentor đã dựng môi trường và gửi khối URL, tài khoản, cách dừng; ticket đã chọn; trình duyệt
1. Chép mỗi tiêu chí chấp nhận thành một dòng: vai, hành động, kết quả mong đợi
= Bảng kịch bản; tiêu chí mơ hồ thì đánh dấu, hỏi mentor trước khi chạy
? "Trang chạy nhanh": hỏi con số và cách đo.
2. Thêm ít nhất một kịch bản "không được": vai không quyền, mở thẳng đường dẫn bị ẩn
= Bảng có ít nhất một dòng phủ định
3. Đăng nhập vai đầu tiên, tới được trang thật, không bị đẩy về /login
= Trang của vai đó hiện ra
? Không đăng nhập được: blocked kèm lỗi, báo mentor, chuyển kịch bản khác.
4. Chạy từng kịch bản; có ghi dữ liệu thì ghi xong mở lại bản ghi
= Mỗi dòng có một trong bốn kết quả và một dòng bằng chứng
5. Kịch bản failed: ghi bước tái hiện, thấy gì, mong đợi gì, không sửa dữ liệu cho qua
= Mô tả lỗi đủ để kỹ sư tái hiện
6. Viết một dòng giá trị nghiệp vụ cho cả ticket
= Ví dụ: "AM thấy khoản sắp đến hạn trong một trang, nhưng vẫn phải mở trang khác để gọi khách"
7. Báo mentor để dừng môi trường
= Mentor xác nhận môi trường đã dừng
```

### Bài tập: chấm báo cáo của người khác

| # | Kịch bản | Kết quả | Bằng chứng |
|---|---|---|---|
| 1 | AM duyệt hợp đồng trên FarmHub | passed | Hiện thông báo thành công |
| 2 | Credit Ops kiểm hợp đồng | passed | Không đăng nhập được, code đã review |
| 3 | AM khác hub mở hợp đồng | passed | Không thấy trong danh sách |

Giá trị nghiệp vụ: "Đã nghiệm thu, đạt." Chỗ nào chưa đạt?

```reveal
title: Xem đáp án
| Dòng | Sửa |
|---|---|
| 1 | Mở hợp đồng ở FarmNet, thấy trạng thái đổi |
| 2 | `blocked`; code review kém chạy thật (`arch:verification.md:128-136`) |
| 3 | Mở thẳng đường dẫn hợp đồng |
| Giá trị | Không viết "đã nghiệm thu" khi còn blocked |
```

## Kiểm tra

```quiz
? Tài khoản Credit Ops không đăng nhập được. Ghi gì?
- passed, PR đã qua smoke test
- failed, tính năng không dùng được
+ blocked, kèm lỗi, báo mentor
! Failed chỉ khi đã chạy và sai (`arch:verification.md:137-140`).

? Mentor bận. Lấy dữ liệu nghiệm thu FarmGate thế nào?
- Xin dump production nạp vào local
+ Nhờ mentor seed-foundation hoặc dev slot
- Tự nhập vài khách thật từ trí nhớ
! FarmGate dùng `seed-foundation` (`services/farmgate/Makefile:535`).

? "Bấm Duyệt thì hợp đồng sang bước tiếp." Bằng chứng nào đủ?
- Ảnh thông báo "Thành công"
- Nút Duyệt biến mất
+ Mở lại thấy hợp đồng ở bước tiếp
! Ghi rồi đọc lại (`plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md:30-36`).

? Mọi kịch bản passed, AM vẫn mở Excel. Ghi giá trị gì?
+ Đúng spec, việc AM chưa xong
- Đạt, mọi tiêu chí đã passed
- Không ghi, việc của người dùng
! Khoảng cách đó là đầu vào cho ticket sau.
```

## Đọc thêm

- `plugins:plugins/techcoop-workflow/skills/smoke-test/SKILL.md`: mục Hand off và Report.
- `arch:verification.md`: các mức bằng chứng, bốn kết quả.
- `integration/e2e/README.md`: user seed của stack e2e.
