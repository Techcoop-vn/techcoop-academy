---
id: config-flags-per-environment
title: "Cờ đổi hành vi theo môi trường: đọc cờ trước khi debug"
level: practice
kind: reference
minutes: 12
roles: [backend, odoo, frontend, mobile, data, qa, devops]
prereq: [environments-runtime, cp-khung]
summary: Bảng tra các cờ làm cùng một commit chạy khác nhau giữa local, preprod và production. Mỗi cờ có nơi đặt (env, ir.config_parameter, PostHog), mặc định, giá trị đã biết, hành vi đổi gì và cách đọc trên một môi trường.
owner_team: farmgate
verified: 2026-11-26
review_due: 2027-01-31
goals:
  - Với một khác biệt hành vi giữa hai môi trường, kể được các cờ có thể gây ra và nơi đọc từng cờ
  - Giải thích vì sao một database khôi phục từ production làm local chạy như production
  - Đọc giá trị một cờ ir.config_parameter trên FarmGate local và một cờ env qua log khởi động của tc-services
sources:
  - services/farmgate/salefarmgate/farmdigital_crm/models/crm.py
  - services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - services/farmgate/frontend/README.md
  - services/farmnet/src/farmnet_event_bus/constants.py
  - services/farmhub/internal/shared/config/config.go
  - services/tc-services/cmd/server/main.go
  - services/farmgate/scripts/ci-dump-sanitize.sql
---

## Khởi động

```reveal
title: Preprod FarmGate làm mới từ production. Bước làm sạch xoá gì?
Token, API key, phiên, cấu hình mail, key `ir.config_parameter` API/NATS cũ; cờ FarmGate và dữ liệu nghiệp vụ giữ nguyên (`docs/odoo-preprod-restore-safety.md:22-31`).
```

```reveal
title: tc-services đọc database FarmGate thế nào, lỗi thì sao?
Đọc thẳng, chỉ đọc ([Systems check](#l-cp-khung)); kết nối lỗi thì log lỗi, tắt nguồn FarmGate, không sập (`services/tc-services/cmd/server/main.go:294-325`).
```

## Hiểu

**Cờ** bật tắt một hành vi: cùng commit, cờ khác thì chạy khác.

```layers
title: Ba nơi cờ sống
Biến môi trường :: Container của service ~ env compose trên Dokploy, ngoài git | File mẫu trong repo ~ .env.example: mẫu, không phải giá trị chạy
Tham số trong database :: ir.config_parameter của Odoo ~ đi theo database, theo dump | Mặc định trong code ~ khi chưa ai đặt
PostHog :: Feature flag theo người dùng ~ FarmGate web v2 | Luật theo fg_env ~ một project cho ba môi trường
```

| Nơi | Đi theo | Đọc thế nào | Bằng chứng |
|---|---|---|---|
| Biến môi trường | Deploy của service | Local: `~/.config/tc-api/`. Deploy: env Dokploy, hoặc log | `services/farmhub/compose-release.yml:329-341` |
| `ir.config_parameter` | Database Odoo, cả khi chép | `make dbshell` rồi `SELECT key, value FROM ir_config_parameter WHERE key LIKE 'farmdigital%';`; deploy: System Parameters | `services/farmgate/Makefile:431-432`, `services/farmgate/scripts/ci/restore-template.sh:40-44` |
| PostHog | Người dùng và `fg_env` | `GET /v2/runtime-config.json`: key `phc_`, env đúng | `services/farmgate/frontend/README.md:365-372`, `services/farmgate/frontend/README.md:396-397` |

| Dump mang theo cờ production | Chuyện gì | Nguồn |
|---|---|---|
| Đã xảy ra | Dump CI chở `order_risk_pull_enabled`, `order_approval_display_only` đang bật; mọi PR FarmGate đỏ | `services/farmgate/README.md:1703-1708`, `services/farmgate/scripts/ci-dump-sanitize.sql:134-142` |
| CI giờ | Xoá tham số `farmdigital%` người vận hành đặt | `services/farmgate/scripts/ci-dump-sanitize.sql:157-162` |
| Local khôi phục từ dump | Không xoá: chạy như production; đọc cờ trước khi debug | |

### Bảng cờ

"Cần xác minh": repo không cho biết giá trị đang chạy; hỏi người giữ môi trường hoặc đọc theo cột cuối.

**FarmGate, tham số `ir.config_parameter`**

| Cờ | Mặc định | Local | Production | Đổi gì | Đọc |
|---|---|---|---|---|---|
| `farmdigital_crm.order_risk_pull_enabled` | Tắt (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:552-561`) | Tắt trên seed; theo dump. `TC_SERVICES_DISABLED=true` ép tắt | Bật từ 2026-10-01 (`services/farmgate/scripts/ci-dump-sanitize.sql:152-153`); hôm nay cần xác minh | Bật: tc-services chấm rủi ro, lỗi thì chặn (fail closed) (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:18-22`) | SQL hoặc System Parameters |
| `farmdigital_crm.order_approval_display_only` | Tắt | Như trên | Bật từ 2026-10-01; hôm nay cần xác minh | Bật: chỉ hiện màu, tắt cổng duyệt, thắng cờ trên (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3246-3259`) | SQL hoặc System Parameters |
| `farmdigital_buy.enforce_payment_sod` | Tắt (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2365-2376`) | Tắt | Cần xác minh | Bật: tách quyền; `base.group_system` vẫn bỏ qua (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2370-2381`) | SQL hoặc System Parameters |
| `farmdigital_crm.order_approval_enforce` | Chỉ bật khi đúng chuỗi `True` | | Cần xác minh | Chặn ghi khi Contract, Won chưa duyệt (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3270-3276`) | SQL hoặc System Parameters |

| Bẫy chuỗi (`get_param` trả chuỗi) | Vì sao |
|---|---|
| `'0'` trong Python là đúng | `if '0':` sẽ bật; code so với `1, true, yes, on` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2372-2376`) |
| `order_approval_enforce` so đúng `True` | Đặt `true` hay `1` coi như tắt |

**FarmNet, biến môi trường**

| Cờ | Mặc định | Local | Production | Đổi gì | Đọc |
|---|---|---|---|---|---|
| `FARMNET_DISBURSEMENT_APPLY` | Tắt (`services/farmnet/docker-compose.prod.yml:82`) | `true` (`services/farmnet/.env.example:65`) | `false` trong file mẫu (`services/farmnet/.env.prod.example:125`); cần xác minh | Tắt: poller XML-RPC FarmLink 3 phút một lần ghi thay (`services/farmnet/src/farmnet_event_bus/constants.py:16-20`) | Log `disbursement.event.handler: apply disabled` trên SigNoz (`services/farmnet/src/farmnet_event_bus/constants.py:21-24`) |

**FarmHub, biến môi trường**

| Cờ | Mặc định | Local, dev | Production | Đổi gì | Đọc |
|---|---|---|---|---|---|
| `FEATURE_AGREEMENT_SLACK_NOTIFICATION` | `false` (`services/farmhub/internal/shared/config/config.go:455`, `services/farmhub/compose-release.yml:333`) | `true` (`services/farmhub/compose-dev.yml:192`) | Cần xác minh | Bật: gửi Slack khi hợp đồng đổi (`services/farmhub/internal/api/routes.go:456-457`) | Env trên Dokploy |
| `SCHEDULER_CRON_JOBS_ENABLED` (`CronJobsEnabled`) | `true` (`services/farmhub/internal/shared/config/config.go:351`) | `true` | `true` trong compose phát hành (`services/farmhub/compose-release.yml:341`); cần xác minh | `false`: chỉ heartbeat, tắt Daily Collection Process (`services/farmhub/cmd/scheduler/main.go:58-70`, `services/farmhub/README.md:82`) | Log `Starting Daily Collection Process Job` lúc 0h UTC |

**tc-services, biến môi trường**

| Cờ | Mặc định | Local, e2e | Production | Đổi gì | Đọc |
|---|---|---|---|---|---|
| `FARMGATE_DB_*` | Không đặt: nguồn FarmGate tắt (`services/tc-services/.env.example:36-38`) | Không đặt trong e2e | Từ env Dokploy (`services/farmhub/compose-release.yml:104-121`); cần xác minh | Không đặt: không có đơn FarmGate. Thiếu `FARMGATE_DB_NAME`: không khởi động (`services/tc-services/cmd/server/main.go:303-325`) | Log `FarmGate database not configured; FarmGate source disabled` hoặc `FarmGate database connection established (read-only)` |

**FarmGate web v2, PostHog**

| Cờ | Mặc định | Local | Production | Đổi gì | Đọc |
|---|---|---|---|---|---|
| `app-v2` | Tắt nếu thiếu, lỗi, quá 3 giây (`services/farmgate/frontend/README.md:383`) | `bun run dev` và test bật mọi cờ (`services/farmgate/frontend/README.md:400-401`) | Cần xác minh; tạo cờ trước deploy (`services/farmgate/frontend/README.md:396-397`) | Tắt: v2 "under construction"; API không chặn (`services/farmgate/frontend/README.md:388-391`) | PostHog, project FarmGate |
| `page-<page>` (`page-purchase-orders`, `page-products`) | Như trên (`services/farmgate/frontend/src/lib/feature-flags/flags.ts:7-10`) | Như trên | Cần xác minh | Tắt: "Page not available" (`services/farmgate/frontend/README.md:360-362`) | PostHog, project FarmGate |

| Luật PostHog | Nguồn |
|---|---|
| Mỗi luật có điều kiện `fg_env` (`dev`, `preprod`, `prod`) | `services/farmgate/frontend/README.md:380-382` |
| Key không phải `phc_...` hoặc env sai: tắt mọi cờ | `services/farmgate/frontend/README.md:371-372` |

> [!rule] Ghi môi trường và giá trị cờ vào báo cáo lỗi, kịch bản test; thiếu thì người khác không tái hiện được, và hành vi "luôn đúng" trong handbook có thể chỉ đúng khi một cờ bật.

## Làm

Ba triệu chứng thật: đoán cờ và cách kiểm, rồi mở đáp án.

```reveal
title: 1. FarmGate local từ dump: gửi đơn ở bước đàm phán lỗi tc-services. Seed thì không.
`farmdigital_crm.order_risk_pull_enabled` bật trong dump; tắt bằng `TC_SERVICES_DISABLED=true` hoặc đặt `false` như CI (`services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:18-22`, `services/farmgate/salefarmgate/farmdigital_crm/models/order_risk_client.py:552-559`, `services/farmgate/scripts/ci/restore-template.sh:40-44`).
```

```reveal
title: 2. Trên e2e, màn hình đơn của AM không có đơn FarmGate.
`FARMGATE_DB_*` không đặt nên nguồn FarmGate tắt, đúng với e2e (`services/tc-services/cmd/server/main.go:325`).
```

```reveal
title: 3. Production: trạng thái giải ngân trên FarmNet đổi chậm vài phút; local đổi ngay.
`FARMNET_DISBURSEMENT_APPLY` tắt nên poller ghi mỗi 3 phút; không phải lỗi (`services/farmnet/src/farmnet_event_bus/constants.py:16-20`, `services/farmnet/src/farmnet_event_bus/constants.py:21-24`).
```

```check
title: Trước khi kết luận "lỗi chỉ có trên môi trường X"
- [ ] Ghi môi trường, commit, nguồn database
- [ ] Đọc cờ của luồng ở cả hai môi trường
- [ ] Local từ dump: so farmdigital% với seed
- [ ] Ghi giá trị cờ vào ticket
```

## Kiểm tra

```quiz
? Bật cả pull lẫn display_only. Bấm Next ở bước đàm phán?
- Gửi duyệt, chờ chuỗi RBAC
- Bị chặn tới khi tc-services chấm xong
+ Chấm màu, không tạo yêu cầu duyệt
! Chỉ hiển thị tắt cổng duyệt (`services/farmgate/salefarmgate/farmdigital_crm/models/crm.py:3246-3259`).

? Admin đặt enforce_payment_sod = 0. Code hiểu thế nào?
+ Tắt, chỉ nhận 1, true, yes, on
- Bật, vì '0' là truthy
- Lỗi cấu hình, chỉ nhận True
! Code so chuỗi (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2372-2376`).

? Nguồn nào đáng tin cho FARMNET_DISBURSEMENT_APPLY trên prod?
- .env.prod.example
- Mặc định trong docker-compose.prod.yml
+ Env Dokploy, hoặc log apply disabled
! Giá trị chạy nằm ngoài git (`services/farmnet/src/farmnet_event_bus/constants.py:21-24`).

? FarmGate local từ dump. Vì sao khác CI?
- CI dùng bản Odoo mới hơn dump
+ CI xoá tham số farmdigital, local không
- CI tắt hết cron của luồng duyệt
! `services/farmgate/scripts/ci-dump-sanitize.sql:157-162`.

? Sau deploy, v2 chỉ hiện "under construction". Nghi gì trước?
- Build lỗi, nginx trả trang dự phòng
- API FarmGate bị chặn
+ Cờ app-v2 thiếu hoặc lệch fg_env = prod
! Thiếu, lỗi, quá 3 giây đều là tắt (`services/farmgate/frontend/README.md:383`, `services/farmgate/frontend/README.md:388-391`).
```

## Đọc thêm

- `services/farmgate/scripts/ci-dump-sanitize.sql`: mục "Operator configuration", đọc trước khi khôi phục dump.
- `services/farmgate/frontend/README.md`: mục Feature flags của PostHog.
- [Môi trường và nơi hệ thống chạy](#l-environments-runtime): bốn tầng môi trường.
