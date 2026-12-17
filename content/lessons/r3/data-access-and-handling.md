---
id: data-access-and-handling
title: "Dữ liệu warehouse: quyền, bản chụp production, luật xử lý"
level: practice
kind: reference
minutes: 9
roles: [data]
prereq: [first-week, cp-khung]
summary: Ngoại lệ có ghi của luật không đưa dữ liệu production về laptop - luồng dev của Data chạy trên bản chụp warehouse production đêm qua. Quyền cần có, dữ liệu nằm ở đâu trên máy, bốn luật xử lý, và bản ký nhận với mentor trước ngày 30.
owner_team: data
verified: 2026-12-02
goals:
  - Nói được make dev-pull lấy gì, từ đâu, bằng quyền nào, và đặt dữ liệu ở đâu trên máy
  - Chỉ ra loại dữ liệu cá nhân có trong bản chụp và chỗ nó không có
  - Xử lý đúng năm tình huống hay gặp (ảnh chụp cho ticket, hỏi AI, chia sẻ kết quả, đổi máy, xong việc)
  - Ký nhận bốn luật với mentor trước ngày 30, trước khi làm lab dbt đầu tiên
sources:
  - dwh:dev/README.md
  - dwh:dev/dev.sh
  - dwh:README.md
  - dwh:warehouse-v2/README.md
  - arch:principles.md
---

## Khởi động

```reveal
title: Bài Tuần đầu nói gì về dump production trên laptop?
Không tải dump có dữ liệu cá nhân về laptop để học; luồng dev warehouse của Data là ngoại lệ duy nhất.
```

```reveal
title: Nhóm Entra warehouse-dev cho bạn quyền gì?
Chỉ đọc (Storage Blob Data Reader) một container bản chụp đêm, không cần VPN (`dwh:dev/README.md:119-121`, `dwh:dev/README.md:124`).
```

```reveal
title: Warehouse có môi trường dev hay preprod dùng chung không?
Không: chỉ có production và bản sao trên máy từng người, không build theo PR (`dwh:dev/README.md:96-98`).
```

## Hiểu

### Bản chụp đi từ production về máy bạn

```facts
title: Bản chụp đêm, container warehouse-v2-dev-snapshot
02:00 :: giờ Việt Nam, job backup dump
3 ngày :: blob tự xoá trên Azure
! Không hạn :: bản trên máy, tới make dev-clean
```

Nguồn: `dwh:dev/README.md:198-202`, `dwh:dev/README.md:190`.

```seq
title: make dev-pull đưa bản chụp production về máy
actors: you=Bạn | sh=dev.sh | blob=Blob dev-snapshot | pg=Postgres local | ss=Superset local
you -> sh: make dev-pull @ dwh:Makefile:73-75 :: Target gọi dev/dev.sh pull.
sh -> blob: az login, đọc latest/MANIFEST.json @ dwh:dev/dev.sh:81-93 :: Đọc không được: chưa ở warehouse-dev, hoặc bản chụp đang được chép lại.
blob --> sh: hai file dump và checksum
note sh: Kiểm sha256 từng file; sai thì dừng
sh -> pg: restore vào warehouse_snapshot @ dwh:dev/dev.sh:246-247 :: Số dòng một bảng lệch số backup là dừng.
sh -> pg: tạo warehouse_dev, khoá snapshot @ dwh:dev/dev.sh:249-252 :: dbt build vào warehouse_dev; warehouse_snapshot chỉ đọc, làm mốc.
sh -> ss: khôi phục dashboard, mở :8088 @ dwh:dev/dev.sh:253-254 :: Tài khoản người khác tắt, cảnh báo không gửi (`dwh:dev/README.md:110-112`).
```

| Dữ liệu production trên máy | Là gì | Mất khi nào |
|---|---|---|
| `dev/.data/dumps/` trong repo | Dump tải về, gitignore (`dwh:dev/dev.sh:22-23`) | `make dev-clean`; pull mới chỉ xoá dump cũ hơn (`dwh:dev/dev.sh:117-120`) |
| Volume Docker Postgres local | `warehouse_snapshot`, `warehouse_dev`, `superset` (`dwh:dev/README.md:102-108`) | `make dev-clean` |
| Kết quả tự xuất | CSV, ảnh chụp, đoạn chép vào chat | Không bao giờ, trừ khi bạn xoá |

### Trong bản chụp có dữ liệu cá nhân nào

Bản chụp là toàn bộ warehouse production: landing, `ext_*`, schema `frozen` và bốn lớp dbt (`dwh:dev/README.md:106`).

| Có | Không có |
|---|---|
| Tên khách, mã số thuế, tên AM ở mart, báo cáo | Số tài khoản, SWIFT, 13 cột định danh, ngân hàng (`dwh:warehouse-v2/README.md:133-135`) |
| Email, điện thoại, mã số thuế trong `frozen` (`dwh:warehouse-v2/README.md:590-595`) | Mật khẩu kết nối Superset production, xoá khi restore (`dwh:dev/dev.sh:189-192`) |
| Báo cáo tài chính cho nhà đầu tư (`dwh:warehouse-v2/README.md:591`) | |

### Bốn luật

Nguyên văn ở `dwh:dev/README.md:186-194` và `dwh:CLAUDE.md:98`.

| Luật | Việc hằng ngày |
|---|---|
| 1. Xong việc thì `make dev-clean` | Docker tắt thì volume **không** bị xoá (`dwh:dev/dev.sh:378-384`) |
| 2. Không chép dump hay database dựng từ dump đi đâu | Không đám mây, chat, máy khác; kể cả iCloud Desktop |
| 3. Không ảnh chụp có dữ liệu cá nhân trong ticket | Che tên, mã số thuế, email; hoặc chụp số tổng |
| 4. Không trỏ vào production bằng thông tin đăng nhập local | Cổng chỉ mở `127.0.0.1` (`dwh:dev/README.md:193-194`); profile dbt không có production (`dwh:CLAUDE.md:40-41`) |
| Hệ quả luật 2: dán dữ liệu khách vào prompt AI | Là chép ra ngoài (`arch:principles.md:93-97`); chỉ hỏi SQL, schema, lỗi |

### Khi không cần dữ liệu thật

| Lệnh | Dùng khi | Giới hạn |
|---|---|---|
| `make synthetic-review` | Dữ liệu bịa, không Azure, không Docker (`dwh:dev/README.md:3-12`) | Chỉ một nhánh doanh thu CRM3S (`dwh:dev/README.md:39-43`) |
| `make dbt-compile` | Chỉ đọc SQL hay compile (`dwh:Makefile:118-120`) | Không chạm database |

## Làm

### Năm tình huống

```reveal
title: 1. dev-diff ra 12 dòng mới. Reviewer muốn bằng chứng trong PR.
Dán số đếm và cột thay đổi `make dev-diff` in ra, hoặc dòng đã che; PR là ra khỏi máy, luật 2 và 3 cùng áp.
```

```reveal
title: 2. Một câu SQL chạy sai, muốn hỏi AI. Gửi gì?
SQL, tên bảng và cột, thông báo lỗi, dữ liệu bịa cùng dạng; kết quả có dữ liệu khách thì không.
```

```reveal
title: 3. AM nhờ xuất danh sách khách quá hạn, gửi qua Zalo.
Từ chối theo luật 2; AM xem dashboard production theo vai trò (`dwh:superset-assets/README.md:71-72`), không việc vận hành nào dựa vào warehouse (`arch:principles.md:38-40`).
```

```reveal
title: 4. Thứ Sáu xong ticket. Trên máy còn gì?
Còn nguyên dump và ba database; chạy `make dev-clean` khi Docker bật, dòng cuối phải là "clean.", ảnh và CSV tự xoá.
```

```reveal
title: 5. dev-pull không đọc được MANIFEST.json. Xin dump đồng nghiệp?
Không; chưa ở warehouse-dev, bản chụp đang chép (thử lại sau 5 phút), hoặc job đêm hỏng (`dwh:dev/README.md:207-208`).
```

### Ký nhận với mentor

Làm cùng mentor trước ngày 30, trước [lab dbt đầu tiên](#l-lab-dbt-model).

```check
title: Ký nhận luật dữ liệu warehouse
- [ ] Đã đọc hết mục Data handling của dwh dev/README :: dwh:dev/README.md:186-194
- [ ] Nói lại được ba chỗ dữ liệu production nằm trên máy
- [ ] Repo không nằm trong vùng đồng bộ đám mây :: iCloud, Google Drive, OneDrive
- [ ] Đã chạy make dev-clean thử, thấy dòng "clean." :: Docker phải đang chạy
- [ ] Không dán dữ liệu khách vào prompt AI, chat, ticket, PR
- [ ] Lỗi quyền thì hỏi mentor, rồi người quản trị hạ tầng
- [ ] Mentor xác nhận, ghi ngày vào tracker onboarding
```

## Kiểm tra

```quiz
? make dev-pull tải dữ liệu từ đâu, bằng quyền nào?
- Database production, qua VPN
+ Container bản chụp đêm, tài khoản Azure của bạn
- Máy đồng nghiệp đã pull, qua ổ mạng
! `az login` bằng tài khoản bạn, đọc `warehouse-v2-dev-snapshot`.

? Blob tự xoá sau 3 ngày. Bản trên laptop?
- Cũng tự xoá sau 3 ngày
+ Còn tới khi chạy make dev-clean
- Tự xoá khi make dev-pull lần sau
! Pull lần sau chỉ xoá dump cũ hơn.

? Thứ nào chắc chắn không có trong bản chụp?
- Email công việc của AM trong frozen
- Mã số thuế khách trong bảng mart
+ Số tài khoản ngân hàng trên hoá đơn
! Role warehouse không được đọc cột số tài khoản, SWIFT.

? make dev-clean khi Docker đang tắt thì sao?
+ Volume không bị xoá, lệnh báo lỗi
- Xoá hết, Docker không liên quan
- Chỉ xoá Superset, Postgres còn
! `docker compose down -v` cần Docker chạy.

? Nhờ AI tìm vì sao model trùng dòng. Cách nào đúng luật?
- Dán 20 dòng kết quả, chỉ tạm trong chat
- Dán kết quả, xoá tên, giữ mã số thuế
+ Dán SQL, schema và dữ liệu bịa
! Dán dòng thật vào chat AI là chép ra ngoài.
```

## Đọc thêm

- `dwh:dev/README.md`: đọc hết trước lần `make dev-pull` đầu.
- `dwh:warehouse-v2/README.md:590-595`: bảng `frozen` giữ dữ liệu cá nhân.
- `dwh:dev/dev.sh`: `cmd_pull` và `cmd_clean` làm gì với máy bạn.
