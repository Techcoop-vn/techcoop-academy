---
id: adv-security
title: "Bảo mật: danh tính, phân quyền, dữ liệu cá nhân"
level: advanced
kind: concept
minutes: 14
roles: [backend, odoo, frontend, mobile, devops, qa]
prereq: [adv-cross-service-change]
summary: Tám nguyên tắc bảo mật 20 đến 27 của repo kiến trúc, mỗi nguyên tắc một ví dụ code thật và chỗ code còn lệch. Danh tính người gọi bằng mTLS hoặc token ký ngắn hạn, phân quyền ở service sở hữu dữ liệu, cô lập workspace Cerify, webhook có chữ ký và chống phát lại, dữ liệu cá nhân không vào log, audit trail. Kết thúc bằng checklist review.
owner_team: tc-services
verified: 2026-12-02
goals:
  - Nói được tc-services biết ai đang gọi bằng cách nào, và vì sao một cert dev vẫn có thể được prod chấp nhận
  - Chỉ ra nơi đặt kiểm tra quyền cho một màn hình mới, và giải thích vì sao allowed_paths, cờ tính năng hay route guard không đủ
  - Phân loại sáu thay đổi giả định theo nguyên tắc bị chạm và nêu bằng chứng cần có theo verification.md
  - Dùng checklist bảo mật khi review một PR chạm danh tính, quyền, webhook, log hoặc thao tác quản trị
sources:
  - arch:principles.md
  - arch:system-map.md
  - arch:verification.md
  - services/tc-services/internal/shared/interceptor/caller_allowlist.go
  - services/cerify/internal/infrastructure/persistence/workspace_filter.go
  - services/farmhub/internal/shared/middleware/groot_jwt.go
---

## Khởi động

```reveal
title: PR 40 dòng chỉ sửa một điều kiện kiểm quyền. Trivial không?
Không: đụng auth là cần alignment, bất kể số dòng (`arch:verification.md:19`).
```

```reveal
title: Chạm danh tính hoặc quyền cần bằng chứng gì?
Ca đúng cộng ca sai người, vai trò, workspace, môi trường, kiểm ở service sở hữu dữ liệu (`arch:verification.md:107`).
```

## Hiểu

Repo kiến trúc có tám nguyên tắc bảo mật, số 20 đến 27 (`arch:principles.md:70-90`). Năm nguyên tắc hiện trên một lời gọi gRPC:

```seq
title: Một lời gọi ghi khách hàng tới tc-services
actors: c=Service gọi | tls=mTLS | ic=Interceptor | h=Handler | db=Postgres
c -> tls: bắt tay, gửi client cert @ services/tc-services/cmd/server/main.go:817-846 :: GRPC_MTLS_ENABLED tắt thì chỉ cảnh báo và chạy plaintext.
tls -> ic: CN của cert lá là danh tính @ services/tc-services/internal/shared/interceptor/critical_error.go:91-110 :: Không có mTLS thì CN là "unknown".
ic -> ic: allowlist theo CN @ services/tc-services/internal/shared/interceptor/caller_allowlist.go:151-166 :: CN không được liệt kê thì cho qua.
ic -> h: RPC được phép
h -> h: actor = CN, không phải updated_by @ services/tc-services/internal/customer/ports/grpc/handler.go:47-53
h -> db: ghi dữ liệu cùng dòng audit @ services/tc-services/internal/audit/audit_repository.go:57-70
== Khi lỗi ==
ic --> c: "internal server error", chi tiết vào log @ services/tc-services/internal/shared/interceptor/critical_error.go:49-90
```

| # | Luật | Code đúng | Còn lệch |
|---|---|---|---|
| 20 | Cert mTLS hoặc token ký ngắn hạn | Groot gọi FarmHub bằng JWT ES256 (`services/farmhub/internal/shared/middleware/groot_jwt.go:410-438`) | FarmHub gọi anchor-server bằng khoá tĩnh (`services/farmhub/internal/infra/anchorserver/client.go:65`) |
| 21 | Đồ dev/preprod không vào prod | Liệt kê CN không phải prod (`services/tc-services/internal/shared/interceptor/caller_allowlist.go:16-20`) | Chung một CA (`arch:system-map.md:190-197`) |
| 22 | Chủ dữ liệu quyết quyền | FarmHub kiểm ở backend (`services/farmhub/internal/modules/customer/customer_auth.go:74-79`) | `role-access.ts` chỉ chọn menu (`services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts:56-65`) |
| 23 | Cerify gói trong workspace | `ApplyWorkspaceFilter`; không user thì `1 = 0` (`services/cerify/internal/infrastructure/persistence/workspace_filter.go:42-77`) | Super admin đi đường khác (`services/cerify/internal/infrastructure/persistence/workspace_filter.go:51-66`) |
| 24 | Webhook: chữ ký, chống phát lại | VPBank chữ ký RSA SHA-256 (`services/bank-service/internal/adapters/banks/vpb/notification.go:71-105`) | `jti` chỉ trong RAM (`services/farmhub/internal/shared/middleware/groot_jwt.go:55-57`) |
| 25 | Không PII trong log, lỗi | Lỗi chỉ trả "internal server error" (`services/tc-services/internal/shared/interceptor/critical_error.go:49-90`) | |
| 26 | DB nội bộ không ra internet | ai-service không publish cổng (`services/farmhub/compose-release.yml:462`) | gRPC plaintext tới ai-service (`arch:system-map.md:198-205`) |
| 27 | Tiền, quản trị có audit | anchor-server có `audit_logs` (`services/anchor-server/migrations/000001_baseline.up.sql:119-133`) | "Login as" chỉ là dòng log kèm email (`services/farmhub/internal/modules/auth/middleware.go:156-177`) |

> [!trap] `updated_by`, `created_by` trong request do bên gọi tự ghi; đừng dựa vào để phân quyền.

```map
focus: tc-services, farmhub, anchor-server, cerify, bank-service, ai-service
caption: Sáu service có ví dụ trong bài
```

## Làm

Mỗi dòng là một PR giả định: ghi nguyên tắc bị chạm, sửa gì, bằng chứng gì.

| # | PR giả định |
|---|---|
| 1 | anchor-server nhận webhook Zalo; "kiểm chữ ký làm PR sau" |
| 2 | Trang FarmHub: loader lấy hết, component lọc theo AM |
| 3 | RPC mới cho Cerify; chứng minh bằng cert dev gọi preprod |
| 4 | `logger.Error("extract failed", zap.Any("doc", doc))` |
| 5 | Cerify đọc lô hàng: `Where("id = ?", id)` |
| 6 | bank-dashboard: nút admin cấp vai trò, không audit |

```reveal
title: Đáp án sáu tình huống
| # | Nguyên tắc | Sửa | Bằng chứng |
|---|---|---|---|
| 1 | 24 | Kiểm chữ ký trong cùng PR | Chữ ký sai bị từ chối, gửi lặp không nhân đôi (`arch:verification.md:109`) |
| 2 | 22 | Backend tự lọc theo người gọi | AM khác bị từ chối ở API |
| 3 | 20, 21 | Thêm CN Cerify vào allowlist | Caller khác bị PermissionDenied |
| 4 | 25 | Log định danh, không cả object (`tc-api:CLAUDE.md:110`) | Log không có dữ liệu cá nhân |
| 5 | 23 | Qua `ApplyWorkspaceFilter` | Test đọc chéo workspace bị từ chối (`services/cerify/graph/directives/require_action_test.go:871`) |
| 6 | 27 | Audit ai, gì, cho ai, khi nào | Có dòng audit, cả khi thất bại (`services/bank-service/migrations/000015_dashboard_roles.up.sql:12`) |
```

```check
title: Checklist bảo mật khi review một PR
- [ ] Lời gọi nội bộ mới có cert hoặc token ký, không khoá tĩnh :: 20
- [ ] Caller mới có mục allowlist đúng RPC :: 21
- [ ] Kiểm quyền ở chủ dữ liệu, có test ca bị từ chối :: 22
- [ ] Query Cerify mới qua bộ lọc workspace :: 23
- [ ] Webhook kiểm chữ ký, chống phát lại :: 24
- [ ] Log, lỗi không có PII, token, payload thô :: 25
- [ ] Không mở cổng mới ra internet :: 26
- [ ] Tiền, cấp quyền, đóng vai có audit :: 27
- [ ] Không phân quyền theo trường caller khai (updated_by)
```

## Kiểm tra

```quiz
? mTLS tắt, allowlist có CN "unknown". Chuyện gì xảy ra?
- Không sao, allowlist chỉ đọc khi mTLS bật
+ Mục đó áp lên mọi lời gọi
- Server không khởi động
! Không mTLS thì CN là "unknown" (`services/tc-services/internal/shared/interceptor/critical_error.go:91-110`).

? Vì sao cert dev có thể được prod nhận?
- Prod tắt mTLS cho Odoo cũ
- CN mọi cert đều giống nhau
+ Chung CA, CN không liệt kê thì qua
! Known deviation 8 (`arch:system-map.md:190-197`).

? Trang mới ẩn bằng allowed_paths và cờ PostHog. An toàn chưa?
- Rồi, không thấy menu lẫn trang
- Rồi, cờ tắt thì loader trả rỗng
+ Chưa, API phải tự kiểm quyền
! Quyền ở service sở hữu dữ liệu (`arch:principles.md:76-77`).

? Groot gửi lại một JWT hợp lệ lần hai. FarmHub làm gì?
+ Từ chối vì jti đã thấy
- Nhận, chữ ký còn đúng
- Nhận, ghi cảnh báo vào log
! Lỗi `replayed_jti` (`services/farmhub/internal/shared/middleware/groot_jwt.go:440-447`).
```

## Đọc thêm

- `arch:principles.md`: mục Security (20–27).
- `arch:system-map.md`: mục Known deviations.
- `arch:verification.md`: bằng chứng theo vùng rủi ro.
