---
id: flow-kyc-document-story
title: Tải và đọc giấy tờ khách hàng bằng AI
level: theory
kind: flow
minutes: 10
roles: [backend, mobile, frontend, qa]
prereq: [flow-am-day-story, credit-layers-story]
scene: kyc-document-system
summary: Bước thẩm định giấy tờ (E-KYC) ở phần Business, giờ đi qua code. Backend xin chỗ tải lên, tc-services kiểm luật và ký link SAS chỉ tạo trong 900 giây, app tải thẳng lên Blob, xác nhận làm tc-services kiểm file thật, một worker gửi file cho ai-service đọc, kết quả báo bằng sự kiện document-events. Tình huống là một dòng log làm lộ số căn cước.
owner_team: tc-services
verified: 2026-12-02
goals:
  - Kể năm bước của một giấy tờ từ lúc xin tải lên tới lúc có sự kiện, và hệ thống làm mỗi bước
  - Nói được bốn luật tc-services kiểm khi xin tải lên và hai thứ nó kiểm khi xác nhận
  - Giải thích vì sao trích xuất chạy nền theo job và sự kiện chỉ mang mã, không mang nội dung
  - Chạy các test của Document service chặn file khai sai định dạng và kiểm thời hạn của worker
sources:
  - services/tc-services/internal/document/application/service.go
  - services/tc-services/internal/document/application/ai_extraction_worker.go
  - services/tc-services/proto/document/v1/document.proto
  - arch:system-map.md
  - arch:principles.md
---

## Làm

### Lab: các test chặn file xấu và giữ thời hạn trích xuất

Không cần Docker, secret hay dữ liệu thật: storage, repository, ai-service đều là bản giả.

```lab
title: Chạy test Document service của tc-services
env: đã clone `tc-api`, có Go theo `services/tc-services/go.mod`; chạy trong `services/tc-services`; cờ `-race -v` theo `services/tc-services/Makefile:42-43`
1. Test kiểm byte đầu của file
$ go test -race -v -run TestContentMatchesFileFormat ./internal/document/domain/
= ok; trong bảng ca có "docx renamed to pdf" và "png bytes as jpg", cả hai đều bị coi là không khớp
2. Test bốn luật khi xin tải lên
$ go test -race -v -run TestRequestUpload_ValidationAndNormalizedDocumentIdentity ./internal/document/application/
= ok; 8 subtest lỗi (thiếu khách, khách không phải UUID, sai định dạng, size 0, size 52428801, sai loại...) và 2 subtest thành công cho farmhub và anchor
? Thêm -count=1 nếu Go báo (cached) mà bạn muốn chạy lại thật.
3. Test thời hạn của worker trích xuất
$ go test -race -v -run 'TestAIExtractionWorker(UsesShortDeadlineForIdentityTypes|RoutesFinancialStatementsWithLongDeadline)' ./internal/document/application/
= ok; giấy đăng ký kinh doanh được 40 giây, báo cáo tài chính 190 giây
4. Sửa thử luật kích thước để thấy test bắt được
$ go test -race -v -run TestRequestUpload_ValidationAndNormalizedDocumentIdentity ./internal/document/application/
= Sau khi tạm đổi `fileSize > s.maxFileSize` thành `fileSize > s.maxFileSize+1` ở `service.go`, subtest "oversize" đỏ. Hoàn tác thay đổi rồi chạy lại cho xanh.
```

### Trace trong code

```reveal
title: 1. Khai jpg nhưng tải png. Bước nào phát hiện?
Bước xác nhận so 512 byte đầu với định dạng đã khai, không khớp thì xoá file (`services/tc-services/internal/document/application/service.go:605-617`).
```

```reveal
title: 2. Vì sao ký link SAS trước rồi mới ghi bản ghi?
Ghi trước mà ký hỏng thì bản ghi `new` nằm lại mãi (`services/tc-services/internal/document/application/service.go:202-208`).
```

```reveal
title: 3. Sự kiện trích xuất xong có số căn cước không?
Không, chỉ mang mã như `document_id`, `customer_id` (`services/tc-services/internal/document/events/document_status.go:16-23`); dữ liệu cá nhân đọc qua service sở hữu (`arch:principles.md:82-84`).
```

## Kiểm tra

```quiz
? Ảnh CCCD 3 MB đi đường nào?
- App qua backend, rồi gRPC
+ App thẳng lên Azure Blob bằng SAS
- App vào Postgres dạng bytea
! gRPC chỉ mang thông tin file (`arch:system-map.md:90-94`).

? Link SAS tải lên cho phép gì?
- Đọc và ghi trong 15 phút
- Ghi đè file cũ cùng tên
+ Chỉ tạo file mới, trong 900 giây
! `sas.BlobPermissions{Create: true}` (`services/tc-services/internal/document/infrastructure/storage/azure_blob.go:87-98`).

? Upload xong, màn hình vẫn "đang xử lý". Vì sao?
- Xác nhận đang chờ ai-service
+ Job trích xuất chạy nền
- Service Bus giữ file chờ
! Worker nhận job mỗi 2 giây (`services/tc-services/internal/document/application/ai_extraction_worker.go:33-60`).

? Xin trích xuất "sao kê ngân hàng". Kết quả?
- ai-service đọc theo pipeline chung
+ Job thất bại document_unreadable
- tc-services tự gọi mô hình AI
! Worker chỉ ánh xạ ĐKKD, CCCD, đơn thành viên, hai loại báo cáo tài chính (`services/tc-services/internal/document/application/ai_extraction_worker.go:92-118`).
```

## Đọc thêm

- `services/tc-services/internal/document/application/service.go`: luật tải lên và kiểm file.
- `arch:system-map.md`: mục Files, ai được đọc container nào.
