---
id: lab-observability
title: Tìm log, trace và cảnh báo của một request
level: practice
kind: lab
minutes: 15
roles: [backend, devops, qa, odoo]
prereq: [integration-patterns, lab-setup-tc-api]
summary: Vì sao log.Printf không tới SigNoz, một request để lại log, trace và metric thế nào, tên service trên SigNoz đổi theo môi trường, tìm một request bằng trace id, cảnh báo và dashboard PostHog được lưu dưới dạng code. Lab chỉ đọc trên SigNoz.
owner_team: platform
verified: 2026-11-26
goals:
  - Giải thích vì sao một dòng log.Printf không xuất hiện trên SigNoz, còn một dòng logger.ErrorContext thì có
  - Tìm đúng tên service trên SigNoz trước khi lọc, rồi đi từ một dòng log lỗi tới trace của nó qua trace_id
  - Đọc một file alerts.production.json và nói được cảnh báo đó lọc gì, gửi về kênh Slack nào
  - Nói được vì sao merge một file cảnh báo hay dashboard PostHog không đổi gì trên SigNoz hay PostHog
sources:
  - tc-api:CLAUDE.md
  - docs/observability-alerts.md
  - docs/observability-posthog.md
  - services/shared/logger/logger.go
  - services/shared/observability/otel_setup.go
  - plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md
---

## Khởi động

```reveal
title: Stack e2e có gửi log, trace lên SigNoz không?
Không: e2e không có endpoint SigNoz, tc-services chỉ bật OTel khi `OTEL_ENABLED=true` (`services/tc-services/internal/shared/config/config.go:201`).
```

## Hiểu

Một request để lại log, trace (chuỗi span) và metric, đi qua OpenTelemetry (OTel) tới SigNoz Cloud.

```seq
title: Dấu vết của một lỗi 500 ở tc-services
actors: bff=farmhub | tcs=tc-services | otel=OTel SDK | sz=SigNoz | slack=Slack
bff -> tcs: gRPC ListOrders @ services/tc-services/cmd/server/main.go:803 :: otelgrpc mở span cho mỗi RPC, nối span farmhub.
tcs -> otel: span lỗi + log có trace_id @ services/tc-services/internal/shared/interceptor/critical_error.go:71-82 :: Span đặt Error, log "internal server error" kèm trace_id.
tcs -> otel: đếm grpc.internal_errors.total @ services/tc-services/cmd/server/main.go:267
otel ->> sz: OTLP/HTTP, header ingestion key @ services/shared/observability/otel_setup.go:46 :: Kèm service.name và deployment.environment.
tcs --> bff: codes.Internal @ services/tc-services/internal/shared/interceptor/critical_error.go:89
note sz, slack: Rule cảnh báo lưu trong repo, áp tay lên SigNoz
sz ->> slack: kênh của rule @ services/farmnet/observability/alerts.production.json:51-52
```

### Log nào tới SigNoz

| Ai log | Tới SigNoz | Bằng chứng |
|---|---|---|
| Logger chung (zap tee `otelzap`) | luôn | `services/shared/logger/logger.go:15-46` |
| tc-services | luôn | `services/tc-services/cmd/server/main.go:235` |
| farmhub, logger riêng | khi `SIGNOZ_ENABLE_LOGS=true` | `services/farmhub/internal/shared/utils/logger.go:31-39` |
| `log.Printf` | không bao giờ | `tc-api:CLAUDE.md:93` |
| Luật: bản `ErrorContext`, không PII, token | | `tc-api:CLAUDE.md:108` |

### Tên service: tìm trước khi lọc

| Service | Biến | Tên theo repo |
|---|---|---|
| tc-services | `OTEL_SERVICE_NAME` | `tc-services` (`services/tc-services/internal/shared/config/config.go:202`) |
| farmhub | `SIGNOZ_SERVICE_NAME` | `tc-api` mặc định (`services/farmhub/internal/shared/config/config.go:329`), `farmhub-api` ở dev (`services/farmhub/compose-dev.yml:212`) |
| FarmNet | `OTEL_SERVICE_NAME` | `farmnet-odoo` mẫu (`services/farmnet/.env.prod.example:247`), `farmnet-prod` trên SigNoz (`services/farmnet/observability/alerts.production.json:22`) |

| Bẫy | Hệ quả | Bằng chứng |
|---|---|---|
| Lọc theo tên file mẫu | Rỗng không chứng minh im lặng | `plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:47` |
| Log có trace_id | Chưa chắc có trace: mẫu 10% | `services/shared/observability/otel_setup.go:262-274` |
| Tracing release, dev slot | Tắt sẵn; preprod, production chưa xác minh | `services/farmhub/compose-release.yml:162-166`, `services/farmhub/compose-dev.yml:336-338` |
| Tìm lỗi trong trace | Lỗi ở log, trễ ở metric | `plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:37-41` |

### Cảnh báo và dashboard dưới dạng code

| Thứ | Áp thế nào | Bằng chứng |
|---|---|---|
| Rule, dashboard SigNoz | Xin phép, so, update, đọc lại | `docs/observability-alerts.md:15-29` |
| Dashboard PostHog | Insight trước, dashboard sau | `docs/observability-posthog.md:56-67` |
| Merge PR | Không deploy gì | `docs/observability-alerts.md:3-5` |
| Revert, xoá file | Không lùi; áp lại bản đúng | `docs/observability-alerts.md:31-36` |

| Rule của | Kênh Slack | Bằng chứng |
|---|---|---|
| FarmNet, FarmLink | `Slack-FN-FL-Alerts` | `services/farmnet/observability/alerts.production.json:51-52` |
| ai-service | rỗng: không báo ai | `services/ai-service/observability/alerts.production.json:112` |
| Gọi người trực | chỉ database page được | `infra:docs/cloud-setup.md:549` |

## Làm

Lab chỉ đọc; mentor cấp tài khoản SigNoz. Không tạo, sửa, xoá rule, dashboard (bài [Môi trường](#l-environments-runtime)).

```lab
title: Từ một dòng log lỗi tới trace và cảnh báo
env: Đã xong [Dựng máy (3/3)](#l-lab-setup-tc-api), có quyền đọc SigNoz, đứng ở gốc bản clone tc-api
1. Đếm chỗ dùng log.Printf trong code chạy của tc-services
$ grep -rn "log.Printf" services/tc-services/internal services/tc-services/cmd --include='*.go' | grep -v _test
= Một dòng trong `internal/shared/config/config.go`: config được đọc trước khi logger tồn tại, nên chỗ đó buộc phải dùng log của Go
? zsh báo "no matches found": thiếu nháy quanh *.go.
2. Ghi tên tc-services, farmhub, FarmNet từ danh sách service SigNoz (`plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:29-41`)
= Có ít nhất tên FarmNet production; so với bảng tên service ở phần Hiểu
? Không thấy tc-services: có thể tracing tắt, ghi lại.
3. Logs: lọc tc-services, 24 giờ, "internal server error", mở một dòng
= Dòng log có field grpc.method, grpc.client và trace_id
? Không có: lọc FarmNet, severity_number >= 17.
4. Tìm trace_id trên trang Traces
= Thấy cây span: span gRPC của tc-services là con của span farmhub; span lỗi tô đỏ
? Không thấy: ngoài 10% lấy mẫu, lấy dòng khác.
5. Liệt kê rule cảnh báo FarmNet
$ jq -r '.[].alert' services/farmnet/observability/alerts.production.json
= 16 tên rule, mỗi tên bắt đầu bằng farmnet-prod
6. So rule đó trên SigNoz Alerts với file, không bấm sửa
= Biểu thức và kênh Slack-FN-FL-Alerts khớp file; nếu khác, đó là drift cần báo người áp rule
7. Liệt kê dashboard PostHog của FarmGate
$ jq -r '.project_id, .dashboards[].name' services/farmgate/observability/posthog.dashboards.production.json
= project_id 713028 và chín dashboard, trong đó có staff usage và bốn hành trình (đơn bán tới đơn mua, phiếu chi, giao hàng, hoá đơn tới thu tiền)
```

### Bài tập: báo cáo ngắn

Điền mẫu cho dòng log ở bước 3, gửi mentor.

```
incident-triage — <service> / <env>
  symptom:     <lỗi gì, method nào, lúc nào>
  evidence:    <truy vấn → kết quả, kèm link SigNoz trả về>
  root cause:  <đo được | "có thể": cần gì để xác nhận>
  not checked: <chỗ chưa với tới, vì sao>
```

```reveal
title: Mentor chấm báo cáo theo gì
Tên service từ danh sách, link SigNoz nguyên văn, tách đo được với suy ra, không token hay PII (`plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md:60-69`).
```

```check
title: Xong lab khi
- [ ] Ghi đúng tên ba service
- [ ] Đi từ log tới trace, hoặc nói vì sao không có
- [ ] So một rule với SigNoz, không sửa
- [ ] Gửi báo cáo cho mentor
```

## Kiểm tra

```quiz
? Thêm log.Printf vào handler tc-services. Dòng đó ở đâu?
- Trên SigNoz, OTel bắt mọi stdout
+ Chỉ ở stdout container
- Trên SigNoz, nhưng thiếu trace_id
! Chỉ logger của service tee sang OTel (`services/shared/logger/logger.go:33-45`).

? Lọc 'farmnet-odoo' trên SigNoz production ra rỗng. Kết luận?
- FarmNet không ghi log giờ đó
- Collector sidecar đã chết
+ Chưa kết luận; tìm tên thật trước
! Rule FarmNet lọc `farmnet-prod` (`services/farmnet/observability/alerts.production.json:22`).

? Log có trace_id mà không thấy trace. Vì sao hay gặp nhất?
+ Request nằm ngoài phần lấy mẫu
- trace_id trong log bị mã hoá
- SigNoz xoá trace lỗi sau 5 phút
! tc-services mặc định lấy mẫu 10% (`services/tc-services/internal/shared/config/config.go:207`).

? PR sửa rule đã merge. Rule trên SigNoz đổi khi nào?
- Ngay khi merge, CI đồng bộ
- Lần release kế tiếp của service
+ Khi có người áp tay rồi đọc lại
! Merge không deploy rule (`docs/observability-alerts.md:3-5`).
```

## Đọc thêm

- `docs/observability-alerts.md`: áp, lùi rule SigNoz.
- `docs/observability-posthog.md`: áp dashboard PostHog.
- `plugins:plugins/techcoop-workflow/skills/incident-triage/SKILL.md`: điều tra sự cố.
