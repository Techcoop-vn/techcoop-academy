---
id: lab-mobile
title: Chạy app Connect và qc-app với backend local
level: practice
kind: lab
minutes: 35
roles: [mobile]
prereq: [svc-connect, svc-cerify, lab-setup-tc-api]
access: mentor-granted
summary: Dựng stack anchor (Postgres, Redis, tc-services, anchor-server, zalo-admin) với OTP giả và chạy app Expo của TechCoop Connect trỏ vào nó; dựng Cerify local, đăng nhập qc-app bằng mã do manager cấp, ghi một entry khi mất mạng và xem server không ghi trùng; tập quyết định một thay đổi API có giữ được bản app cũ không.
owner_team: connect
verified: 2026-12-02
goals:
  - Chạy được app Connect trên simulator hoặc emulator, đăng nhập bằng OTP giả của stack anchor local
  - Trỏ được qc-app vào Cerify local và đăng nhập bằng mã kích hoạt của manager
  - Chứng minh được bằng thao tác thật rằng gửi lại một entry khi có mạng không tạo bản ghi thứ hai
  - Phân loại được một thay đổi API là an toàn hay làm hỏng bản app đã phát hành
sources:
  - services/anchor-server/README.md
  - scripts/dev-start-anchor.sh
  - scripts/dev-slot-env.sh
  - services/cerify/README.md
  - arch:services/techcoop-connect-app.md
---

> [!note] Lab cần file env `TARGET=anchor` và `TARGET=cerify` do mentor cấp ([Hướng dẫn cho mentor](#l-mentor-guide)); không dùng dump production.

## Khởi động

```reveal
title: Quyền xem đơn trên Connect kiểm ở đâu?
anchor-server, theo liên kết đọc lại từ database, không theo token (`services/anchor-server/docs/ARCHITECTURE.md:82-85`).
```

## Hiểu

```tour
title: Hai app, hai backend, một lõi
1. connect-app > anchor-server : App Connect gọi REST /api/v1 kèm JWT @ services/anchor-server/README.md :: URL từ EXPO_PUBLIC_API_URL, đóng vào bundle lúc build.
2. anchor-server > tc-services : hỏi đơn, giải ngân, dư nợ qua gRPC @ scripts/dev-start-anchor.sh
3. qc-app > cerify : GraphQL bằng token QC @ services/cerify/graph/directives/qc_operations.go :: URL từ dart-define CERIFY_BASE_URL.
4. cerify > tc-services : chỉ khi có TC_SERVICES_GRPC_ADDR @ services/cerify/internal/infrastructure/server/tcservices_health.go
```

| | App Connect | qc-app |
|---|---|---|
| Công nghệ | Expo 54, React Native 0.81 | Flutter 3.41.6 |
| Cổng local | `8300 + slot` | `8200 + slot` (`scripts/dev-slot-env.sh:60-85`) |
| Thiếu cấu hình | Rơi về production | Rơi về `scm.techcoop.dev` |
| Đăng nhập local | OTP giả, mã cố định | Mã kích hoạt của manager |

| Điều cần nắm | Nguồn |
|---|---|
| Quên `.env.local` là app nói chuyện với production | `anchor-mobile/src/config/env.ts` (repo anchor-app-v2) |
| Ép cập nhật là đường cuối: `APP_MIN_VERSION_IOS` | `services/anchor-server/cmd/server/main.go:61` |

## Làm

### Phần A: app Connect với stack anchor

```lab
title: App Connect nói chuyện với anchor-server trên máy bạn
env: macOS, Docker đang chạy, mentor đã cấp file env cho TARGET=anchor; có Node 20, yarn 1, Xcode hoặc Android Studio; đã clone anchor-app-v2 cạnh tc-api. Lệnh từ `Makefile:437-505`, `scripts/dev-start-anchor.sh` và anchor-mobile/README.md; DEV_SLOT=0 giữ cổng 8300 (`scripts/dev-slot-env.sh:45-53`)
1. Ở gốc tc-api, bật stack anchor với slot 0 để cổng cố định
$ DEV_SLOT=0 make start TARGET=anchor
= Dòng ==> Anchor API:  http://localhost:8300/api/v1, rồi tc-services, anchor-server và zalo-admin báo ready
? "port ... is already in use": dừng stack anchor khác bằng make stop TARGET=anchor, hoặc đổi DEV_SLOT.
2. Kiểm anchor-server sống và xem log nếu cần
$ curl http://localhost:8300/health
$ make logs TARGET=anchor
= /health trả 200; log có anchor-api.log, tc-services.log, zalo-admin.log
? anchor-server trả 500 hoặc 502 cho mọi API khách hàng: kiểm log tc-services (thiếu schema).
3. Trong anchor-app-v2/anchor-mobile, cài thư viện và tạo file env local
$ yarn install
$ cp .env.example .env.local
= Có file .env.local
4. Sửa .env.local: EXPO_PUBLIC_API_URL=http://localhost:8300/api/v1 cho iOS Simulator, hoặc http://10.0.2.2:8300/api/v1 cho Android emulator
= File .env.example ghi sẵn cả hai dạng địa chỉ; chỉ cổng đổi từ 8080 sang 8300
? Máy thật cùng mạng Wi-Fi: dùng IP LAN của Mac, như ghi chú trong .env.example.
5. Lần đầu trên bản clone mới, sinh thư mục ios và android
$ npx expo prebuild
$ cd ios && pod install && cd ..
= Có thư mục ios/ và android/ (cả hai bị gitignore)
6. Terminal 1: chạy Metro và để yên
$ npx expo start --dev-client
= Metro chạy ở cổng 8081
7. Terminal 2: build và mở app (chọn một), không dùng yarn ios
$ make IOS_SIM="iPhone 17" ios
$ make ANDROID_AVD=Pixel_9_Pro android
= App mở DevLauncher rồi vào màn đăng nhập TechCoop Connect
? Simulator tên khác: xcrun simctl list devices rồi đổi IOS_SIM.
8. Đăng nhập bằng một số điện thoại seed cho test (bảng Test Data trong anchor-mobile/e2e/README.md) và mã cố định FakeOTPCode
= Vào màn hình chính; log anchor-server có request /api/v1 với header X-App-Version
? Số chưa đăng ký bị từ chối ngay cả với OTP giả; đó là hành vi đúng.
9. Xong thì dừng stack
$ make stop TARGET=anchor
= Các tiến trình và container của slot 0 dừng
```

### Phần B: qc-app với Cerify local

```lab
title: qc-app ghi một entry khi mất mạng
env: Mentor đã cấp file env cho TARGET=cerify; có Flutter 3.41.6 (hoặc fvm), Android emulator; đã clone qc-app. Lệnh từ `services/cerify/Makefile`, `scripts/dev-start-cerify.sh:104-141`
1. Bật Postgres, Redis, Gotenberg của Cerify
$ cd services/cerify && make up && cd ../..
= docker compose báo các container cerify chạy
2. Ở gốc tc-api, chạy backend và web Cerify với slot 0
$ DEV_SLOT=0 make start TARGET=cerify
= Dòng Backend: http://localhost:8200 và Frontend: http://localhost:3200, rồi "Cerify dev stack is ready"
? "DATABASE_URL missing": thiếu file env của Cerify; báo mentor.
3. Nạp super admin và dữ liệu demo
$ cd services/cerify && make seed-admin && make seed-data && cd ../..
= Có workspace "Demo Fruits Co."
4. Trên web http://localhost:3200, bật QC cho workspace demo, tạo QC profile, template một bước (phát hành), assignment (kích hoạt), rồi tạo mã đăng nhập QC cho profile
= Có một mã 43 ký tự (hoặc QR của nó); assignment ở trạng thái Đã giao
? Hướng dẫn ở /qc-portal/guide; mentor có thể chuẩn bị sẵn.
5. Trong qc-app, chạy trên emulator Android, trỏ vào Cerify của máy
$ flutter pub get
$ flutter run --dart-define=CERIFY_BASE_URL=http://10.0.2.2:8200
= App mở màn đăng nhập
? Lỗi kết nối với http: chưa có công thức đã kiểm, ghi lại lỗi và hỏi mentor.
6. Chọn tab nhập mã của manager, dán mã ở bước 4, rồi check-in vào assignment (`services/cerify/README.md:178-189`)
= Assignment chuyển sang Đang làm trên web
? Cờ CERIFY_CHECKIN_WITH_IMAGE mặc định false nên check-in chỉ cần vị trí.
7. Bật chế độ máy bay trên emulator, ghi một entry cho bước, rồi tắt chế độ máy bay
= Entry hiện trạng thái chờ đồng bộ, rồi tự gửi khi có mạng
8. Trên web, mở assignment và đếm entry
= Đúng một entry, dù app có thể đã gửi lại
```

```reveal
title: Bước 8 chứng minh điều gì?
Gửi lại cùng `clientMutationId` thì server trả entry cũ (`services/cerify/internal/modules/qcportal/assignment/qc_portal_assignment_service_runtime.go:855-873`); thấy hai entry là lỗi đáng báo.
```

### Phần C: thay đổi API có giữ được bản app cũ không

```reveal
title: 1. Đổi tên total_amount thành amount_total.
Không an toàn: bản đang cài vẫn đọc `total_amount`; thêm field mới, giữ field cũ.
```

```reveal
title: 2. Thêm field tuỳ chọn vào input createQcStepEntry.
An toàn nếu server xử lý đúng khi thiếu nó; field bắt buộc thì bản cũ bị từ chối.
```

```reveal
title: 3. Bỏ readQcFieldsFromPhotos khỏi QCOperationAllowed.
Không an toàn: cả operation của bản app đang dùng bị từ chối; cần owner Cerify duyệt.
```

## Kiểm tra

```quiz
? Quên .env.local. App Connect gọi server nào?
- anchor-server local cổng 8080
+ Production app.techcoop.dev
- Không gọi, báo thiếu cấu hình
! Rơi về `https://app.techcoop.dev/api/v1` (`anchor-mobile/src/config/env.ts`).

? OTP_FAKE_ENABLED=true nhưng ENV=dev?
- Chạy, OTP giả cho số đã seed
- Chạy, gửi OTP thật qua Zalo
+ Từ chối khởi động
! OTP giả chỉ cho `local`, `test` (`services/anchor-server/internal/container/container.go:160-172`).

? Đăng nhập qc-app vào Cerify local bằng OTP?
+ Thất bại, SMS tắt
- Được, mã cố định như anchor
- Được, mã in ra log
! Dùng mã kích hoạt của manager (`services/cerify/README.md:164-165`).

? PR đổi kiểu field bản 1.9.0 đang đọc. Việc đầu?
- Merge rồi nâng phiên bản tối thiểu
+ Giữ field cũ, thêm field mới
- Ghi release note để khách cập nhật
! Bản đã phát hành vẫn trên máy khách (`arch:services/techcoop-connect-app.md:4-6`).
```

## Đọc thêm

- `connect-app:anchor-mobile/README.md`: khi app không gọi được backend.
