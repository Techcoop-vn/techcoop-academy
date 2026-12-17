---
id: names-entities-systems
title: Tên công ty, tên hệ thống, tên chương trình
level: theory
kind: reference
minutes: 6
roles: [all]
prereq: [cp-mong]
summary: Gắn tên thật vào cây ba hộp của bài xuất khẩu, tách nghĩa những tên dùng cho nhiều thứ, và tra mã chương trình, dòng kinh doanh, hạng khách.
owner_team: people-platform
verified: 2026-11-26
goals:
  - Gắn đúng tên làm việc và mã trong FarmGate ERP (farmgatevn, farmnetvn, farmgatesg) vào ba hộp pháp nhân, kèm đồng tiền ghi sổ
  - Nhận ra một câu đang dùng FarmNet, FarmGate, anchor, hub hay CTV theo nghĩa nào
  - Phân biệt chương trình (A100, B100, S100, TP10), dòng kinh doanh (BL1–BL4) và hạng khách (tier)
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/group-legal-entities.md
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md
  - services/farmgate/salefarmgate/farmdigital_base/legal_entities.py
  - dwh:docs/glossary.md
---

Gặp tên lạ thì mở lại bài này.

## Khởi động

```reveal
title: Cây ba hộp bài xuất khẩu: hộp nào, sổ đồng tiền gì?
Thương mại nội địa VN (VND), xuất khẩu VN (VND), Singapore (USD); xem [Xuất khẩu khác bán trong nước ở bốn chỗ](#l-export-basics-story).
```

```reveal
title: Cộng doanh thu sổ USD với hai sổ VND. Sai đâu?
Chưa quy đổi; muốn một tổng thì quy về một đồng tiền theo tỷ giá nói rõ.
```

## Hiểu

### Cây pháp nhân, giờ có tên

| Từ | Nghĩa |
|---|---|
| Pháp nhân | Công ty đăng ký; ký hợp đồng, xuất hoá đơn |
| Tên làm việc | TechCoop, FarmGate, FarmNet, FDA; không thay tên pháp lý |

```tree
title: Nhóm công ty TechCoop
TechCoop Singapore | công ty mẹ, TECHCOOP INVESTMENT & TECHNOLOGY PTE. LTD.
  TechCoop Vietnam | công ty cổ phần, CÔNG TY CỔ PHẦN HỢP TÁC ĐẦU TƯ & CÔNG NGHỆ TECHCOOP
    FarmGate Vietnam | CÔNG TY TNHH FARMGATE, hộp "công ty xuất khẩu VN"
    FarmNet Vietnam | CÔNG TY TNHH FARMNET, hộp "công ty thương mại nội địa VN"
      FDA | CÔNG TY TNHH FARMNET DIGITAL ADVISORY, dịch vụ tư vấn 3S
  FarmGate Singapore | FARMGATE PTE. LTD., hộp "công ty Singapore"
```

> [!rule] Bốn công ty VN chung địa chỉ nhưng là bốn pháp nhân: đứng tên công ty nào thì chọn đúng công ty đó (`group-legal-entities.md` dòng 44-46).

| Nguồn | |
|---|---|
| Từ, tên làm việc | `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/group-legal-entities.md:3-6` |
| Cây | `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/group-legal-entities.md:10-21` |

### Ba hộp trong FarmGate ERP

| Hộp ở bài xuất khẩu | Tên làm việc | Mã | Sổ |
|---|---|---|---|
| Công ty xuất khẩu VN | FarmGate Vietnam | `farmgatevn` | VND |
| Thương mại nội địa VN | FarmNet Vietnam | `farmnetvn` | VND |
| Công ty Singapore | FarmGate Singapore | `farmgatesg` | USD |
| Không ghi sổ ở đây | TechCoop Vietnam, TechCoop Singapore, FDA | | |

| Bằng chứng | Nguồn |
|---|---|
| Ba mã công ty | `services/farmgate/salefarmgate/farmdigital_base/legal_entities.py:3` |
| USD chỉ cho `farmgatesg` | `services/farmgate/salefarmgate/farmdigital_farmgate_api/features/crm/exchange.py:7-8` |
| Tổng ba sổ phải quy đổi, nói rõ tỷ giá | `dwh:docs/glossary.md`, mục Margin and profit |

### Một tên, nhiều nghĩa

Gặp tên này, hỏi "nghĩa nào?".

| Tên | Các nghĩa | Đọc cho đúng |
|---|---|---|
| FarmNet, FN | Công ty FarmNet Vietnam; ERP nội địa | "FarmNet ký": công ty; "đơn trong FarmNet": hệ thống |
| FarmGate, FG | Hai công ty; ERP xuất khẩu; web app; thương hiệu | "Đăng nhập", "màn hình": hệ thống, web app |
| anchor | Khách có hoặc có thể có hạn mức; tên cũ TechCoop Connect; đối tác chính | Code (`anchor-server`, `connect-app:README.md`): app; báo cáo vay: khách |
| hub | Điểm vật lý; bàn như `EXIM COFFEE`; tiền tố `hub_` Data Vault | Có toạ độ: điểm; có EXIM: bàn; `hub_*`: bảng khoá |
| CTV | Cộng tác viên bán (không phải AM); người kiểm QC trên Cerify | Báo cáo QC: người kiểm; chương trình bán: người bán |
| PG, P&G | Khối Politics and Government: khu vực công | Không phải Procter & Gamble; khối cạnh R1–R4 |
| 4C | Điều, cà phê, sắn, dừa | cashew, coffee, cassava, coconut |

| Tên | Nguồn |
|---|---|
| FarmNet, FarmGate | `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md:9-25` |
| anchor | `dwh:docs/glossary.md` mục anchor, `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md:124-128` |
| hub | `dwh:docs/glossary.md` mục hub, `frappe:techcoop_frappe/techcoop_hub_spoke/doctype/techcoop_hub_spoke/techcoop_hub_spoke.json` |
| CTV | `dwh:docs/glossary.md` mục ctv, `services/cerify/internal/modules/qcportal/domain/report/qc_report_catalogue_f05.go:41` |
| PG | `dwh:docs/glossary.md` mục pg, `services/farmhub/internal/modules/auth/domain/rbac.go:169` |
| 4C | `dwh:docs/glossary.md` mục 4c, `dwh:models/l4_data_report/15_farmgate_crm/v_sale_farmgate_crm_4c.sql:9` |

> [!trap] "tc-services là hub": mọi sản phẩm gọi vào nó, không phải điểm hay bàn.

### Chương trình, dòng kinh doanh, hạng khách

| Loại | Mã | Nghĩa |
|---|---|---|
| Chương trình phát triển | A100 | 100 đối tác cung ứng ở ASEAN |
| | B100 | Người mua chiến lược toàn cầu, nhiều mùa |
| | S100 | Đối tác bán giới thiệu đơn quốc tế; tính cả AM, CTV |
| | TP10 | Điểm giao thương cửa khẩu; 10 là mục tiêu, không danh sách cố định |
| Dòng kinh doanh | BL1 | Thương mại nội địa (FarmNet) |
| | BL2 | Xuất nhập khẩu (FarmGate) |
| | BL3 | Gia công OEM theo quy cách duyệt |
| | BL4 | Dữ liệu, rủi ro, QC, truy xuất, tư vấn |
| Hạng khách (tier) | VIP+, VIP, PRO, STANDARD, STARTER | Tính từ doanh thu năm (hạng cao thêm số năm) |
| | A100 | Cao nhất: từ 1.000 tỷ VND, từ 10 năm hoạt động |
| | B100, VIP MANUFACTURING | Chỉ gán tay, không bao giờ tự sinh |
| | Chưa xếp hạng | Dưới ngưỡng hoặc chưa có dữ liệu; không phải STARTER |

| Nguồn | |
|---|---|
| Chương trình, dòng kinh doanh | `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md:101-123` |
| TP10 | `dwh:docs/glossary.md`, mục tp10 |
| Hạng | `services/tc-services/internal/scoring/domain/tier.go:3-22`, bậc thang `tier.go:100-109` |

> [!trap] A100 vừa là chương trình, hạng khách, vừa là khối cạnh R1–R4
> "Bao nhiêu khách A100" phải nói rõ hạng hay khối (`dwh:docs/glossary.md`, mục Programme vs tier). S100 không phải hạng; trường "Sales partner (S100)" chỉ nhận một cá nhân (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:234`).

## Làm

```reveal
title: 1. "Anchor này đã KYC nhưng chưa có hạn mức."
Nghĩa khách trong báo cáo cho vay: đã kiểm danh tính, chưa có hạn mức duyệt.
```

```reveal
title: 2. "Thêm một hub ở Lạng Sơn, gắn với khách đầu mối."
Điểm vật lý trong mạng hub và spoke, hồ sơ ở Frappe.
```

```reveal
title: 3. "Lỗi ở anchor-server, AnchorApp không hiện dư nợ."
Nghĩa app: backend TechCoop Connect, AnchorApp là tên cũ; với người dùng gọi TechCoop Connect.
```

## Kiểm tra

```quiz
? FarmGate ERP ghi sổ cho công ty nào?
- FarmGate VN, FarmGate Singapore, TechCoop VN
+ FarmGate VN, FarmNet VN, FarmGate Singapore
- Cả sáu công ty, mỗi công ty một mã
! Ba mã ở `services/farmgate/salefarmgate/farmdigital_base/legal_entities.py:3`.

? Cột "Cộng tác viên" trong báo cáo QC Cerify là ai?
- Người bán tự do thuộc S100
- AM được giao thêm việc kiểm hàng
+ Người đã kiểm hàng ca đó
! CTV trong QC là người kiểm (`services/cerify/internal/modules/qcportal/domain/report/qc_report_catalogue_f05.go:41`).

? Khách được ghi hạng B100 nghĩa là gì?
- Bộ phân hạng tính từ doanh thu năm
+ Có người gán tay hạng này
- Là một trong 100 nhà cung cấp ASEAN
! B100 chỉ gán tay (`services/tc-services/internal/scoring/domain/tier.go:3-6`).

? Khách không có dữ liệu chấm điểm thì hạng gì?
- STARTER, thấp nhất trên bậc thang
- STANDARD, mặc định khi mới tạo
+ Chưa xếp hạng, không thuộc bậc nào
! Gộp vào STARTER làm sai báo cáo theo hạng (`services/tc-services/internal/scoring/domain/tier.go:100-109`).
```

## Đọc thêm

- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/techcoop-glossary-and-acronyms.md`: tra chữ viết tắt lạ.
- `dwh:docs/glossary.md`: vì sao cùng tên ra hai con số.
- `frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/group-legal-entities.md`: chọn đúng công ty trên giấy tờ.
