---
id: lab-run-farmhub
title: Chạy FarmHub và trace một request
level: practice
kind: lab
minutes: 30
roles: [backend, frontend, qa]
prereq: [lab-setup-tc-api, flow-farmhub-request]
summary: Chạy web app FarmHub trên máy với backend của stack e2e (cổng mở ra máy, người dùng seed đăng nhập qua Firebase emulator, không cần Google hay secret), đăng nhập như một AM, rồi theo một request từ tab Network và log của máy chủ web xuống log của BFF và tc-services. Phụ lục cho dev stack khi mentor đã cấp.
owner_team: farmhub
verified: 2026-12-14
goals:
  - Dựng backend e2e có cổng ra máy, seed dữ liệu, và mở được FarmHub web đã đăng nhập bằng một AM seed
  - Chỉ ra một request gọi từ trình duyệt trong tab Network và một request gọi từ loader trong log máy chủ web
  - Tìm đúng dòng log của BFF và tc-services cho một request lỗi 404, và giải thích từng dòng thuộc lớp nào
  - Biết khi nào dùng dev stack thay cho e2e, và vì sao không khôi phục dump production lên laptop
sources:
  - integration/e2e/README.md
  - integration/e2e/farmhub/docker-compose.yml
  - services/bizapp_next/apps/farmhub-remix/.env.e2e
  - services/bizapp_next/apps/farmhub-remix/app/e2e-auth.client.ts
  - tc-api:Makefile
---

## Khởi động

```reveal
title: make e2e-up có mở cổng ra máy bạn không?
Không, file CI xoá mọi cổng (`integration/e2e/README.md:24`); lab này dùng file compose gốc.
```

## Hiểu

| | Backend e2e (lab này) | Dev stack (phụ lục) |
|---|---|---|
| Secret, GCP | Không cần | `make secrets TARGET=farmhub` |
| Đăng nhập | Người dùng seed trên Firebase emulator | Google thật, user active |
| Dữ liệu | `SeedDemoOrg`: 11 người, 14 khách (`integration/e2e/README.md:111-126`) | Không có sẵn |
| Web | `http://localhost:5173` | `http://localhost:3100+slot` |

```tree
title: Backend e2e có cổng, nhìn từ máy bạn
localhost | máy bạn
  5173 | web farmhub-remix, chế độ e2e
  18080 | farmhub BFF (container farmhub:8080)
  50052 | tc-services gRPC (container tc-services:50051)
  9099 | Firebase Auth emulator
  5434 | Postgres, DB farmnet_service
  5672 | Service Bus emulator
```

| Chi tiết | Nguồn |
|---|---|
| Cổng trên | `integration/e2e/farmhub/docker-compose.yml:105-106` |
| `window.__e2eSignIn(email, password)` thay nút Google | `services/bizapp_next/apps/farmhub-remix/app/e2e-auth.client.ts:17-42` |

## Làm

| Bước | Nguồn lệnh |
|---|---|
| 3, 15 | `tc-api:Makefile:189-194` |
| 5 | `integration/e2e/runner/scripts/run-e2e-ci.sh:112-117` |
| 6, 7 | `tc-api:Makefile:399-402`, `tc-api:Makefile:324-338` |
| 8 | `services/bizapp_next/apps/farmhub-remix/package.json:8` |

```lab
title: Web FarmHub trên backend e2e, đăng nhập như AM, trace một request
env: macOS hoặc Linux, đã xong [Dựng máy (3/3)](#l-lab-setup-tc-api); có Docker, Go, Bun, Java; chạy ở gốc tc-api trừ khi ghi khác
1. Kiểm công cụ, gồm bun đúng phiên bản workspace ghim
$ make doctor
= OK cho go, bun, docker; bun cần khớp packageManager trong services/bizapp_next/package.json
? Thiếu bun: script in đường tải bản đúng (`scripts/doctor.sh:39`).
2. Tắt stack e2e kiểu CI nếu đang chạy, vì nó cùng tên project tc-api-e2e
$ make e2e-down
= Không còn container nào của tc-api-e2e
3. Dựng backend e2e bằng file compose gốc, có cổng ra máy
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml up -d --wait
= Lệnh thoát không lỗi; postgres, firebase-auth-emulator, tc-services, farmhub healthy
? farmhub có start_period 120 giây, lần đầu còn build image Go nên lâu.
4. Kiểm BFF trả lời từ máy
$ curl -fsS http://localhost:18080/api/health
= {"status":"ok"} (`services/farmhub/internal/api/handlers/health.go:10-14`)
5. Seed người dùng và dữ liệu: chạy TestMain mà không chạy test nào
$ cd integration && go test -run '^$' -count=1 ./... && cd ..
= ok; lần đầu tải module Go nên chậm
? Lỗi kết nối tới localhost:50052 hoặc :9099: bước 3 chưa healthy.
6. Cài package của workspace frontend
$ cd services/bizapp_next && bun install --frozen-lockfile && cd ../..
= Cài xong, không đổi bun.lock
7. Sinh code từ spec cho cả BFF và web
$ make gen-api TARGET=farmhub
= In "==> FarmHub API artifacts generated"; có thư mục services/bizapp_next/packages/api-client/src
? Lỗi java: not found là thiếu Java (bài Dựng máy 1/3).
8. Ở một terminal riêng, chạy web ở chế độ e2e và để nó chạy
$ cd services/bizapp_next && bun run --cwd apps/farmhub-remix dev:e2e
= Vite in địa chỉ Local http://localhost:5173/
9. Mở http://localhost:5173/login, vào Console của DevTools (không phải terminal) và gõ `await window.__e2eSignIn("am-hub1@test.local", "<seedPassword>")`, thay `<seedPassword>` bằng hằng seedPassword trong integration/seed/demo_org.go
= Trang rời /login sang trang đầu tiên AM được vào; tab Application có cookie firebase_token
? __e2eSignIn is not a function: web chưa chạy chế độ e2e, quay lại bước 8.
10. Mở tab Network, lọc api/v2, bấm menu Khách hàng
= Có GET http://localhost:18080/api/v2/customers/portfolio với header Authorization Bearer; danh sách hiện khách của am-hub1 (seed cho mỗi AM 3 khách)
11. Bấm vào một khách, nhìn lại tab Network rồi nhìn terminal của bước 8
= Network không có /customers/<uuid>/detail. Terminal có dòng [INFO] ... [GET] http://localhost:18080/api/v2/customers/<uuid>/detail ... status=200
12. Tìm request đó trong log BFF
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml logs farmhub | grep '/detail'
= Dòng "http request" với method GET, path /api/v2/customers/<uuid>/detail, status 200, có correlation_id
13. Gây một lỗi 404: mở http://localhost:5173/customers/00000000-0000-0000-0000-000000000000
= Trang lỗi thay cho hồ sơ khách; terminal bước 8 có status=404
14. Tìm lỗi đó ở tc-services rồi ở BFF
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml logs tc-services farmhub | grep -E 'customer not found|gRPC call failed|Failed to get customer detail'
= tc-services: "customer not found". farmhub: "gRPC call failed" với method /customer.v1.CustomerService/GetCustomer, rồi "Failed to get customer detail"
15. Dừng web bằng Ctrl+C ở terminal bước 8, rồi tắt backend
$ docker compose -p tc-api-e2e -f integration/e2e/farmhub/docker-compose.yml down
= Mọi container của tc-api-e2e dừng
```

```reveal
title: 1. Vì sao /detail không có trong Network?
Chi tiết gọi trong loader trên máy chủ web (`services/bizapp_next/apps/farmhub-remix/app/routes/customer-details.tsx:127-135`), danh sách gọi từ trình duyệt.
```

```reveal
title: 2. Ba dòng log bước 14 thuộc lớp nào?
| # | Dòng | Lớp |
|---|---|---|
| 1 | "customer not found" | tc-services (`services/tc-services/internal/customer/ports/grpc/handler.go:32-37`) |
| 2 | "gRPC call failed" | Interceptor client gRPC của BFF |
| 3 | "Failed to get customer detail" | Handler BFF (`services/farmhub/internal/modules/customer/handlers/handler.go:953-956`) |
```

```reveal
title: 3. am-hub2 mở hồ sơ khách của am-hub1. Đoán trang và log.
Trang Forbidden; tc-services không ghi lỗi, BFF từ chối ở `canReadCustomer` (`services/bizapp_next/apps/farmhub-remix/app/routes/customer-details.tsx:254-270`).
```

### Phụ lục: dev stack, khi mentor đã cấp

Dùng khi cần ai-service, Slack hoặc dữ liệu seed không có; hỏi mentor trước.

| Bước | Lệnh | Nguồn |
|---|---|---|
| Secret | `make secrets TARGET=farmhub` | `tc-api:Makefile:374-375` |
| Env, package | `make setup TARGET=farmhub` | `tc-api:Makefile:399-405` |
| Chạy | `DEV_SLOT=1 make start TARGET=farmhub` | `docs/verifying-farmhub-in-browser.md:15-23` |
| Log | `make logs TARGET=farmhub` | `tc-api:Makefile:438-449` |
| Dừng | `make stop TARGET=farmhub` | `tc-api:Makefile:401-413` |

> [!trap] **Không** `make db-refresh` lên laptop: nó khôi phục snapshot production có dữ liệu khách thật (`services/farmhub/Makefile:38`).

## Kiểm tra

```quiz
? make e2e-up rồi dev:e2e, lỗi kết nối localhost:18080. Vì sao?
- Máy không phân giải farmhub:8080
+ make e2e-up xoá cổng
- BFF e2e nghe cổng 8100 cộng slot
! Cổng chỉ có với compose gốc (`tc-api:Makefile:189-194`).

? Đăng nhập xong, verify-id-token trả 404. Vì sao?
- Sai mật khẩu, emulator trả 404
- Web gọi BFF của dev stack
+ Chưa seed user ở tc-services
! Không thấy user thì 404 (`services/farmhub/internal/modules/auth/handlers/handler.go:70-82`).

? Muốn dữ liệu giống thật, chạy make db-refresh?
- Chạy, snapshot đã làm sạch
- Chạy, rồi xoá volume
+ Không, dùng seed e2e
! `db-refresh` khôi phục snapshot production (`services/farmhub/Makefile:38`).

? "gRPC call failed" do lớp nào in?
+ Interceptor client gRPC trong BFF
- Handler gRPC của tc-services
- Middleware Logging của BFF
! `loggingUnaryInterceptor` (`services/farmhub/internal/shared/tcgrpc/connection.go:158-185`).
```

## Đọc thêm

- `integration/e2e/README.md`: người dùng seed, token cho curl.
- `docs/verifying-farmhub-in-browser.md`: dev stack và xem như.
