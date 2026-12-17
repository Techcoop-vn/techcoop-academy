---
id: pm-product-analytics
title: "Đo sản phẩm: PostHog, phễu hành trình, cờ phát hành"
level: practice
kind: concept
minutes: 10
roles: [pm, frontend, qa]
prereq: [prod-farmgate]
summary: Dashboard PostHog được giữ như code trong repo, phễu hành trình FarmGate đi theo một chứng từ qua nhiều người, cờ page-<page> và app-v2 quyết ai thấy trang mới, và cách biến một bước chậm thành một ticket có tín hiệu thành công.
owner_team: farmgate
verified: 2026-12-02
goals:
  - Tìm được file dashboard PostHog của một service và nói nó được áp lên PostHog thế nào
  - Đọc một phễu hành trình FarmGate, chỉ ra bước rơi nhiều nhất và bước chậm nhất
  - Phân biệt cờ page-<page> với cờ app-v2 và nói người dùng thấy gì khi cờ tắt
  - Viết tiêu chí chấp nhận có tín hiệu thành công và cờ phát hành
sources:
  - docs/observability-posthog.md
  - services/farmgate/observability/posthog.dashboards.production.json
  - services/farmgate/README.md
  - services/farmgate/frontend/README.md
  - services/farmgate/frontend/src/lib/feature-flags/flags.ts
---

## Khởi động

```reveal
title: 1. FarmGate có hai giao diện cho nhân viên nào?
Odoo cổ điển (v1, `/web`) và web app mới (v2, `/v2`), mỗi bên gửi dữ liệu đo riêng (`arch:system-map.md:18`).
```

```reveal
title: 2. VPM đi qua những ai trước khi tiền ra?
Người tạo, kiểm tra, xem lại, duyệt, rồi bước chi, thường mỗi bước một người: phễu đi theo chứng từ, không theo người.
```

## Hiểu

```layers
title: Từ một cú bấm tới một quyết định sản phẩm
Người dùng :: Bấm nút trên FarmGate ~ v1 hoặc v2
Sự kiện :: fg_button_clicked, fg_record_created ~ v1 | frontend_action, frontend_form ~ v2
PostHog :: Insight, phễu ~ chỉ env = prod
Repo :: posthog.dashboards.production.json ~ review cùng code
Product :: Bước chậm thành ticket ~ tín hiệu + cờ
```

### 1. Dashboard như code

| Luật | Nguồn |
|---|---|
| File `services/<service>/observability/posthog.dashboards.production.json`, review cùng PR | `docs/observability-posthog.md:3-5` |
| Merge không đẩy lên PostHog: người có quyền áp tay | `docs/observability-posthog.md:5-6,56-67` |
| Revert Git không đổi PostHog; rollback là áp lại file | `docs/observability-posthog.md:75-76` |
| FarmGate project riêng, lọc `env = prod`; FarmNet, FarmLink chung project | `docs/observability-posthog.md:11-14` |

> [!trap] Merge xong PostHog vẫn hiện phễu cũ là bình thường; ghi bước áp vào tiêu chí chấp nhận.

### 2. Phễu hành trình theo chứng từ

| Nhóm dashboard FarmGate (`services/farmgate/observability/posthog.dashboards.production.json:6,365,769,1591,2488,4516,5883`) | Gồm |
|---|---|
| Thói quen dùng v1 | Most used screens, Rage clicks |
| Bốn hành trình | Đơn bán tới đơn mua, VPM, giao hàng, hoá đơn tới phiếu thu |
| v2 | Usage and Performance |

```tree
title: Phễu "VPM approval chain"
VPM approval chain | theo chứng từ, cửa sổ 60 ngày, nhìn 90 ngày
  Created | VPM được tạo
    To check | sang kiểm tra
      To review | sang xem lại
        To approve | sang duyệt
          Approved | nút duyệt
            Disbursed | xác nhận chi qua wizard
```

| Insight | Loại "chậm" |
|---|---|
| Time from VPM created to approved (`posthog.dashboards.production.json:2739`) | Giữa các bước: chờ người |
| Step speed: vendor payments | Trong một bước: hiệu năng |
| VPMs approved vs sent back | Duyệt hay bị trả |

| Dữ liệu đo | Nguồn |
|---|---|
| Khoá chứng từ: mã băm model và id, giống nhau dù ai thao tác | `services/farmgate/README.md:1939-1947` |
| Không chứa id trong URL, thông điệp lỗi, ô nhập replay | `services/farmgate/README.md:1931-1936` |

### 3. Cờ phát hành

| Cờ | Khi tắt, lỗi, quá 3 giây |
|---|---|
| `page-<page>`, ví dụ `page-products` (`services/farmgate/frontend/src/lib/feature-flags/flags.ts:6-11`) | Biến khỏi thanh bên, "Page not available" (`services/farmgate/frontend/README.md:360-364,383`) |
| `app-v2`, cả app v2 pilot (`flags.ts:3-4`) | "FarmGate v2 is under construction"; API không bị chặn |

| Luật cờ (`frontend/README.md:380-382,392-396`) |
|---|
| Một project cho dev, preprod, prod: điều kiện có `fg_env` |
| `app-v2` bật cho `account_manager`, `risk_compliance`, `it_admin` |
| Tạo cờ trước khi deploy, không thì user prod bị chặn |
| Chỉ một người được giao bật tắt cờ prod |

| Tiêu chí chấp nhận nêu | Gồm |
|---|---|
| Tín hiệu thành công | Insight có tên, hoặc chỉ số `dwh:docs/metrics.md` |
| Cờ phát hành | Tên, ai thấy trước, khi nào gỡ |

## Làm

### Bài 1: đọc phễu VPM

Số minh hoạ, không phải số thật:

| Bước | Chứng từ | Trung vị từ bước trước |
|---|---|---|
| Created | 200 | |
| To check | 190 | 2 giờ |
| To review | 184 | 5 giờ |
| To approve | 180 | 6 giờ |
| Approved | 150 | 3 ngày |
| Disbursed | 146 | 4 giờ |

Bước nào rơi nhiều nhất, chậm nhất? Mở thêm insight nào trước khi viết ticket?

```reveal
title: Xem đáp án
To approve → Approved: rơi 30, khoảng 17%, trung vị 3 ngày; mở thêm "VPMs approved vs sent back" và "Step speed: vendor payments".
```

### Bài 2: từ bước chậm thành ticket

```check
title: Ticket từ một phễu
- [ ] Nêu insight và khoảng thời gian đã xem
- [ ] Chậm giữa bước hay trong bước
- [ ] Loại trừ nguyên nhân khác bằng insight thứ hai
- [ ] Tín hiệu thành công có số đích :: Ví dụ trung vị dưới 1 ngày
- [ ] Đổi màn hình v2: tên cờ page-<page>, ai thấy trước
- [ ] Insight mới: đổi dashboard cùng PR, ghi bước áp
```

## Kiểm tra

```quiz
? Insight mới merge sáng nay, chiều chưa thấy trên PostHog. Vì sao?
- CI chưa chạy xong lane đồng bộ
+ Dashboard áp bằng tay, merge không tự áp
- PostHog làm mới mỗi ngày lúc nửa đêm
! Xem `docs/observability-posthog.md:5-6`.

? Phễu VPM đếm 200 ở bước Created. 200 là gì?
- Số nhân viên đã tạo VPM
- Số lần bấm nút, kể cả lỗi
+ Số VPM, theo khoá chứng từ
! Chỉ tính `fg_outcome = ok` (`services/farmgate/observability/posthog.dashboards.production.json:2714`).

? Cờ `page-products` quá 3 giây chưa tải. Người dùng thấy gì?
- Trang hiện tạm rồi ẩn đi
+ Không có trên thanh bên
- Cả app v2 sang trang đang xây
! Cờ lỗi hoặc quá 3 giây tính là tắt (`services/farmgate/frontend/README.md:383`).

? VPM chờ người duyệt bao lâu: insight nào?
- Step speed: vendor payments
- Most used buttons
+ Time from VPM created to approved
! Step speed đo chậm trong bước (`posthog.dashboards.production.json:2739`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `docs/observability-posthog.md` | Áp và rollback dashboard |
| `services/farmgate/frontend/README.md` | Feature flags, telemetry v2 |
