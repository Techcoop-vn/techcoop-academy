---
id: svc-ai-groot
title: "ai-service và Groot: AI trong hệ thống"
level: theory
kind: concept
minutes: 9
roles: [backend, devops, pm]
prereq: [integration-patterns]
summary: Hai cách AI đi vào hệ thống TechCoop. ai-service là năng lực AI không trạng thái mà chỉ tc-services gọi; Groot là trợ lý trên Slack chỉ điều phối, còn câu trả lời và quyền nằm ở hệ thống sở hữu dữ liệu. Nguyên tắc 28, known deviation 7, và một lab chạy test của ai-service.
owner_team: ai-groot
verified: 2026-12-02
goals:
  - Nói được ai-service làm gì, không làm gì, và vì sao chỉ tc-services được gọi nó
  - Đặt đúng chỗ cho một tính năng AI mới theo nguyên tắc 28, và nhận ra một known deviation 7 trong code
  - Kể các thành phần của Groot và chỉ ra phần nào Groot sở hữu, phần nào thuộc agent của miền
  - Chạy test và kiểm tra khoá phiên bản pipeline của ai-service trên máy
sources:
  - arch:services/ai-service.md
  - arch:services/groot.md
  - arch:principles.md
  - services/ai-service/CLAUDE.md
  - services/groot/README.md
---

## Khởi động

```reveal
title: tc-services biết ai đang gọi nó bằng cách nào?
Tên trong client certificate gRPC mTLS (`arch:services/tc-services.md:14-20`); ai-service là chỗ duy nhất gọi ra không mTLS.
```

```reveal
title: Ticket chạm known deviation thì làm gì?
Kéo code về phía bản đồ, không đi xa thêm (`arch:system-map.md:164-165`).
```

## Hiểu

```map
focus: tc-services, ai-service, model, groot, frappe, farmhub, employee
caption: ai-service chỉ nhận lời gọi từ tc-services. Groot chuyển câu hỏi Slack cho agent ở Frappe hoặc FarmHub.
```

| | ai-service | Groot |
|---|---|---|
| Là gì | AI không trạng thái sau gRPC (`arch:services/ai-service.md:3-6`) | Trợ lý Slack, điều phối agent (`arch:services/groot.md:3-7`) |
| Ai gọi | Chỉ tc-services (`arch:services/ai-service.md:12-17`) | Nhân viên qua Slack |
| Giữ dữ liệu gì | Không gì (`services/ai-service/CLAUDE.md:19`) | Định tuyến, lịch sử; không nghiệp vụ (`arch:services/groot.md:13-14`) |
| Ai quyết quyền | tc-services | Frappe cho HR, FarmHub cho thương mại |
| Chạy ở đâu | Container mỗi stack FarmHub | AWS Lambda, SQS, AgentCore (`arch:services/groot.md:8-12`) |

### 1. ai-service: năng lực, không quyết định

```layers
title: Một lời gọi ExtractDocument đi qua các tầng của ai-service
Transport :: gRPC servicer ~ services/ai-service/src/ai_service/transport/server.py
Ứng dụng :: ExtractionService ~ services/ai-service/src/ai_service/extraction/service.py
Pipeline :: Registry ~ một thư mục mỗi loại tài liệu
Provider :: PydanticAIExtractor ~ chỗ duy nhất import pydantic_ai
```

```facts
title: Pipeline: prompt + schema Pydantic + cấu hình model
4 :: pipeline: đăng ký kinh doanh, CCCD, đơn thành viên, báo cáo tài chính
2 :: việc cùng lúc mặc định
3 / 2 :: lần gọi tối đa: sai schema / lỗi tạm
```

| Hành vi | Code |
|---|---|
| `br-v1`: Gemini, temperature 0, hạn 30 giây | `services/ai-service/src/ai_service/extraction/pipelines/business_registration/version.yaml:1-10` |
| Khoá `versions.lock`; CI chạy `ai-service check-versions` | `services/ai-service/scripts/ci.sh:26` |
| Đầy thì từ chối `OVERLOADED`, không xếp hàng | `services/ai-service/src/ai_service/extraction/service.py:147-148` |
| `AI_SERVICE_ADDR` rỗng thì tắt | `services/tc-services/internal/shared/config/config.go:265` |
| Deviation 9: `insecure.NewCredentials()`, chung mạng nội bộ | `arch:system-map.md:198-205` |

| Tài liệu nói | Code làm | Bằng chứng |
|---|---|---|
| Định tuyến theo `OCR_AI_SERVICE_TYPES` | Biến không có; worker tự ánh xạ | `services/tc-services/internal/document/application/ai_extraction_worker.go:93-94` |
| JWT audience `farmhub` | Dùng `farmhub-a2a` | `services/farmhub/internal/modules/chat/handlers/agent_auth.go:74` |

### 2. Nguyên tắc 28 và known deviation 7

> [!rule] Nguyên tắc 28: mọi lời gọi model đi qua ai-service (`arch:principles.md:93-97`)

| Theo luật | Hôm nay (deviation 7, `arch:system-map.md:185-189`) |
|---|---|
| Năng lực mới là thao tác gRPC trong ai-service | tc-services, FarmHub, FarmNet, FarmLink, FarmGate, Groot, Frappe gọi model thẳng |

### 3. Groot chỉ điều phối

| Groot sở hữu | Không thuộc Groot |
|---|---|
| Định tuyến: chọn miền hoặc hỏi lại (`services/groot/README.md:699-702`) | Quyền HR: Frappe (`services/groot/README.md:3-6`) |
| Lịch sử, biên nhận trong DynamoDB (`services/groot/README.md:1656-1659`) | Quyền thương mại: FarmHub |
| Groot Reviewer `groot.techcoop.dev` (`services/groot/README.md:486-492`) | Miền mới: agent ở hệ thống sở hữu (`arch:services/groot.md:18-19`) |

## Làm

```lab
title: Test và khoá phiên bản pipeline của ai-service
env: macOS, đã clone `tc-api`, đã cài uv
1. Cài dependency đã khoá
$ cd services/ai-service && make sync
= uv tạo môi trường ảo và cài đúng phiên bản trong uv.lock
? uv báo thiếu Python: cần Python 3.13.
2. Chạy toàn bộ test
$ make test
= pytest chạy hết thư mục tests, tất cả pass
3. Kiểm khoá phiên bản pipeline như CI
$ uv run ai-service check-versions
= Không in gì, mã thoát 0
4. Sửa thử một chữ trong prompt extract_v1.md của business_registration, chạy lại bước 3
$ uv run ai-service check-versions
= In br-v1 ra stderr, mã thoát 1
5. Hoàn tác sửa đổi
$ git checkout -- src/ai_service/extraction/pipelines/business_registration/prompts/extract_v1.md
= check-versions sạch trở lại
```

Test không gọi model thật (`services/ai-service/CLAUDE.md:32`).

```reveal
title: 1. Vì sao CI chặn prompt sửa mà không đổi khoá?
Để reviewer thấy pipeline đã đổi; một chữ có thể làm tụt độ chính xác (`services/ai-service/README.md:55-60`).
```

```reveal
title: 2. FarmHub muốn tóm tắt ghi chú gặp khách bằng AI. Đặt ở đâu?
Thao tác mới trong ai-service, tc-services gọi; FarmHub quyết ai xem, lưu ở đâu.
```

## Kiểm tra

```quiz
? Ai được gọi ai-service?
- Mọi service có AI, qua mTLS
- FarmHub và tc-services
+ Chỉ tc-services, trong mạng riêng
! Không mã hoá chỉ chấp nhận khi không bên gọi khác (`arch:system-map.md:198-205`).

? Hai việc trích xuất đang chạy, việc thứ ba tới?
+ Từ chối ngay, lý do OVERLOADED
- Xếp hàng chờ
- Gửi thẳng Gemini, bỏ giới hạn
! Semaphore mặc định 2 (`services/ai-service/src/ai_service/transport/server.py:84`).

? PR gọi Gemini thẳng trong FarmNet. Nhận xét?
- Hợp lệ, FarmNet sở hữu chứng từ
- Hợp lệ nếu key để Key Vault
+ Mở rộng deviation 7; nên vào ai-service
! Sở hữu dữ liệu không cho quyền giữ key (`arch:principles.md:93-97`).

? Muốn Groot trả lời về đơn xuất khẩu?
- Thêm tool đọc database FarmGate
- Cho Groot gọi tc-services
+ Agent trong FarmGate, Groot định tuyến tới
! Miền mới là agent ở hệ thống sở hữu (`arch:services/groot.md:18-19`).
```

## Đọc thêm

- `services/ai-service/CLAUDE.md`: ranh giới, lệnh, biến môi trường.
- `services/groot/README.md`: phần Architecture.
- `arch:system-map.md`: Known deviations 7 và 9.
