---
id: lab-setup-e2e
title: "Dựng máy (2/3): make e2e-up chạy khoẻ"
level: practice
kind: lab
minutes: 25
roles: [backend, odoo, frontend, mobile, qa, devops, data]
prereq: [lab-setup-tools]
summary: Dựng stack e2e của FarmHub (Postgres có migration, tc-services, farmhub, hai emulator) không cần secret, kiểm mọi container khoẻ, và điền bảng cổng dev slot so với e2e. Biết stack này không có những hệ thống nào.
owner_team: platform
verified: 2026-11-26
goals:
  - Chạy make e2e-up tới khi mọi container có healthcheck báo healthy
  - Điền bảng cổng cho một slot cho trước, và nói được vì sao trong e2e không có cổng nào trên máy
  - Kể được năm hệ thống không có trong stack e2e và lab nào cần chúng phải dùng môi trường khác
sources:
  - integration/e2e/README.md
  - integration/e2e/farmhub/docker-compose.yml
  - integration/e2e/farmhub/docker-compose.ci.yml
  - tc-api:Makefile
---

## Khởi động

```reveal
title: Stack e2e cần công cụ nào trên máy?
Chỉ Docker có Compose; Go, Bun, Playwright, psql nằm trong image `e2e-runner` (`integration/e2e/README.md:44`).
```

```reveal
title: Worktree ở slot 2. FarmHub API dev ở cổng nào?
8102 (8100 + slot, `scripts/dev-slot-env.sh:62`); stack e2e không theo bảng slot.
```

## Hiểu

`make e2e-up` dựng stack test E2E FarmHub và để nó chạy (`tc-api:Makefile:242-246`). Env nằm sẵn trong compose, không cần secret.

```tree
title: Stack e2e FarmHub
Mạng docker riêng | không publish cổng ra máy
  postgres | pgvector pg17, DB farmnet_service
  tc-services | tc-services:50051, tự chạy migration
  farmhub | HTTP ở farmhub:8080
  firebase-auth-emulator | JWT thật cho user seed, :9099
  servicebus-emulator | Service Bus giả, cần sqledge
  sqledge | SQL Server cho emulator
  e2e-runner | chạy test
```

| Khái niệm | Nghĩa | Bằng chứng |
|---|---|---|
| Không đọc `~/.config/tc-api/` | Mật khẩu giả cho emulator | `integration/e2e/farmhub/docker-compose.yml:67-88` |
| Không cổng máy | Gọi bằng tên container, qua `make e2e-shell` | `integration/e2e/farmhub/docker-compose.ci.yml:22-53` |
| `up -d --wait` | Chờ mọi healthcheck healthy | `tc-api:Makefile:246` |

### Stack e2e có gì, không có gì

| Hệ thống | Trong e2e? | Lab cần thì dùng |
|---|---|---|
| tc-services, farmhub, Postgres, Firebase Auth, Service Bus | Có | Stack này |
| FarmNet, FarmLink | Chỉ bảng stub rỗng (`integration/e2e/farmhub/compose/init-farmnet-stubs.sql:1-3`) | Môi trường mentor cấp |
| FarmGate | Không | `seed-foundation` (`services/farmgate/Makefile:525`) |
| bank-service | Không | `services/bank-service/cmd/fakebank` |
| anchor-server | Không | Stack dev mentor cấp |
| Cerify | Không | `make e2e-cerify-up` (`tc-api:Makefile:86-90`) |

| Bẫy | Thực tế | Bằng chứng |
|---|---|---|
| 11 user seed có sẵn sau e2e-up | Chưa; `SeedDemoOrg` tạo khi test chạy | `integration/suite_test.go:23` |

## Làm

```lab
title: Dựng stack e2e và kiểm sức khoẻ
env: Đã xong [Dựng máy (1/3)](#l-lab-setup-tools), Docker đang chạy, đứng ở gốc bản clone `tc-api`
1. Build bốn image rồi khởi động
$ make e2e-up
= In "==> Building E2E stack", rồi "==> Starting stack", rồi lệnh thoát không lỗi
? Lỗi build lạ: make e2e-clean rồi chạy lại (`tc-api:Makefile:258-261`).
2. Xem trạng thái container
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml -f integration/e2e/farmhub/docker-compose.ci.yml ps
= postgres, sqledge, firebase-auth-emulator, tc-services, farmhub ở trạng thái Up (healthy); servicebus-emulator và e2e-runner ở Up, không có chữ healthy vì không khai healthcheck
? Có service unhealthy: thay ps bằng logs <tên-service>.
3. Xác nhận không có cổng nào mở ra máy
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml -f integration/e2e/farmhub/docker-compose.ci.yml port tc-services 50051
= Không có địa chỉ dạng 0.0.0.0:<cổng> nào được in ra; Docker báo cổng chưa được publish
4. Điền bảng cổng bên dưới, rồi mở đáp án
5. Làm tiếp lab thứ ba thì để stack chạy; dừng thì tắt
$ make e2e-down
= Container dừng; volume cache Go còn lại cho lần sau (`tc-api:Makefile:255-256`, `integration/e2e/README.md:20`)
```

### Bảng cổng

Worktree ở slot 3:

| Thành phần | Dev (slot 3), từ máy | E2e, trong `e2e-runner` |
|---|---|---|
| FarmHub web | ? | không chạy sẵn |
| FarmHub API | ? | ? |
| tc-services gRPC | ? | ? |
| Postgres | Postgres local dùng chung | ? |
| Firebase Auth emulator | không có | ? |

```reveal
title: Đáp án bảng cổng
| Thành phần | Dev (slot 3) | E2e |
|---|---|---|
| FarmHub web | `localhost:3103` | không chạy sẵn |
| FarmHub API | `localhost:8103` | `farmhub:8080` |
| tc-services gRPC | `localhost:50103` | `tc-services:50051` |
| Postgres | Postgres local dùng chung | `postgres:5432` |
| Firebase Auth emulator | không có | `firebase-auth-emulator:9099` |

Cổng dev: `scripts/dev-slot-env.sh:61-67`; cổng e2e: `integration/e2e/README.md:46`.
```

```check
title: Đã dựng xong stack e2e khi
- [ ] make e2e-up thoát không lỗi
- [ ] Năm service healthy, hai service Up
- [ ] Bảng cổng slot 3 đúng
- [ ] Kể năm hệ thống không có, kèm chỗ thay
```

## Kiểm tra

```quiz
? Stack e2e chạy, curl localhost:8080 bị từ chối. Vì sao?
- farmhub chưa healthy, chờ thêm
+ File compose CI xoá mọi cổng ra máy
- farmhub e2e nghe ở 8100 cộng slot
! File CI đặt `ports: !reset []` (`integration/e2e/farmhub/docker-compose.ci.yml:22-53`).

? Thử giải ngân thật FarmNet trên e2e được không?
- Được, Postgres e2e có bảng đó
- Được, sau SeedDemoOrg
+ Không, bảng FarmNet chỉ là stub rỗng
! Stub chỉ để view farmhub tạo được (`integration/e2e/farmhub/compose/init-farmnet-stubs.sql:1-3`).

? make e2e-up thoát thành công bảo đảm gì?
+ Service có healthcheck đều healthy
- Test E2E FarmHub đều đã xanh
- 11 user seed đã có sẵn
! `up -d --wait` chờ healthcheck (`tc-api:Makefile:246`).

? Vì sao không cần quyền Secret Manager?
- e2e-up kéo secret bằng tài khoản CI
+ Env nằm sẵn trong file compose
- Service trong docker không cần env
! Env khai thẳng trong `integration/e2e/farmhub/docker-compose.yml:67-88`.
```

## Đọc thêm

- `integration/e2e/README.md`: user seed, lấy token.
- `tc-api:Makefile`: các target `e2e*`.
