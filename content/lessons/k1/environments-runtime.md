---
id: environments-runtime
title: Môi trường và nơi hệ thống chạy
level: theory
kind: concept
minutes: 6
roles: [all]
prereq: [system-map]
summary: Local, dev, demo, preprod, production; mỗi môi trường có dữ liệu gì và bạn được làm gì ở đó; hệ thống chạy trên Azure qua Dokploy, Groot trên AWS, Frappe trên Frappe Cloud; cùng một code chạy khác nhau vì cờ.
owner_team: farmgate
verified: 2026-11-26
goals:
  - Xếp được một hostname hoặc một việc cần làm vào đúng môi trường
  - Giải thích vì sao preprod có dữ liệu giống production mà không gửi mail hay cho đăng nhập như production
  - Nhận ra một khác biệt hành vi giữa local và production có thể do cờ, trước khi kết luận là lỗi
sources:
  - infra:docs/cloud-setup.md
  - arch:system-map.md
  - docs/odoo-preprod-restore-safety.md
  - tc-api:Jenkinsfile.dev-deploy
---

## Khởi động

```reveal
title: Ba sản phẩm nào chạy trên Odoo 16?
FarmNet, FarmLink, FarmGate. Xem [Bản đồ hệ thống](#l-system-map).
```

```reveal
title: Ai được đọc thẳng database hệ thống khác?
Chỉ tc-services (database FarmGate, chỉ đọc), cộng warehouse đọc để báo cáo.
```

## Hiểu

> [!tip] Product bỏ qua mục "Nơi hệ thống chạy".

### Bốn tầng môi trường

```layers
title: Càng lên cao, dữ liệu càng thật, càng ít được thử
Local :: Máy bạn ~ slot cổng riêng | e2e stack ~ make e2e-up
Dev :: Slot dev1, dev2, dev3 ~ mỗi người một slot | Demo ~ trình diễn, đào tạo
Preprod :: Gần production ~ đã làm sạch
Production :: Người dùng thật ~ chỉ xem, không thử
```

| Môi trường | Dữ liệu | Hostname ví dụ |
|---|---|---|
| Local | Seed, bản sao sạch | `localhost`, cổng theo slot (`scripts/dev-slot-env.sh:43-58`) |
| Dev | Làm mới từ snapshot prod (`tc-api:Jenkinsfile.dev-deploy:12-15`) | `farmhub-dev1.techcoop.dev`, `farmgate-dev2.techcoop.dev` |
| Preprod | FarmGate, FarmLink làm mới hằng tuần (`docs/odoo-preprod-restore-safety.md:123-126`) | `farmhub-preprod.techcoop.vn`, `farmgate-preprod.techcoop.vn` |
| Production | Thật | `farmhub.techcoop.vn`, `sale.farmgate.com.vn`, `dichvu.farmnet.vn` |

| Bẫy hostname | Thật ra | Nguồn |
|---|---|---|
| Đuôi `.dev` là dev | `app.techcoop.dev` là Connect production | `infra:docs/cloud-setup.md:386-388` |
| Tên có `preprod` là preprod | Connect dev dùng `anchor_db_preprod` | `infra:docs/cloud-setup.md:50-54` |
| Hostname nào cũng mở được | Dev, preprod FarmHub cần VPN | `infra:docs/cloud-setup.md:262-298` |

### Preprod: dữ liệu thật, đã tháo ngòi

| Khi chép production sang preprod, slot dev | Nguồn |
|---|---|
| Tắt cron, xoá token, khoá OAuth; môi trường đọc từ `DEPLOYMENT_ENVIRONMENT` | `docs/odoo-preprod-restore-safety.md:7-20` |
| Không mở SMTP; mail bị huỷ | `docs/odoo-preprod-restore-safety.md:72-77` |
| Chứng chỉ, token dev không vào được production | `arch:principles.md:74-75` |
| Rủi ro còn ghi: preprod gọi sang production | `infra:docs/cloud-setup.md:552` |

> [!rule] Production chỉ xem, không thử.

### Nơi hệ thống chạy

| Thứ | Chạy ở đâu | Nguồn |
|---|---|---|
| Ứng dụng production | Máy ảo Azure, panel Dokploy `deploy.techcoop.dev` | `arch:system-map.md:128-134` |
| Ngoài panel | FarmNet, bank, invoices: compose dựng tay | `infra:docs/cloud-setup.md:277-285` |
| Database | `techcoop-db1`, Azure Postgres Flexible Server 17 | `infra:docs/cloud-setup.md:310-312` |
| Extension database | Chỉ POSTGIS, UNACCENT, VECTOR, POSTGRES_FDW, PG_TRGM | `infra:terraform/environments/azure-prod/postgresql.tf:186` |
| Extension trên CI | Superuser: CI xanh, prod hỏng | `tc-api:REVIEW.md:36-46` |
| Secret | Azure Key Vault, không trong code | `arch:principles.md:102-103` |
| Secret trên máy bạn | `make secrets` về `~/.config/tc-api/` | `tc-api:README.md:60-70` |

### Cùng code, khác hành vi vì cờ

| Cờ | Local | Preprod, production | Hệ quả |
|---|---|---|---|
| `FARMNET_DISBURSEMENT_APPLY` | `true` (`services/farmnet/.env.example:65`) | `false` trong file mẫu (`services/farmnet/.env.prod.example:125`) | Chỉ local áp sự kiện giải ngân |
| `farmdigital_crm.order_approval_display_only` | Tuỳ database | Bật trên production (`services/farmgate/README.md:1702-1707`) | Chỉ chấm màu, không chặn (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3246-3259`) |


## Làm

```reveal
title: 1. Thử nút mới FarmGate, có ghi, dữ liệu giống thật. Ở đâu?
Local trên bản sao sạch hoặc slot `farmgate-dev1..3`; preprod phải hỏi trước, production thì không bao giờ.
```

```reveal
title: 2. AM báo FarmHub lỗi. Bạn được làm gì trên production?
Xem log, trace, màn hình; sửa ở local hoặc dev, lên production qua bản phát hành có người duyệt.
```

```reveal
title: 3. Local áp sự kiện giải ngân, production thì không. Lỗi hay cờ?
Có thể là cờ `FARMNET_DISBURSEMENT_APPLY`; trên production trạng thái về FarmNet bằng đường khác.
```

## Kiểm tra

```quiz
? Preprod FarmGate có dữ liệu thật. Sao không gửi mail khách?
- Email khách đã bị xoá
+ Ngoài production không mở SMTP
- Preprod không ra được Internet
! Dữ liệu khách không đổi (`docs/odoo-preprod-restore-safety.md:72-77`).

? Thử xoá trên dữ liệu giống production. Làm ở đâu?
- Preprod, vì là bản sao để thử
+ Bản sao dùng xong bỏ, local hoặc dev
- Production giờ thấp điểm, rồi khôi phục
! Preprod còn gọi sang production (`infra:docs/cloud-setup.md:552`).

? Cùng commit, local và production khác bước duyệt đơn. Làm gì trước?
- Báo lỗi production, code giống phải chạy giống
- Chép database production về debug
+ Đọc cờ duyệt đơn trên hai môi trường
! Production đã bật `order_approval_display_only` (`services/farmgate/README.md:1702-1707`).

? Migration cần btree_gist, CI xanh. Lên production thì sao?
- Chạy bình thường, cùng Postgres 17
+ Hỏng lúc deploy, chỉ cho năm extension
- Dokploy tự cài extension thiếu
! CI chạy superuser nên cài gì cũng được (`tc-api:REVIEW.md:36-46`).
```

## Đọc thêm

- `infra:docs/cloud-setup.md`: môi trường nào ở máy nào.
- `docs/odoo-preprod-restore-safety.md`: preprod tháo ngòi ra sao.
- [Cờ đổi hành vi theo môi trường](#l-config-flags-per-environment): bảng tra các cờ.
