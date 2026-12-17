---
id: adv-cross-service-change
title: Làm một thay đổi xuyên service đúng quy trình
level: advanced
kind: concept
minutes: 14
roles: [backend, odoo, frontend, mobile, data, qa, devops, pm]
prereq: [architecture-principles]
summary: Khung kiểm chứng của repo kiến trúc áp vào một thay đổi thật - phân loại trivial hay cần alignment, Job rồi Approach rồi Details, duyệt kế hoạch trước code, tìm consumer ngoài repo, chọn kiểm tra theo rủi ro, mức bằng chứng và PR stack. Bài tập phân loại năm thay đổi.
owner_team: platform
verified: 2026-12-14
goals:
  - Phân loại một thay đổi là trivial hay cần alignment bằng ngưỡng 500 dòng và danh sách vùng rủi ro
  - Viết được ba câu Job, Approach, Details cho một thay đổi và nói vì sao phải chốt theo thứ tự đó
  - Liệt kê nơi phải tìm consumer khi đổi contract hoặc dữ liệu lưu trữ, gồm cả datawarehouse
  - Gọi đúng mức của một bằng chứng và dùng đúng bốn kết quả passed, failed, blocked, not run
sources:
  - arch:verification.md
  - arch:principles.md
  - plugins:plugins/techcoop-workflow/skills/pr-readiness/references/review-routing.md
  - plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md
---

> [!note] Với Product bài này tự chọn; học ở [Job → Approach → Details ở độ sâu Product](#l-pm-job-approach-details).

## Khởi động

```reveal
title: 1. Khi nào được làm breaking change cho một contract?
Khi producer và mọi consumer deploy cùng nhau ([33 nguyên tắc kiến trúc](#l-architecture-principles)); consumer không cùng nhịp như app mobile thì giữ tương thích ngược (`arch:principles.md:32-37`).
```

```reveal
title: 2. Contract gRPC đổi. Định nghĩa mới cập nhật ở đâu?
Trong chính PR đó: protobuf, OpenAPI hoặc schema sự kiện (`arch:principles.md:29-31`).
```

```reveal
title: 3. Owner dữ liệu không trả lời. Được tự tính đáp án thay?
Không: nguyên tắc 8 cấm fallback tính ra đáp án khác (`arch:principles.md:25-26`).
```

## Hiểu

Khung `arch:verification.md` dùng khi lên kế hoạch, làm hay review tính năng ở mọi service (`arch:verification.md:3-7`). ship-ready đọc nó ở bước đầu để phân loại (`plugins:plugins/techcoop-workflow/skills/ship-ready/SKILL.md:72-75`).

```tree
title: Một thay đổi đi qua khung kiểm chứng
Một thay đổi | phân loại cả PR hoặc stack trước khi code
  Trivial | nhỏ, đảo ngược được, chỉ hiển thị
    Kiểm tra theo luật repo | vẫn test, vẫn review
  Cần alignment | trên 500 dòng, vùng rủi ro, hoặc không chắc
    Job | ai cần gì, kết quả quan sát được
      Approach | sửa nguyên nhân, năng lực có sẵn
        Details | chủ dữ liệu, consumer, bảo mật, rollout
          Trước khi code | không thấy thì chặn hay qua
            Chọn kiểm tra theo rủi ro | rủi ro sang bằng chứng
              Bằng chứng có mức | passed, failed, blocked, not run
```

| Khái niệm | Luật | Nguồn |
|---|---|---|
| Phân loại | Trên 500 dòng không phải test luôn cần alignment, không chia nhỏ để né | `arch:verification.md:11-25`, `arch:verification.md:42-50` |
| Consumer | Tìm mọi repo; repo chưa tìm là lỗ hổng | `arch:verification.md:79-92`, `arch:verification.md:94-112` |
| Stack | Phân loại theo tổng cả stack | `arch:verification.md:147-170` |

### Trước khi code: ba câu phải viết ra

| Câu | Ví dụ trả lời tốt | Nguồn |
|---|---|---|
| Tra cứu không thấy hoặc lỗi thì sao? | "Không thấy role thì chặn 403" | `arch:verification.md:58-62` |
| Con số lấy từ đâu? | Snapshot được phép; seed ghi là ước lượng | `arch:verification.md:63-65` |
| Ai đọc dữ liệu này ngoài repo? | "Tìm tc-api, datawarehouse, qc-app: 2 chỗ" | `arch:verification.md:79-92` |
| Mặc định cho qua (fail-open) | Là quyết định, ghi trong **Review requested** | `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:80-82` |

### Rủi ro sang bằng chứng

| Thay đổi chạm (`arch:verification.md:100-112`; bảng đủ có thêm upload, giao diện, hạ tầng, AI) | Nguyên tắc | Bằng chứng nên có |
|---|---|---|
| Luật nghiệp vụ, sở hữu | 5–8, 11 | Hành vi ở owner, cả khi owner sập |
| Contract API, sự kiện | 9–10, 13 | Producer và consumer; thứ tự rollout |
| Dữ liệu lưu trữ, migration | 5, 29 | Tổng trước sau; idempotent; warehouse thấy |
| Tiền, tín dụng | 5, 12, 27, 29 | Số kỳ vọng so số lưu; đồng tiền hai vế |
| Danh tính, quyền | 20–23, 25 | Sai người, sai role; test lời từ chối |
| Sự kiện, job, webhook | 9–10, 13, 24, 29 | Trùng, lỗi, replay, phục hồi |

### Mức bằng chứng

| Mức | Chứng minh được |
|---|---|
| Đọc code | Code có vẻ làm gì |
| Báo cáo tác giả, CI | Người khác nói đã kiểm |
| Reviewer tự chạy lại | Kết quả ở revision đã ghi |
| Luồng thật, integration | Hành vi đường đã chạy |
| Môi trường đã deploy (`arch:verification.md:128-140`) | Hành vi ở phiên bản có tên |
| Test có mock | Không chứng minh lưu trữ, migration (`arch:verification.md:117-120`) |

### Định tuyến review

| Đường pr-readiness đề xuất (`plugins:plugins/techcoop-workflow/skills/pr-readiness/references/review-routing.md:5-9`) | Khi nào |
|---|---|
| Chỉ review code | Theo quyết định, contract đã có |
| Hỏi chủ domain | Diễn giải trong thiết kế đã có |
| Người review PR quyết định | Contract mới, nghĩa tài chính, chủ dữ liệu, auth |
| Số dòng không thay đọc diff | Một dòng đổi quyền có thể đổi thiết kế (`plugins:plugins/techcoop-workflow/skills/pr-readiness/references/review-routing.md:13`) |

## Làm

Phân loại từng thay đổi: trivial hay alignment, vùng rủi ro, đường review, một bằng chứng bắt buộc.

| # | Thay đổi | Dòng |
|---|---|---|
| 1 | Sửa chính tả nhãn nút FarmHub web | 2 |
| 2 | Thêm field protobuf tc-services cho FarmHub | 80 |
| 3 | Migration FarmGate điền lại số tiền hoá đơn | 150 |
| 4 | Không thấy role thì cho đi tiếp | 12 |
| 5 | Đổi tên package Go, 30 file | 640 |

```reveal
title: Đáp án
| # | Phân loại | Đường review | Bằng chứng bắt buộc |
|---|---|---|---|
| 1 | Trivial | Chỉ review code | Ảnh màn hình; i18n kiểm ở CI, không ở pre-commit (`services/bizapp_next/package.json:28`, `scripts/ci/run-pre-commit.py:363-366`) |
| 2 | Alignment: contract | Review code nếu đã chốt | CI chạy lane FarmHub, Anchor, Cerify khi `services/tc-services/proto/` đổi (`scripts/ci/change-routing/contract-inputs.tsv:21-25`); số field liên tiếp (`tc-api:CLAUDE.md:133`) |
| 3 | Alignment: migration, tiền | Người review quyết định | Tổng trước sau, idempotent (`arch:verification.md:104`); SQL có guard (`services/farmgate/CLAUDE.md:98-99`); rollback (`plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:87-89`) |
| 4 | Alignment: auth, fail-open | Người review quyết định | Nêu thành quyết định (`arch:verification.md:58-62`); test từ chối (`arch:verification.md:107`) |
| 5 | Alignment: trên 500 dòng | Review code sau khi đồng ý | Không chia nhỏ né ngưỡng (`arch:verification.md:11-13`) |
```

## Kiểm tra

```quiz
? PR 520 dòng không phải test, chỉ đổi tên biến?
- Trivial, không đổi hành vi
- Trivial nếu tách hai PR
+ Cần alignment, vượt 500 dòng
! Không chia nhỏ để né ngưỡng (`arch:verification.md:11-13`).

? Thiếu biến cấu hình thì request đi tiếp. Làm gì?
- Không cần, production đủ biến
+ Nêu là quyết định trong Review requested
- Thêm log cảnh báo là đủ
! Âm thầm cho qua là quyết định (`arch:verification.md:58-62`, `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/pr-body.md:80-82`).

? Đổi nghĩa cột, tc-api không ai đọc. Đủ chưa?
- Đủ, mọi service ở monorepo
- Đủ, nếu CI mọi lane xanh
+ Chưa, tìm cả warehouse, báo cáo, app
! Repo chưa tìm là lỗ hổng (`arch:verification.md:79-92`).

? CI xanh với mock repository. Bằng chứng mức nào?
- Môi trường đã deploy, CI chạy container
+ Báo cáo CI; chưa chứng minh migration
- Luồng native, vì chạy đúng code
! Lưu trữ cần integration thật (`arch:verification.md:117-120`, `arch:verification.md:128-140`).
```

## Đọc thêm

- `arch:verification.md`: nguồn cả bài, đọc trước review xuyên service đầu tiên.
- `plugins:plugins/techcoop-workflow/skills/pr-readiness/references/review-routing.md`: ba đường review.
- `arch:principles.md`: số nguyên tắc bảng rủi ro trỏ tới.
