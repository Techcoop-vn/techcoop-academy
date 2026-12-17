---
id: pm-job-approach-details
title: "Job → Approach → Details ở độ sâu Product"
level: practice
kind: concept
minutes: 10
roles: [pm]
prereq: [cp-khung, ref-role-screen-atlas]
summary: Ba chặng căn chỉnh của TechCoop trước khi làm một thay đổi, chốt theo thứ tự, và Product trả lời mỗi chặng tới đâu: ai cần gì, sửa nguyên nhân hay vá triệu chứng, hệ thống, màn hình, báo cáo và người đọc nào đổi.
owner_team: platform
verified: 2026-12-02
goals:
  - Nói được ba chặng Job, Approach, Details và vì sao phải chốt theo thứ tự
  - Viết phần Job của một ticket có người cần, cách làm hôm nay, kết quả quan sát được và ngoài phạm vi
  - Với một đề xuất, phân biệt sửa nguyên nhân với vá triệu chứng và tìm năng lực đã có
  - Liệt kê Details ở độ sâu Product: hệ thống sở hữu, màn hình, báo cáo, người đọc
sources:
  - arch:verification.md
  - arch:system-map.md
  - plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md
  - plugins:plugins/techcoop-workflow/skills/pr-readiness/SKILL.md
---

## Khởi động

```reveal
title: 1. "Chủ dữ liệu" là gì?
Hệ thống giữ bản gốc và quyết luật trên dữ liệu đó, ví dụ đơn xuất khẩu thuộc FarmGate (`arch:system-map.md:44`).
```

```reveal
title: 2. Atlas vai trò × màn hình giúp gì khi viết ticket?
Đổi một màn hình kéo theo mọi vai mở nó: đó là danh sách người đọc trong Details.
```

## Hiểu

Mọi thay đổi không tầm thường đi qua ba chặng, **theo thứ tự**; bàn chi tiết khi Job hay Approach chưa chốt là phí công (`arch:verification.md:23-25`).

```seq
title: Ba chặng, chốt lần lượt
actors: pm=Product | rv=Reviewer | dev=Kỹ sư
pm -> rv: Job: ai cần gì, hôm nay làm sao @ arch:verification.md:27-28 :: Kết quả quan sát được, ngoài phạm vi, thống nhất ở đâu.
rv --> pm: Job đã chốt
pm -> rv: Approach: sửa gốc hay vá ngọn @ arch:verification.md:29-32 :: Năng lực có sẵn, phương án đơn giản hơn, kích cỡ.
rv --> pm: Approach đã chốt
pm -> dev: Details ở độ sâu Product @ arch:verification.md:33-35 :: Hệ thống sở hữu, màn hình, báo cáo, người đọc, phát hành.
dev -> rv: PR nói khớp hay lệch kế hoạch @ arch:verification.md:37-40
note pm, rv: Lệch Job hay Approach thì mở lại phần lệch
```

```tree
title: Khi nào cần căn chỉnh (arch:verification.md:11-23)
Thay đổi | không chắc thì cũng cần
  Trên 500 dòng không phải test | luôn cần
  Dưới 500 dòng | tầm thường chỉ khi đủ mọi điều dưới
    Nhỏ, đảo ngược được
    Chỉ đọc hoặc chỉ giao diện
    Không chạm contract, tiền, quyền, migration, file, gọi model
```

| Chặng (`arch:verification.md:27-35`) | Product trả lời tới đâu |
|---|---|
| Job | Trả lời hết |
| Approach | Màn hình, quy trình có sẵn; cách không cần code |
| Details | Sở hữu, màn hình, báo cáo, người đọc, cờ; contract, bảo mật để kỹ sư |

| Luật | Nguồn |
|---|---|
| PR kèm link mở được: Plane, issue, thread | `arch:verification.md:44-48` |
| Link cần đăng nhập riêng không tính | `plugins:plugins/techcoop-workflow/skills/pr-readiness/SKILL.md:61` |
| "Làm đi" chốt Job, không chốt cách làm | `plugins:plugins/techcoop-workflow/skills/design-loop/SKILL.md:20` |
| Lựa chọn có hệ quả: hỏi người chịu trách nhiệm một lần | `design-loop/SKILL.md:24` |

### Ví dụ đã giải

FarmNet không trả lời thì thẻ "chờ duyệt" của FarmHub trả rỗng thay vì báo lỗi (`services/farmhub/internal/modules/order/agreements.go:104-107,124-127`).

| Chặng | Câu trả lời |
|---|---|
| Job | Người duyệt cần phân biệt "không có gì" với "không tải được" |
| Ngoài phạm vi | Sửa độ ổn định FarmNet |
| Approach | BFF trả lỗi rõ; còn nút duyệt Slack (`services/farmhub/internal/modules/notifier/agreement_usecase.go:42-44`) |
| Details | Dữ liệu thuộc FarmNet; thẻ trên Bảng điều khiển; người đọc: mọi người duyệt |

## Làm

Trong project Plane mentor chỉ, chọn ba item Done: một tính năng, một sửa lỗi, một mô tả mỏng nhất. Viết lại theo ba chặng, thay tên và số thật bằng vai và số minh hoạ.

```check
title: Mỗi bản viết lại
- [ ] Job: người cần, hôm nay, kết quả quan sát được
- [ ] Job có một dòng ngoài phạm vi
- [ ] Approach: gốc hay ngọn, vì sao
- [ ] Approach nêu một năng lực có sẵn
- [ ] Details: hệ thống sở hữu :: Dò ở arch:system-map.md
- [ ] Details: màn hình, báo cáo, người đọc :: Dò ở atlas vai trò × màn hình
- [ ] Ghi chỗ bản gốc thiếu và hệ quả
```

## Kiểm tra

```quiz
? Reviewer bàn tên cột khi chưa chốt người dùng cần bảng. Làm gì?
+ Dừng, chốt Job rồi tới Approach
- Chốt tên cột trước vì nhanh nhất
- Bàn cả ba chặng cùng lúc
! Chốt từng chặng theo thứ tự (`arch:verification.md:23-25`).

? Câu nào là một Job đúng nghĩa?
- Thêm cột "ngày duyệt" vào danh sách VPM
+ Người duyệt cần thấy VPM chờ quá hai ngày
- Cải thiện trải nghiệm duyệt VPM
! Câu đầu là giải pháp, câu cuối không kiểm được.

? 120 dòng, chỉ đổi cách tính hạn mức hiển thị. Cần căn chỉnh?
- Không, dưới ngưỡng 500 dòng
- Không, chỉ đổi phần hiển thị
+ Có, vì chạm tới tiền
! Chạm tiền thì không tầm thường (`arch:verification.md:15-21`).

? Phần nào của Details thường là việc Product?
- Contract gRPC nào đổi, ai gọi
+ Màn hình, báo cáo, vai người đọc
- Nguyên tắc kiến trúc bị lệch
! Contract và nguyên tắc là phần kỹ sư.
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `arch:verification.md` | Căn chỉnh trước code |
| `arch:system-map.md` | Chủ dữ liệu khi điền Details |
