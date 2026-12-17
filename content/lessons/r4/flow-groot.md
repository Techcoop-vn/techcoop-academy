---
id: flow-groot
title: Một câu hỏi trên Slack đi qua Groot
level: theory
kind: flow
minutes: 9
roles: [backend, devops, pm]
prereq: [svc-ai-groot]
summary: Nhân viên nhắn Groot "Tôi còn bao nhiêu ngày phép?". Câu hỏi đi qua Lambda nhận sự kiện, SQS, Lambda worker, AgentCore, tới agent HR ở Frappe, rồi câu trả lời quay về đúng thread. Mỗi chặng giữ một lời hứa riêng; quyền do miền sở hữu dữ liệu quyết. Lab chạy bản Groot tổng hợp trên máy.
owner_team: ai-groot
verified: 2026-12-02
goals:
  - Kể theo thứ tự các chặng từ tin nhắn Slack tới câu trả lời và việc của mỗi chặng
  - Chỉ ra chỗ quyết quyền xem dữ liệu cho câu hỏi HR và câu hỏi FarmHub
  - Đọc trạng thái run và trạng thái gửi, và nói vì sao uncertain không bao giờ tự gửi lại
  - Chạy Groot tổng hợp trên máy và hỏi một câu được hỗ trợ, một câu không
sources:
  - services/groot/README.md
  - services/groot/src/groot_proto/slack_http.py
  - services/groot/src/groot_proto/agentcore_dispatcher.py
  - services/groot/src/groot_proto/schema.sql
  - frappe:techcoop_frappe/techcoop_integrations/groot/hr_company/README.md
---

## Khởi động

```reveal
title: Groot sở hữu gì, cái gì ở agent của miền?
Groot giữ định tuyến, lịch sử, phục hồi, gửi trả lời; quyền HR ở Frappe, thương mại ở FarmHub (`services/groot/README.md:3-6`).
```

```reveal
title: Model định tuyến được quyết điều gì?
Chỉ chọn miền (HR, FarmHub) hoặc hỏi lại; không chọn danh tính, credential (`services/groot/README.md:699-702`).
```

## Hiểu

### Đường đi của một câu hỏi

```seq
title: DM gửi app Groot: "Tôi còn bao nhiêu ngày phép?"
actors: slack=Slack | ing=Lambda ingress | sqs=SQS | wk=Lambda worker | ac=AgentCore | hr=Agent HR ở Frappe
== Nhận ==
slack -> ing: sự kiện message @ services/groot/src/groot_proto/slack_http.py:272 :: Chỉ DM từ người thật; sai chữ ký trả 401.
ing -> sqs: đưa sự kiện vào hàng đợi @ services/groot/src/groot_proto/slack_http.py:321 :: Gửi SQS lỗi thì trả 503 để Slack gửi lại.
ing --> slack: 200 ok :: Chỉ sau khi SQS đã nhận.
== Nhận việc ==
sqs ->> wk: lô sự kiện @ services/groot/src/groot_proto/slack_http.py:388 :: Reserved concurrency 1: một người gửi.
wk -> ac: chạy run (id, attempt, fence) @ services/groot/src/groot_proto/agentcore_dispatcher.py:180-193 :: Câu hỏi, người hỏi đọc từ journal.
== Trả lời ==
ac -> hr: A2A SendMessage + grant ký @ services/groot/src/groot_proto/graph.py:766-772 :: Grant Ed25519 gắn người hỏi, run, hash câu hỏi.
hr --> ac: câu trả lời có trích dẫn
wk -> slack: gửi vào đúng thread @ services/groot/src/groot_proto/slack_http.py:554 :: Kiểm lại quyền người nhận ngay trước khi gửi.
```

| Chặng | Lời hứa | Code |
|---|---|---|
| Worker | Một sự kiện, đúng một run | `services/groot/README.md:1685-1689` |
| AgentCore | Lease 120 giây, fence chặn worker cũ | `services/groot/README.md:650-655` |

### Quyền do ai quyết

| Câu hỏi về | Bên nhận kiểm gì | Bằng chứng |
|---|---|---|
| HR, công ty (A2A 1.0) | Grant ký; đọc với quyền User đó | `frappe:techcoop_frappe/techcoop_integrations/groot/hr_company/README.md:7` |
| FarmHub (A2A 0.3) | JWT ES256, scope `farmhub.read` | `services/farmhub/internal/modules/chat/handlers/agent_auth.go:74-83` |
| Luật chung | Danh tính đi trong transport, không trong prompt | `services/groot/README.md:1594-1595` |

### Trạng thái run và trạng thái gửi

```states
title: runs.state (bản local Postgres)
flow: accepted > running > succeeded
labels: accepted=Đã nhận | running=Đang chạy | succeeded=Đã trả lời
side: running > denied = từ chối vì quyền | running > failed = lỗi, hết giờ | running > unsupported = ngoài phạm vi
```

```states
title: runs.delivery
flow: pending > sending > delivered
labels: pending=Chờ gửi | sending=Đang gửi | delivered=Đã gửi
side: sending > uncertain = mất biên nhận | pending > suppressed = bị thu quyền
```

Nguồn: `services/groot/src/groot_proto/schema.sql:17-18`.

> [!trap] uncertain không bao giờ tự gửi lại; kiểm Slack trước (`services/groot/README.md:1685-1687`).

## Làm

Harness không model, không Frappe, hai nhân viên giả (`services/groot/README.md:31-34`).

```lab
title: Chạy Groot tổng hợp trên máy
env: macOS, đã clone `tc-api`, có Docker Compose và uv
1. Chuẩn bị worktree cho Groot (từ gốc monorepo)
$ make setup TARGET=groot
= Không lỗi
2. Khởi động harness
$ make dev TARGET=groot
= In dòng Groot explorer: http://127.0.0.1:<cổng> (synthetic only)
? Trùng cổng: đặt GROOT_DEV_SLOT=0..99, dừng stack cũ.
3. Mở URL, chọn Synthetic Alpha, hỏi "Tôi còn bao nhiêu ngày phép?"
= Trả lời 12 ngày; chọn Beta thì 7
4. Hỏi câu khác, ví dụ "KPI quý này của tôi?"
= Câu trả lời hướng dẫn hỏi số ngày phép: câu hỏi ngoài phạm vi của harness
5. Tải lại trang
= Lịch sử hiện lại từ Postgres local, không chạy lại tool
6. Dừng stack, giữ volume
$ make stop TARGET=groot
```

```reveal
title: 1. Vì sao ingress qua SQS, không gọi thẳng AgentCore?
Đã vào SQS bền thì câu hỏi không mất dù worker chậm (`services/groot/src/groot_proto/slack_http.py:330`).
```

```reveal
title: 2. "Xin nghỉ phép giúp tôi". Groot tự tạo đơn không?
Không trong một lượt: người dùng xác nhận bằng nút, Frappe thực thi đúng một lần (`services/groot/README.md:1679-1683`).
```

## Kiểm tra

```quiz
? Ingress trả 200 cho Slack khi nào?
- Ngay khi kiểm xong chữ ký
+ Sau khi SQS đã nhận sự kiện
- Sau khi AgentCore trả lời xong
! Trả 200 trước hàng đợi bền là chấp nhận mất câu hỏi (`services/groot/src/groot_proto/slack_http.py:321-343`).

? Worker gửi AgentCore những gì?
- Câu hỏi, email, channel Slack
- Câu hỏi và 12 lượt gần nhất
+ Chỉ id, attempt và fence của run
! Còn lại đọc từ journal (`services/groot/README.md:653`).

? A hỏi Groot về khách của AM khác. Ai chặn?
+ FarmHub, đọc theo quyền của A
- Groot, model định tuyến từ chối
- Slack, A không ở kênh đó
! Quyền thương mại sống ở FarmHub (`services/groot/README.md:3-6`).

? Run có delivery uncertain sau sự cố Slack. Làm gì?
- Script gửi lại mọi run uncertain
+ Kiểm Slack xem tin đã tới chưa
- Đổi về pending để tự gửi
! uncertain không bao giờ tự gửi lại (`services/groot/README.md:1685-1687`).
```

## Đọc thêm

- `services/groot/README.md`: mục History, recovery and delivery.
- `frappe:techcoop_frappe/techcoop_integrations/groot/hr_company/README.md`: agent HR, giới hạn 40 giây.
- `services/farmhub/internal/modules/chat/handlers/agent_auth.go`: FarmHub kiểm grant Groot.
