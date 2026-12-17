---
id: lab-test-data
title: Dữ liệu thử giống production và kịch bản theo rủi ro
level: practice
kind: lab
minutes: 35
roles: [qa]
prereq: [lab-qa-tools, qa-test-model]
summary: Lập bảng persona và nguồn của từng persona ở bốn hệ thống, rồi viết năm kịch bản rủi ro từ mô hình kiểm thử, mỗi kịch bản có cột môi trường, giá trị cờ, oracle và bằng chứng mong đợi. Chạy hai kịch bản trên fixture có sẵn.
owner_team: farmnet-farmlink
verified: 2026-12-02
goals:
  - Nói được persona của FarmHub, FarmGate, FarmNet, FarmLink đến từ file nào, và vai nào không có persona
  - Gắn mỗi kịch bản với đúng môi trường chạy được nó, không mặc định là e2e
  - Viết kịch bản tự duyệt phiếu với giá trị cờ tách quyền là điều kiện tiên quyết, kiểm ba giá trị
  - Chạy test tách quyền FarmGate và test DPD e2e, đọc kết quả làm bằng chứng
sources:
  - integration/seed/demo_org.go
  - services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/data/farmgate-foundation.json
  - services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py
  - integration/e2e/odoo/apps/farmlink/seed.py
---

## Khởi động

```reveal
title: Vì sao không lấy dump production về laptop?
Dump chứa dữ liệu cá nhân và số liệu khách thật; snapshot làm sạch chỉ khi mentor cấp ([Dựng máy (3/3)](#l-lab-setup-tc-api)).
```

```reveal
title: Ô nào bắt buộc ghi giá trị cờ?
Mọi ô có chiều cấu hình: `farmdigital_buy.enforce_payment_sod` cho phiếu chi, `FARMNET_DISBURSEMENT_APPLY` cho DR sau Confirmed ([Từ câu chuyện nghiệp vụ tới mô hình kiểm thử](#l-qa-test-model)).
```

## Hiểu

Trước khi viết kịch bản: có những ai để đăng nhập, mỗi người sống ở môi trường nào.

```map
focus: farmhub, tc-services, farmgate, farmnet, farmlink, bank-service
caption: e2e cho FarmHub và tc-services, seed-foundation cho FarmGate, seed Odoo e2e cho FarmNet và FarmLink
```

### Bảng persona và nguồn

| Hệ thống | Persona | Không có |
|---|---|---|
| FarmHub, tc-services (`integration/seed/demo_org.go:41-80`) | `admin`, `ceo`, manager, `am-hub1` tới `am-hub4`, `qac`; D1 200 triệu, D2 quá hạn 5 ngày, D3 đến hạn ngày mai (`integration/seed/demo_org.go:1443-1448`) | Vai ERP: BO, FinOps, Treasury |
| FarmGate (`services/farmgate/salefarmgate/farmdigital_farmgate_api/tests/data/farmgate-foundation.json:21-66`) | `farmgate-e2e@example.test` và sáu persona | Chưa rõ ai đủ chuỗi quyền phiếu chi |
| FarmGate, trong test (`services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py:19-38`) | `rbac_plain` tới `rbac_admin`, mỗi người một quyền | Không đăng nhập được |
| FarmNet (`integration/e2e/odoo/apps/farmnet/seed.py:1-7`) | `admin` chỉ đọc; đơn `E2E-SALE-001` | BO, người duyệt giải ngân |
| FarmLink (`integration/e2e/odoo/apps/farmlink/seed.py:1-10`) | `admin`, `e2e_reader`, `e2e_no_access` | Người settle, post |

> [!trap] Persona e2e không có vai ERP
> `make e2e` chỉ có stub Odoo: confirm DR, settle, post, phiếu chi không chạy ở đó.

### Kịch bản theo rủi ro, có cột môi trường

Mỗi kịch bản có sáu phần: điều kiện tiên quyết (gồm giá trị cờ), bước, kỳ vọng, oracle, bằng chứng, **môi trường**.

| Kịch bản | Môi trường | Cờ | Kỳ vọng |
|---|---|---|---|
| Tự duyệt phiếu chi | FarmGate local | `farmdigital_buy.enforce_payment_sod`: chưa đặt, `1`, `0` | Chỉ `1` từ chối; admin `base.group_system` luôn qua (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2393`) |
| Vượt hạn mức | FarmGate local | Cờ tách quyền | Sang `bod_approve`, bật `exceed_available` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:3657-3676`) |
| Tỷ giá tạm | FarmGate local | Không cờ | USD chưa có tỷ giá: tạm 26.000 VND/USD (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:295-300`) |
| Giải ngân trùng | Stack FarmLink mentor cấp | `FARMNET_DISBURSEMENT_APPLY` | Sự kiện tới hai lần: một bản ghi (`services/farmlink/src/azure_integration/models/disbursement_event_handler.py:70-100`) |
| Confirm DR | FarmNet worktree ([Làm việc với FarmNet trong worktree](#l-lab-farmnet-worktree)) | `FARMNET_DISBURSEMENT_APPLY` | Từ chối người To Check; code chưa kiểm (`services/farmnet/src/farmnet_sale_order/models/disbursement.py:1033-1078`) |
| Quá hạn qua nửa đêm | `make e2e` (`integration/planning_outstanding_dpd_test.go:18-37`) | Không cờ; ghi giờ UTC | D2 bucket "1-10 days"; DPD đổi lúc 17:00 UTC |

## Làm

```lab
title: Hai kịch bản trên fixture có sẵn
env: Stack FarmGate local ([Chạy FarmGate local](#l-lab-odoo-farmgate)) đã `make seed-foundation`; ở gốc worktree tc-api
1. Tự duyệt: chạy test chặn chuyển trạng thái phiếu chi
$ cd services/farmgate
$ make test-module MOD=farmdigital_buy TAGS=/farmdigital_buy:TestPaymentTransitionGuards
= Log có các test test_sod_disabled_by_default, test_sod_refuses_submitter_approving_own_payment, test_sod_stays_off_when_flag_is_zero; không có FAIL hay ERROR
? Lần đầu lâu vì make test-init dựng DB test riêng.
2. Ghi vào kịch bản: cờ nào, ai làm, kết quả nào
= Ba dòng: chưa đặt cho qua; 1 từ chối người đã tạo phiếu; 0 cho qua
3. Quá hạn: chạy hai test dư nợ và DPD
$ cd ../..
$ make e2e-up
$ make e2e-shell
$ cd /workspace/integration && go test -count=1 -run 'TestE2E_PlanningOutstanding|TestE2E_PlanningDPD' ./...
= ok github.com/Techcoop-vn/tc-api/integration
4. Xem hạn trả, trạng thái seed
$ psql -h postgres -U farmhub_owner farmnet_service -c "SELECT name, state, due_date FROM public.sale_disbursement ORDER BY id;"
= Các dòng DIS-..., hạn trả tính từ ngày hôm nay theo UTC, có một dòng paid
5. Ghi giờ UTC, thoát, tắt stack
$ date -u
$ exit
$ make e2e-down
= Kịch bản có giờ chạy; stack đã tắt
```

Lệnh lấy từ `services/farmgate/Makefile:550-552`, `tc-api:Makefile:242-259`; hạn trả seed tính ở `integration/seed/demo_org.go:1572`.

### Bài tập: phiếu kịch bản của bạn

Viết năm kịch bản theo bảng trên, mỗi kịch bản sáu phần; cần mentor cấp thì ghi "blocked: chờ môi trường".

```reveal
title: Mẫu một kịch bản đã điền
| Phần | Nội dung |
|---|---|
| Điều kiện | FarmGate local, `farmdigital_buy.enforce_payment_sod = 1`; không thuộc `base.group_system` |
| Bước | Tạo phiếu chi, tự bấm Duyệt ở `toconfirm` |
| Kỳ vọng | AccessError "Separation of duties: you already ... payment ..."; phiếu vẫn ở `toconfirm` |
| Lặp với `0`, chưa đặt | Duyệt đi qua, đúng với code |
| Oracle | Trạng thái, người làm từng bước |
| Bằng chứng | Ảnh lỗi, giá trị cờ, log `test_sod_refuses_submitter_approving_own_payment` ok |
| Vì sao kiểm `0` | `'0'` là truthy; code so với `1`, `true`, `yes`, `on` (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2373-2377`) |
```

```check
title: Xong lab khi
- [ ] Bảng persona có nguồn và cột "không có"
- [ ] Năm kịch bản đủ môi trường, cờ, oracle, bằng chứng
- [ ] TestPaymentTransitionGuards xanh
- [ ] Hai test dư nợ, DPD xanh, có giờ UTC
- [ ] Kịch bản chờ mentor ghi blocked
```

## Kiểm tra

```quiz
? Test "confirm DR do chính mình To Check" chạy ở đâu?
- make e2e, tc-services đọc bảng DR
- Bộ Playwright Odoo FarmNet có admin
+ FarmNet worktree mentor cấp, hai user
! Seed Odoo e2e chỉ có admin và một đơn (`integration/e2e/odoo/apps/farmnet/seed.py:1-7`).

? Kịch bản tự duyệt ghi cờ tách quyền thế nào?
+ Điều kiện tiên quyết; chạy chưa đặt, 1, 0
- Bật một lần true như production
- Không cần, luật luôn chạy ở server
! Luật mặc định tắt (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:2363-2393`).

? Persona nào có trong seed e2e FarmHub?
- BO, FinOps, Treasury
- Chỉ admin, vai khác tạo khi cần
+ admin, ceo, manager, AM, qac
! `SeedDemoOrg` tạo 11 user, không vai ERP (`integration/seed/demo_org.go:41-80`).

? Phiếu USD chưa có tỷ giá thật. Oracle số VND?
- Tỷ giá tạm 26.000 trên phiếu
+ Tỷ giá trên giấy báo ngân hàng
- Dư nợ trên màn hình FarmGate
! Tỷ giá tạm chỉ ước lượng lúc chờ (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:295-300`).
```

## Đọc thêm

| Nguồn | Đọc để |
|---|---|
| `integration/seed/demo_org.go` | Persona, khách D1, D2, D3 |
| `services/farmgate/salefarmgate/farmdigital_buy/tests/test_payment_transition_guards.py` | Vai × trạng thái × cờ thành test |
