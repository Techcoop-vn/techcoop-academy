---
id: svc-cerify
title: "Cerify: chuỗi cung ứng, QC và truy xuất nhiều tenant"
level: theory
kind: concept
minutes: 14
roles: [backend, frontend, mobile, qa]
prereq: [integration-patterns, buyer-rules-story]
summary: Cerify là một sản phẩm nhiều tenant cho khách bên ngoài. Bài đi qua module và luật archlint, GraphQL schema-first với @requireAction, ba lớp giới hạn workspace, file qua FileAsset và SAS, migration, client tc-services hẹp, đồng bộ FarmGate và qc-app.
owner_team: cerify
verified: 2026-12-02
goals:
  - Chỉ ra ba lớp giới hạn workspace của một truy vấn danh sách và file code của từng lớp
  - Thêm được một field GraphQL đúng thứ tự schema, codegen, @requireAction, resolver mỏng
  - Giải thích vì sao một X-Workspace-ID sai không báo lỗi mà có thể hiện workspace khác của chính người dùng
  - Kể được Cerify gọi tc-services những gì, khi nào, và vì sao danh sách đó phải hẹp
sources:
  - arch:services/cerify.md
  - services/cerify/docs/ARCHITECTURE.md
  - services/cerify/README.md
  - services/cerify/CLAUDE.md
  - services/cerify/migrations/README.md
---

## Khởi động

```reveal
title: Vườn mượn mã trong lô sầu riêng. Bắt ở đâu rẻ nhất?
Ở nơi đóng gói, trước khi đóng container, bằng ảnh, phiếu cân, mã vườn từng xe; Cerify giữ đúng dữ liệu đó (`arch:services/cerify.md:14-19`).
```

## Hiểu

Cerify là nền tảng chuỗi cung ứng nhiều tenant; mỗi công ty khách một **workspace** (`arch:services/cerify.md:1-22`). Lỗi cách ly workspace là lỗi với khách hàng.

```layers
title: Một query GraphQL của Cerify, từ HTTP tới SQL
Transport :: POST /api/graphql | Middleware ~ auth, workspace, RBAC scope
Cổng quyền :: @requireAction ~ kiểm capability path
Resolver :: graph/<feature> ~ lấy workspace, gọi service, map lỗi
Module :: internal/modules/<m>/application ~ luật nghiệp vụ
Persistence :: internal/infrastructure/<m>/persistence ~ WHERE workspace_id, ApplyRBACFilter
```

| Phần | Ở đâu | Ghi chú |
|---|---|---|
| Backend | `services/cerify/` | Go, gqlgen, GORM, Postgres riêng |
| Web | `services/bizapp_next/apps/cerify/` | Gửi `X-Workspace-ID` |
| qc-app | `Techcoop-vn/qc-app` | Flutter, token QC riêng |
| Trang công khai | `/api/public/*` | Không đăng nhập |
| Module | `services/cerify/internal/modules/` | 22 module, mặt tiền `exports.go` |

### 1. Ba lớp giới hạn workspace (nguyên tắc 23)

| Lớp | Làm gì | Code |
|---|---|---|
| Chọn workspace | Chỉ giữ nếu là thành viên; không có thì lấy **workspace đầu tiên** | `services/cerify/graph/helpers/auth.go:97-115` |
| Lọc workspace | `workspace_id = ?`; không user thì `1 = 0` | `services/cerify/internal/infrastructure/persistence/workspace_filter.go:44-60` |
| Lọc từng dòng | `ApplyRBACFilter` dịch quyền thành SQL | `services/cerify/internal/infrastructure/rbac/query/query_scope.go:16-30` |

| Bẫy | Chuyện gì xảy ra |
|---|---|
| `X-Workspace-ID` không thuộc user | Bị **xoá**, không từ chối (`services/cerify/internal/infrastructure/auth/middleware.go:675-695`) |
| Thiếu `WithRBACScope` | `ApplyRBACFilter` không lọc (`services/cerify/internal/infrastructure/rbac/query/query_scope.go:16-24`) |

### 2. Schema-first và `@requireAction`

```seq
title: Thêm hoặc gọi một field GraphQL
actors: dev=Bạn | sch=schema.graphqls | gen=gqlgen | dir=@requireAction | res=Resolver
dev -> sch: sửa schema trước @ services/cerify/CLAUDE.md:7-15
sch -> gen: make graphql-gen-be :: Sinh graph/generated.go; không commit, không sửa tay.
dir -> dir: kiểm cây quyền custom role @ services/cerify/graph/schema.graphqls:10306-10307
dir -> dir: bản ghi khác workspace thì từ chối @ services/cerify/graph/directives/require_action.go:583-600
dir -> res: chạy resolver
```

| Luật khi thêm field | Nguồn |
|---|---|
| Resolver không giữ luật nghiệp vụ | `services/cerify/CLAUDE.md:13-15` |
| `@requireAction` và `ApplyRBACFilter`: cần cả hai | `services/cerify/graph/directives/require_action.go:110-118` |
| ID là số `uint`, không phải UUID | `services/cerify/internal/core/models.go:997-1003` |
| Phiên QC chỉ gọi `QCOperationAllowed` | `services/cerify/graph/directives/qc_operations.go:5-23` |

### 3. File đi qua FileAsset

| Luật | Code |
|---|---|
| Key bắt đầu `workspace/{workspaceId}/` | `services/cerify/internal/infrastructure/storage/azblobstorage/azblob.go:250` |
| User-delegation SAS, không khoá tài khoản | `services/cerify/internal/infrastructure/storage/azblobstorage/azblob.go:220-235` |
| Upload, tải về đều qua API | `services/cerify/internal/infrastructure/server/upload_routes.go:61-145` |
| Khác nguyên tắc 14, chưa thành known deviation | `arch:principles.md:52-53` |

### Phần còn lại

| Chủ đề | Sự thật trong code | Nguồn |
|---|---|---|
| Migration | golang-migrate, không Atlas | `services/cerify/migrations/HEAD` |
| Archlint | baseline giữ `[]` | `services/cerify/Makefile:185-186` |
| tc-services | Chỉ khi có `TC_SERVICES_GRPC_ADDR` | `services/cerify/internal/infrastructure/server/tcservices_health.go:59-75` |
| Allowlist mẫu | "Never grant Cerify /customer.v1.*" | `services/tc-services/.env.example:75-84` |
| Đồng bộ FarmGate | Có worker, chỉ chạy khi đặt topic | `services/cerify/internal/infrastructure/farmgatesync/order_worker.go:17-22` |

## Làm

```reveal
title: 1. Query purchaseOrders: hàm nào giới hạn workspace ở mỗi lớp?
| Lớp | Hàm | Code |
|---|---|---|
| Middleware | `WorkspaceMiddleware` | `services/cerify/internal/infrastructure/auth/middleware.go:627-700` |
| Resolver | `GetUserWorkspaceID`, `WithRBACScope` | `services/cerify/graph/purchase/purchase_orders_list.go` |
| Repository | `workspace_id = ?`, `ApplyRBACFilter` | `services/cerify/internal/infrastructure/purchase/persistence/purchase_inventory.go:281` |
```

```reveal
title: 2. Đổi workspace, bảng vẫn hiện đơn cũ vài giây. Kiểm gì trước?
`X-Workspace-ID` trong DevTools: không còn là thành viên thì rơi về workspace đầu tiên; rồi mới nghi cache Apollo.
```

```reveal
title: 3. Thêm query qcLotSummary(lotId). Làm theo thứ tự nào?
| # | Việc |
|---|---|
| 1 | Field trong schema, có `@requireAction` như `qcLotTrace` (`services/cerify/graph/schema.graphqls:6994-6995`) |
| 2 | `make graphql-gen-be` |
| 3 | Resolver gọi service `qcportal` |
| 4 | Repository lọc `workspace_id` |
| 5 | Test lô workspace khác bị từ chối |
```

```reveal
title: 4. Chạy test cách ly workspace của @requireAction. Lỗi từ hàm nào?
`go test ./graph/directives/ -run TestRequireAction_FlagOn_CrossWorkspaceTargetDenied` sau `make graphql-gen-be` (macOS cần libwebp, `services/cerify/Makefile:6-16`); lỗi do `enforceTargetWorkspaceBoundary` trả.
```

```bash
cd services/cerify
make graphql-gen-be
make archlint
```

## Kiểm tra

```quiz
? X-Workspace-ID của workspace user không thuộc. Cerify làm gì?
- 403 ngay ở middleware
+ Rơi về workspace đầu tiên
- Đọc workspace từ subdomain
! Middleware chỉ xoá, không từ chối (`services/cerify/internal/infrastructure/auth/middleware.go:675-695`).

? Query danh sách đã có @requireAction. Còn thiếu gì?
- Không thiếu, directive đã lọc
- Kiểm quyền ở component React
+ ApplyRBACFilter ở repository
! "Both required" (`services/cerify/graph/directives/require_action.go:110-118`).

? File nào không bao giờ sửa tay?
- graph/schema.graphqls
- internal/core/models.go
+ graph/generated.go
! gqlgen sinh, không commit (`services/cerify/CLAUDE.md:7-11`).

? Vì sao "Never grant Cerify /customer.v1.*"?
- Cerify không có mạng tới tc-services
+ Dữ liệu workspace là của khách
- customer.v1 chưa hỗ trợ mTLS
! Cerify chỉ được RPC hẹp, chỉ đọc (`arch:services/cerify.md:25-28`).
```

## Đọc thêm

- `services/cerify/docs/ARCHITECTURE.md`: tầng, module, archlint C1–C13.
- `arch:services/cerify.md`: chỗ code còn lệch bản đồ.
