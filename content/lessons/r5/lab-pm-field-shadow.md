---
id: lab-pm-field-shadow
title: "Đi theo người dùng thật: ba buổi quan sát"
level: practice
kind: lab
minutes: 120
roles: [pm]
prereq: [ref-role-screen-atlas]
summary: Rải trong tuần 3 đến 6. Ngồi cạnh một AM trên FarmHub, một Credit Ops duyệt trên FarmNet, và một nhân viên Exim trên FarmGate hoặc một QC check-in. Mỗi buổi ghi ba việc, cách làm tạm hôm nay và màn hình dùng, không ghi dữ liệu khách. Ghi chép là đầu vào của bài viết ticket.
owner_team: people-platform
verified: 2026-12-02
goals:
  - Ghi được ba việc (job) của một người dùng bằng câu "khi..., tôi cần..., để..."
  - Phân biệt việc người dùng muốn xong với màn hình họ đang bấm
  - Chỉ ra ít nhất một cách làm tạm (ngoài hệ thống) và đo được nó tốn gì
  - Nộp ghi chép không chứa tên khách, số tiền thật, ảnh màn hình có dữ liệu
sources:
  - services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts
  - services/farmnet/src/agreement/models/agreement.py
  - services/farmgate/PRODUCT.md
  - arch:verification.md
---

## Khởi động

```reveal
title: 1. Thanh bên FarmHub của AM có trang nào?
Do vai quyết, backend trả khoá nào mở cho vai nào (`services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts:17-29`); họ mở trang nào trước mới là dữ liệu.
```

```reveal
title: 2. Credit Ops "duyệt" hợp đồng khung ở đâu?
Odoo FarmNet, bản ghi nằm ở đó (`services/farmnet/src/agreement/models/agreement.py:950`).
```

## Hiểu

Không kiểm phần mềm: xem người ta cố làm xong việc gì, hệ thống giúp hay cản ở đâu.

```map
focus: am, farmhub-web, ops, odoo-ui, employee, farmgate-web, cerify-user, qc-app
caption: AM, Credit Ops, Exim hoặc QC, mỗi người một hệ thống
```

```facts
title: Mentor xếp người và giờ
3 :: buổi, ba người, ba hệ thống
30–45 phút :: mỗi buổi
Tuần 3–6 :: rải ra, không dồn một ngày
```

| Buổi | Đi theo ai | Nhìn gì |
|---|---|---|
| 1 | AM, sáng mở FarmHub | Khách cần gọi, khoản sắp tới hạn |
| 2 | Credit Ops, có đơn chờ kiểm | Kiểm gì trước khi bấm |
| 3 | Exim, hoặc QC check-in | Nhập hai lần, phải hỏi ai |

| Khái niệm | Ghi đúng | Ghi sai |
|---|---|---|
| Việc (job) | "Đầu tuần cần biết khách sắp quá hạn" | "Cần nút lọc trên Collections" |
| Cách làm tạm | "Chép sang Excel, tô màu theo ngày" | "Hệ thống thiếu tính năng" |
| Màn hình, quyết định | "Collections, cột ngày đến hạn, gọi Zalo" | "Dùng FarmHub" |

| Liên hệ | Bằng chứng |
|---|---|
| Câu Job là nửa đầu Job trong thiết kế; [viết ticket](#l-lab-pm-ticket) dùng lại | `arch:verification.md:27-28` |
| Không tên khách, số tiền thật, điện thoại; không chụp màn hình | `arch:verification.md:125-126` |

> [!trap] "Thêm cho em một cột" là giải pháp; hỏi tiếp "Có cột đó thì anh chị làm gì khác?"

## Làm

```lab
title: Ba buổi quan sát
env: Mentor đã xếp ba người và giờ; có bản mẫu ghi chép bên dưới; không mang laptop mở màn hình hệ thống vào buổi
1. Trước mỗi buổi, đọc dòng của vai đó trong atlas, viết ba việc bạn đoán họ làm
= Ba câu đoán, để sau buổi so với thực tế
2. Buổi 1: ngồi cạnh AM lúc mở FarmHub buổi sáng; ghi theo bản mẫu, không dữ liệu khách
= Ba việc, ít nhất một cách làm tạm, danh sách trang FarmHub họ mở theo thứ tự
? AM bận gọi khách: hỏi lại trong 10 phút cuối buổi.
3. Buổi 2: ngồi cạnh Credit Ops khi có hợp đồng hoặc đơn chờ kiểm trên FarmNet
= Ba việc; những thứ họ kiểm trước khi bấm; màn hình hoặc file ngoài Odoo họ mở
4. Buổi 3: Exim trên FarmGate, hoặc QC check-in trên qc-app (mentor chọn)
= Ba việc; chỗ phải nhập lại hoặc hỏi người khác; họ đang dùng giao diện nào của FarmGate
5. Trong 24 giờ sau mỗi buổi, so câu đoán với việc thật, ghi "tôi đã đoán sai ở đâu"
= Một dòng cho mỗi buổi
6. Rà theo checklist riêng tư bên dưới rồi gửi mentor
= Mentor xác nhận không còn dữ liệu khách; ghi chép sẵn sàng cho bài viết ticket
```

### Bản mẫu ghi chép

| Mục | Ghi |
|---|---|
| Vai, ngày, thời lượng | AM vùng, thứ Ba, 40 phút |
| Việc 1, 2, 3 | "Khi..., tôi cần..., để..." |
| Cách làm tạm | Ở đâu, mất bao lâu |
| Màn hình theo thứ tự | Trang, nút, con số họ nhìn |
| Chỗ dừng lại | Chờ, hỏi ai, mở thêm gì |

### Bài tập: tách việc khỏi giải pháp

| # | Câu đã ghi: việc hay giải pháp? |
|---|---|
| 1 | "Cho em xuất danh sách khoản sắp đến hạn ra Excel." |
| 2 | "Đầu tuần em cần biết khách nào sắp quá hạn để gọi trước khi quá." |
| 3 | "Em phải hỏi kế toán qua Zalo xem khách đã chuyển tiền chưa." |
| 4 | "Thêm cho chị một nút duyệt nhanh trên điện thoại." |

```reveal
title: Xem đáp án
| Câu | Loại | Hỏi tiếp |
|---|---|---|
| 1 | Giải pháp | "Có file thì làm gì với nó?" |
| 2 | Việc | |
| 3 | Cách làm tạm | Gợi việc: biết tiền đã về chưa |
| 4 | Giải pháp | "Không ở máy thì sao?" |
```

```check
title: Trước khi gửi ghi chép
- [ ] Không tên, mã số thuế, điện thoại, số tiền thật, ảnh màn hình
- [ ] Mỗi buổi ba câu "Khi..., tôi cần..., để..."
- [ ] Mỗi buổi ít nhất một cách làm tạm
- [ ] Giải pháp người dùng xin ghi riêng
```

## Kiểm tra

```quiz
? AM: "Cần thêm cột ngày đến hạn." Ghi gì vào Việc?
- Thêm cột ngày đến hạn
+ Câu hỏi tiếp và câu trả lời
- Không ghi, việc của dev
! Cột là giải pháp; hỏi tiếp để có việc.

? Credit Ops mở Excel cạnh Odoo trước khi bấm. Đó là gì?
+ Cách làm tạm; ghi họ tra gì
- Lỗi hệ thống, báo đội FarmNet
- Thói quen cá nhân
! Hệ thống thiếu thông tin cho quyết định đó.

? Muốn chụp màn hình Collections để nhớ bố cục?
- Chụp rồi làm mờ tên khách
- Chụp khi người dùng đồng ý
+ Không chụp; vẽ phác bằng tay
! Làm mờ sau vẫn là đã mang dữ liệu ra.

? Ba người đều hỏi nhau qua Zalo ở một bước?
- Viết ngay ticket thông báo Zalo
+ Ghi thành việc chung, làm nỗi đau
- Hỏi họ có muốn tích hợp Zalo
! Cách giải quyết chọn ở bước Approach.
```

## Đọc thêm

- `arch:verification.md`: mục Triage and alignment, định nghĩa Job.
- `services/farmgate/PRODUCT.md`: FarmGate v2 thay phần nào của Odoo.
- `services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts`: khoá trang FarmHub.
