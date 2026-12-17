---
id: flow-farmhub-auth
title: Đăng nhập, quyền và 'xem như' trên FarmHub
level: theory
kind: flow
minutes: 11
roles: [backend, frontend, qa]
prereq: [flow-farmhub-request]
summary: Từ nút Google tới cookie firebase_token, từ BFF xác minh ID token tới tra người dùng ở tc-services và đọc vai trò trong schema farmhub; xem như và đăng nhập như khác nhau ở quyền cần có và ở việc được ghi; sáu lớp kiểm tra và lớp nào thật sự chặn.
owner_team: farmhub
verified: 2026-12-02
goals:
  - Kể theo thứ tự các bước đăng nhập và các bước BFF làm với mọi request sau đó, mỗi bước chỉ được file
  - Nói được lớp nào chặn thật sự khi một người không có quyền gọi API, và vì sao danh sách trang của giao diện không phải lớp bảo vệ
  - Phân biệt xem như và đăng nhập như theo header, quyền cần có, phạm vi và quyền ghi
  - Viết được ca kiểm thử cho một endpoint mới: đúng người, sai người, xem như, token hỏng
sources:
  - services/farmhub/internal/modules/auth/middleware.go
  - services/farmhub/internal/modules/auth/handlers/handler.go
  - services/farmhub/internal/modules/auth/switch_scope.go
  - services/bizapp_next/apps/farmhub-remix/app/farmhub-core/auth-context.tsx
  - arch:principles.md
---

## Khởi động

```reveal
title: Loader lấy token ở đâu để gọi BFF?
Cookie `firebase_token`, gắn thành `Authorization: Bearer` (`services/bizapp_next/apps/farmhub-remix/app/farmhub-core/api-client-factory.ts:214-285`).
```

```reveal
title: AM mở hồ sơ khách của AM khác. Lớp nào trả 403?
BFF, trong `canReadCustomer` (`services/farmhub/internal/modules/customer/service_impl.go:720-736`).
```

## Hiểu

FarmHub tự giữ đăng nhập và phân quyền; tổ chức và nhân viên lấy từ tc-services (`arch:services/farmhub.md:12-14`).

```facts
title: Hai thứ trình duyệt giữ
khoảng 1 giờ :: Firebase ID token, mang email
7 ngày :: cookie firebase_token
! không httpOnly :: do JavaScript đặt
```

```seq
title: Đăng nhập, rồi một request bất kỳ
actors: br=Trình duyệt | fb=Firebase Auth | bff=farmhub BFF | tcs=tc-services | pg=Postgres farmhub
== Đăng nhập ==
br -> br: nút Google, gợi ý hd=techcoop.vn @ services/bizapp_next/packages/shared-core/src/google-gis.ts:38 :: hd chỉ là gợi ý, không phải luật.
br -> fb: signInWithCredential @ services/bizapp_next/apps/farmhub-remix/app/farmhub-core/auth-context.tsx:238-243
fb --> br: Firebase ID token @ services/bizapp_next/apps/farmhub-remix/app/farmhub-core/auth-context.tsx:129-148
br -> bff: POST /api/v2/auth/verify-id-token @ services/bizapp_next/apps/farmhub-remix/app/farmhub-core/auth-context.tsx:83-97 :: Đường public, authMW cho qua.
bff -> bff: xác minh token, lấy email @ services/farmhub/internal/modules/auth/service.go:89-97
bff -> tcs: UserService/GetUserByEmail @ services/farmhub/internal/modules/auth/handlers/handler.go:70-82 :: Không có thì 404; không active thì 403.
bff -> pg: vai trò và quyền @ services/farmhub/internal/modules/auth/rbac_repository.go:36-57 :: Ra canSwitchUser, canLoginAs, isAdmin, allowed_paths.
bff --> br: VerifiedUser kèm allowed_paths @ services/farmhub/internal/modules/auth/handlers/handler.go:127-142
br -> br: ghi cookie firebase_token 7 ngày @ services/bizapp_next/apps/farmhub-remix/app/farmhub-core/auth-context.tsx:47-58
== Mọi request sau ==
br -> bff: Bearer, có thể kèm X-View-As-Email @ services/bizapp_next/apps/farmhub-remix/app/farmhub-core/api-client-factory.ts:277-285
bff -> bff: xác minh token @ services/farmhub/internal/modules/auth/middleware.go:304-318
bff -> tcs: GetUserByEmail của người gọi @ services/farmhub/internal/modules/auth/middleware.go:320-342 :: Internal, Unavailable, Unknown thành 503; lỗi khác 401.
bff -> pg: dựng RBAC context @ services/farmhub/internal/modules/auth/scoped_access_resolver.go:35-60 :: Lỗi database thì context rỗng, không quyền gì.
bff -> tcs: xem như: kiểm phạm vi @ services/farmhub/internal/modules/auth/middleware.go:184-219 :: Không qua CanSwitchToUser thì header bị bỏ, không báo lỗi.
bff -> bff: kiểm ở module, ví dụ canReadCustomer @ services/farmhub/internal/modules/customer/customer_auth.go:74-79
```

### Sáu lớp, chỉ ba lớp chặn

| Lớp | Chặn? | File |
|---|---|---|
| `allowed_paths` ở web | Không, chỉ ẩn menu | `services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts:30-62` |
| `withApiClient` | Không, chỉ đẩy về `/login` | `services/bizapp_next/apps/farmhub-remix/app/utils/with-api-client.ts:41-43` |
| `authMW` | Có: 401, 403, 503 | `services/farmhub/internal/modules/auth/middleware.go:222-272` |
| RBAC context | Không, là dữ liệu cho lớp sau | `services/farmhub/internal/modules/auth/scoped_access_resolver.go:35-60` |
| Kiểm ở module | Có: 403 | `services/farmhub/internal/modules/customer/customer_auth.go:74-100` |
| tc-services | Chặn service lạ, không biết người dùng | [tc-services (2)](#l-svc-tc-services-identity) |

Vai trò: admin, developer, manager, qac, biz_ops, account_manager, credit_ops (`services/farmhub/internal/modules/auth/domain/rbac.go:22-30`).

> [!rule] Quyền kiểm ở service sở hữu dữ liệu, không ở giao diện (`arch:principles.md:76-77`).

### Xem như và đăng nhập như

| | Xem như | Đăng nhập như |
|---|---|---|
| Header | `X-View-As-Email` | `X-Login-As-Email`; thắng nếu gửi cả hai |
| Quyền | `users:switch_user` | thêm `users:login_as` toàn công ty |
| Kiểm phạm vi | `CanSwitchToUser` (`services/farmhub/internal/modules/auth/switch_scope.go:14-56`) | Không, nên đòi quyền toàn cục (`services/farmhub/internal/modules/auth/middleware.go:136-145`) |
| Ghi | Bị chặn (`services/farmhub/internal/modules/auth/rbac_context.go:49-53`) | Ghi như người kia |
| Dấu vết | log `rbac VIEW_AS` | log `rbac LOGIN_AS` (`services/farmhub/internal/modules/auth/middleware.go:156-178`) |

| Bẫy | Thực tế |
|---|---|
| `services/farmhub/super-user.json` | Không code nào đọc (`services/farmhub/Dockerfile:96`) |
| `AUTH_WHITELIST_DOMAINS` | Không code Go nào đọc (`services/farmhub/internal/modules/auth/README.md:96`) |
| `hd=techcoop.vn` | Cổng thật là user active ở tc-services |

## Làm

### Viết ca kiểm thử cho một endpoint mới

| Đề | |
|---|---|
| Endpoint | `GET /api/v2/customers/{id}/credit-notes` |
| Viết | ≥ 5 ca: người gọi, header, mong đợi, lớp |
| Seed e2e | admin, am-hub1, am-hub2, manager-north (`integration/e2e/README.md:59`) |

```reveal
title: Đáp án mẫu
| Ca | Người gọi, header | Mong đợi | Lớp |
|---|---|---|---|
| Đúng AM | am-hub1 | 200 | Module |
| Sai AM | am-hub2 | 403 | `canReadCustomer` |
| Không token | | 401 | `authMW` |
| Token hỏng | Bearer chuỗi bất kỳ | 401 | `authMW` |
| Xem như | manager-north, `X-View-As-Email` am-hub1 | 200 | `authMW` rồi module |
| Admin | admin | 200 | Module |
```

```reveal
title: Nếu là POST, thêm ca nào?
Xem như rồi POST mong 403: `canWriteCustomer` trả false khi `IsViewingAs` (`services/farmhub/internal/modules/customer/customer_auth.go:92-100`).
```

## Kiểm tra

```quiz
? Có Google techcoop.vn, chưa có user ở tc-services. Đăng nhập?
- Vào được nhờ hd=techcoop.vn
+ Bị từ chối với 404
- Vào với bộ trang mặc định
! Không thấy user thì 404 (`services/farmhub/internal/modules/auth/handlers/handler.go:70-82`).

? Frontend ẩn nút Xuất file. Endpoint an toàn chưa?
- Rồi, RoleAuthGuard chặn ở server
- Rồi, authMW theo allowed_paths
+ Chưa, endpoint phải tự kiểm
! `allowed_paths` chỉ điều hướng (`services/bizapp_next/apps/farmhub-remix/app/config/role-access.ts:30-62`).

? DB schema farmhub lỗi khi admin gọi API. Admin nhận gì?
- Toàn quyền, lỗi bị bỏ qua
+ Context rỗng, module từ chối
- 503 ngay ở authMW
! Fail-closed (`services/farmhub/internal/modules/auth/middleware.go:74-87`).

? Quản lý có switch_user theo org unit gửi X-Login-As-Email?
- Chạy như AM đó
- 403, header không hợp lệ
+ Header bị bỏ, chạy như chính mình
! Thiếu `users:login_as` toàn cục thì chỉ cảnh báo (`services/farmhub/internal/modules/auth/middleware.go:156-163`).
```

## Đọc thêm

- `services/farmhub/internal/modules/auth/middleware.go`: request qua xác thực.
- `services/farmhub/internal/modules/auth/switch_scope.go`: khi "xem như không ăn".
