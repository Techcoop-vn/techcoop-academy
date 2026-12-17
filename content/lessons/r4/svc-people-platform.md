---
id: svc-people-platform
title: Frappe People, invoice-service và công cụ nội bộ
level: theory
kind: concept
minutes: 9
roles: [odoo, backend, devops, pm]
prereq: [data-ownership]
summary: Các hệ thống phục vụ chính TechCoop chứ không phục vụ khách. Frappe People giữ dữ liệu HR và chi phí công ty, đồng bộ khách và nhân viên với tc-services, và là nơi duyệt yêu cầu qua Slack; invoice-service thu hoá đơn đầu vào và kiểm chữ ký; thư viện Go dùng chung và n8n là công cụ của đội kỹ thuật.
owner_team: people-platform
verified: 2026-12-02
goals:
  - Nói được Frappe People sở hữu dữ liệu gì, không được giữ dữ liệu gì, và chiều đồng bộ với tc-services
  - Đoán đúng hệ quả khi đồng bộ nhân viên lỗi, khi bấm đồng bộ khách bằng tay, khi bấm nút duyệt trên thẻ Slack cũ
  - Nói invoice-service kiểm chữ ký hoá đơn ở đường nào và không kiểm ở đường nào
  - Kể bốn package của thư viện Go dùng chung, service nào dùng, và luật cho n8n
sources:
  - arch:services/frappe.md
  - arch:services/invoice-service.md
  - arch:system-map.md
  - frappe:techcoop_frappe/hooks.py
  - frappe:techcoop_frappe/sync/employee_sync.py
  - frappe:techcoop_frappe/sync/customer_sync.py
  - invoice:CLAUDE.md
  - n8n:CLAUDE.md
---

## Khởi động

```reveal
title: Hệ thống khác được giữ gì về khách?
Dữ liệu bổ sung của riêng mình, không giữ danh sách gốc cạnh tranh với tc-services (`arch:system-map.md:65`).
```

```reveal
title: Hồ sơ nhân viên thuộc ai, ngày phép và KPI thuộc ai?
tc-services giữ tổ chức, hồ sơ; Frappe giữ dữ liệu HR và đồng bộ phần cần sang (`arch:system-map.md:69`).
```

## Hiểu

```map
focus: frappe, hr-portal, employee, tc-services, groot, invoice-service, einvoice
caption: Frappe kéo khách, đẩy nhân viên với tc-services. invoice-service tải hoá đơn đầu vào.
```

| Hệ thống | Sở hữu | Không được giữ |
|---|---|---|
| Frappe People | Nghỉ phép, KPI, chấm công, chi phí công ty (`arch:services/frappe.md:44-46`) | Khách gốc; đơn, thanh toán thương mại (`arch:services/frappe.md:52-53`) |
| invoice-service | Hoá đơn điện tử xuất cho TechCoop (`arch:services/invoice-service.md:3-13`) | |
| Thư viện Go `services/shared` | Không dữ liệu | Logic nghiệp vụ, danh tính (`arch:system-map.md:56-57`) |
| n8n (`workflow-automation`) | Workflow deploy, cảnh báo (`arch:system-map.md:58-59`) | |

### 1. Frappe: DocType, hook, method whitelisted

| Site People | Bằng chứng |
|---|---|
| Frappe v16 trên Frappe Cloud, app `techcoop_frappe` | `arch:services/frappe.md:3-6` |
| Ba giao diện: `/portal`, CRM3S `/3s`, Desk | `frappe:techcoop_frappe/hooks.py:718-725` |
| Không xoá cứng: `Cancelled` có lý do, `is_active` | `frappe:docs/agents/backend.md:51-78` |

| Khái niệm Frappe | Giống | Ví dụ |
|---|---|---|
| **DocType** | Model Odoo | `Leave Application`, `TC Sync Log` |
| Hook trong `hooks.py` | Override `write`, cron | `Employee.on_update` (`frappe:techcoop_frappe/hooks.py:518-530`) |
| `@frappe.whitelist()` | Endpoint HTTP | Slack dùng `allow_guest`, tự kiểm chữ ký (`frappe:techcoop_frappe/techcoop_integrations/api/slack_hub.py:63-73`) |

```seq
title: Duyệt qua Slack
actors: fr=Frappe | sl=Slack | ap=Người duyệt
fr -> sl: thẻ duyệt: thanh toán, nghỉ phép, chi phí
ap -> sl: bấm nút
sl -> fr: handle_interactivity @ frappe:techcoop_frappe/techcoop_integrations/api/slack_hub.py:93-114 :: Kiểm chữ ký, workspace, app.
note fr: Xử lý với quyền của chính người bấm
```

| Tình huống | Code xử lý |
|---|---|
| Đơn đã sang bước khác | Từ chối (`frappe:techcoop_frappe/techcoop_integrations/approval_hub_requests.py:27-28`) |
| Chờ quá 300 giây | `Skipped` (`frappe:techcoop_frappe/techcoop_integrations/approval_hub_requests.py:13`) |
| `Processing` quá 900 giây | `Unknown`, không chạy lại (`frappe:techcoop_frappe/techcoop_integrations/approval_hub_requests.py:156-157`) |

### 2. Đồng bộ hai chiều với tc-services

```seq
title: Frappe và tc-services qua gRPC mTLS
actors: fr=Frappe | tcs=tc-services
fr -> tcs: UserService.UpsertUser sau commit @ frappe:techcoop_frappe/sync/employee_sync.py:181-190 :: Lỗi thì ghi TC Sync Log, báo Slack, không thử lại (`frappe:techcoop_frappe/sync/employee_sync.py:129-135`).
fr -> tcs: đêm: ListCustomerDetails, 500 khách mỗi trang @ frappe:techcoop_frappe/sync/customer_sync.py:172
tcs --> fr: khách, địa chỉ
note fr, tcs: Thiếu chứng chỉ thì cả hai chiều không làm gì
```

> [!trap] `trigger_customer_sync` mặc định `dry_run=True` (`frappe:techcoop_frappe/sync/customer_sync.py:85-87`).

### 3. Công cụ nội bộ

| invoice-service (repo riêng, Go) | Bằng chứng |
|---|---|
| Cron mỗi nhà cung cấp một job | `invoice:CLAUDE.md:7` |
| Trạng thái chỉ tiến: ORIGIN, REPLACE, ADJUST, BEREPLACED, BEADJUSTED, CANCEL | `invoice:CLAUDE.md:50` |
| Chỉ kiểm XML-DSig ở `/api/uploadxml` và IMAP | `invoice:internal/adapter/input/xmlf/client.go:118` |

| Thư viện, n8n | Bằng chứng |
|---|---|
| `queue` chỉ dùng connection string: deviation 10 | `arch:system-map.md:207-212` |
| Repo `workflow-automation` là nguồn sự thật | `n8n:CLAUDE.md:10` |

## Làm

```reveal
title: 1. HR đổi chức danh, tc-services không trả lời. Chuyện gì xảy ra?
Lưu vẫn thành công; lỗi ghi `TC Sync Log`, chức danh tới khi `sync_all_users_daily` chạy đêm (`frappe:techcoop_frappe/hooks.py:113-117`).
```

```reveal
title: 2. Kế toán hỏi hoá đơn VNPT "đã kiểm chữ ký chưa?".
Qua API VNPT thì không; muốn chắc, tải XML gốc lên dashboard.
```

```reveal
title: 3. Lấy khách CRM3S làm nguồn chính vì "Frappe đủ khách rồi"?
Không: đó là bản sao từ tc-services, khớp bằng `remote_id`; thêm field riêng thì được.
```

## Kiểm tra

```quiz
? Frappe và tc-services đồng bộ chiều nào?
- Frappe là nguồn cả khách lẫn nhân viên
+ Frappe kéo khách, đẩy nhân viên
- tc-services đẩy khách, kéo nhân viên
! Qua gRPC mTLS (`arch:services/frappe.md:47-51`).

? Đẩy nhân viên sang tc-services lỗi. Frappe làm gì?
- Thử lại ba lần
- Hoàn tác việc lưu Employee
+ Ghi log, báo Slack, chờ job đêm
! Không thử lại (`frappe:techcoop_frappe/sync/employee_sync.py:129-135`, `frappe:techcoop_frappe/sync/customer_sync.py:47-64`).

? invoice-service kiểm XML-DSig ở đường nào?
- Mọi hoá đơn trước khi ghi
- Chỉ hoá đơn qua API nhà cung cấp
+ XML tải lên và đính kèm IMAP
! Chỉ hai chỗ gọi bộ kiểm (`invoice:internal/adapter/input/email/email_xml.go:332`).

? Sửa workflow trực tiếp trên n8n production. Thiếu gì?
- Không thiếu, n8n tự sao lưu
- Đẩy lại toàn bộ workflow lên n8n
+ Kéo về repo và commit
! Repo là nguồn sự thật; cấm đẩy hàng loạt (`n8n:CLAUDE.md:15`).
```

## Đọc thêm

- `arch:services/frappe.md`: module, giao diện, ranh giới dữ liệu People.
- `frappe:docs/agents/backend.md`: luật backend `techcoop_frappe`.
- `invoice:CLAUDE.md`: kiến trúc, luồng XML, luật review.
