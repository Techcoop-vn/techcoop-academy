---
id: adv-money-correctness
title: "Đúng từng đồng: tiền, đơn vị, tỷ giá"
level: advanced
kind: concept
minutes: 15
roles: [backend, odoo, data, qa]
prereq: [numbers-story, flow-orders-composite, svc-tc-services-money]
summary: Hàng kiểm Money của verification.md áp vào code thật - đường đối xứng, đơn vị và đồng tiền ở mỗi phép tính, kiểm tỷ giá trước khi ghi, helper dùng chung. Ba lớp tiền của một đơn, bốn chỗ giữ tỷ giá (thẻ "Tỷ giá nào?"), bẫy outstanding_so luôn là VND, và phần Go - tiền là double trên wire, float64 trong domain, so có dung sai, không tự đổi kiểu.
owner_team: farmgate
verified: 2026-12-02
goals:
  - Đọc một phép tính tiền và nói đồng tiền, đơn vị của từng vế, theo năm câu của hàng Money trong verification.md
  - Nói một số tiền của một đơn đang ở lớp nào (nguyên tệ, đồng tiền sổ, đồng tiền báo cáo) và tỷ giá nào đưa nó sang lớp kế
  - Với một payment USD ở farmgatesg và một ở farmgatevn, nói _needs_rate_one trả gì và mỗi bước dùng tỷ giá nào
  - Viết một test Go cộng trừ tiền float64 có dung sai và giải thích vì sao không được tự đổi double sang kiểu decimal
sources:
  - arch:verification.md
  - services/farmgate/salefarmgate/farmdigital_base/models/currency.py
  - services/farmgate/salefarmgate/farmdigital_base/models/utils.py
  - services/farmgate/salefarmgate/farmdigital_buy/models/payment.py
  - services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/currency_utils.py
  - services/tc-services/internal/shared/reportfx/reportfx.go
---

## Khởi động

```reveal
title: 1. Pháp nhân Việt Nam ghi VND, Singapore ghi USD. Cộng thế nào?
Quy về một đồng tiền theo tỷ giá ghi rõ trước ([Một con số, năm nghĩa](#l-numbers-story)).
```

```reveal
title: 2. Đơn FarmGate Singapore có amount_total_base = 10.000. Đồng tiền gì?
USD, dù cột mang tên VND (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:23-31`).
```

```reveal
title: 3. Vì sao test so dư nợ bằng InDelta, không bằng ==?
Tiền domain là `float64`, cộng trừ để lại phần lẻ rất nhỏ ([tc-services (3)](#l-svc-tc-services-money)).
```

## Hiểu

### Ba lớp tiền của một đơn

```layers
title: Một đơn trong tc-services mang ba lớp tiền
Nguyên tệ :: amount_total + currency ~ đồng tiền trên hợp đồng
Đồng tiền sổ :: amount_total_base + base_currency ~ VND, hoặc USD với farmgatesg
Đồng tiền báo cáo :: cal_amount_total ~ tỷ giá năm reportfx, chỉ ListOrders điền
```

| Lớp | Tỷ giá sang lớp kế | Nguồn |
|---|---|---|
| Nguyên tệ | Tỷ giá chứng từ, ERP giữ | `services/tc-services/proto/order/v1/order.proto:76` |
| Đồng tiền sổ | Không đổi lại | `services/tc-services/proto/order/v1/order.proto:108-121` |
| Đồng tiền báo cáo | Năm, USD 26.000, CNY 3.700 | `services/tc-services/internal/shared/reportfx/reportfx.go:32-38` |
| `reportfx` | Cố ý là kế hoạch, không kế toán | `services/tc-services/internal/shared/reportfx/reportfx.go:1-7` |

### Thẻ "Tỷ giá nào?"

| Chỗ | Là gì | Nguồn |
|---|---|---|
| `currency.exchange_rate` | Hiển thị, mặc định 25.000 | `services/farmgate/salefarmgate/farmdigital_base/models/currency.py:20` |
| `currency.buy_rate_to_vnd` | Tỷ giá mua; seed USD 26.000, CNY 3.700 | `services/farmgate/salefarmgate/farmdigital_base/models/currency.py:43` |
| Tỷ giá chứng từ | Người dùng nhập; ưu tiên trong biên ±20% | `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/currency_utils.py:75-117` |
| `REPORT_FX_RATES` | Tỷ giá năm cho báo cáo `cal_*` | `services/tc-services/internal/shared/reportfx/reportfx.go:47-51` |

| Đồng tiền sổ | Lấy từ | Nguồn |
|---|---|---|
| FarmGate | `COMPANY_LCY_CODE` theo `company_export`; `farmgatesg` USD | `services/farmgate/salefarmgate/farmdigital_base/models/utils.py:10-14` |
| FarmNet | `res.company` | `services/farmnet/src/farmnet_advance/models/disbursement.py:666-676` |

| Bẫy | Hệ quả | Nguồn |
|---|---|---|
| `buy_rate_to_vnd = 1.0` | Nhỏ đi 26.000 lần, không lỗi; `create()` tự điền | `services/farmgate/salefarmgate/farmdigital_base/models/currency.py:31-55` |
| Tỷ giá lệch quá 20% | Không hợp lệ | `services/farmgate/salefarmgate/farmdigital_base/models/currency.py:140-162` |
| Doanh thu farmgatesg | Cột tên VND, số USD | `services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:23-31` |
| `outstanding_so`, kể cả farmgatesg | Luôn VND | `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/sales/outstanding_settlement.py:77-78` |
| tc-services đọc nó | `OutstandingVND`, quy đổi sau khi cộng | `services/tc-services/internal/order/domain/outstanding.go:45-58` |
| Kho dữ liệu lặp luật | Sửa FarmGate quên đây: báo cáo lệch | `dwh:models/l3_data_mart/business_logic/farmgate/b_sale_farmgate_sale_invoice.sql:25-34` |

### Tiền là float64

| Chỗ | Kiểu, luật | Nguồn |
|---|---|---|
| Wire | `double` | `services/tc-services/proto/disbursement/v1/disbursement.proto:58-60` |
| Domain | `float64` | `services/tc-services/internal/disbursement/domain/models.go:33-35` |
| Bucket DPD | `<= 0` là hết nợ; `1e-13` vẫn là nợ | `services/tc-services/internal/disbursement/application/dpd_buckets.go:95` |

| Chỗ | Dung sai | Nguồn |
|---|---|---|
| Ngân sách planning | `0.00001` | `services/tc-services/internal/common/application/planning_budget_guard.go:12` |
| FarmGate, trả vượt | 4 VND | `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/currency_utils.py:10` |
| FarmGate, đã tất toán | `abs(outstanding_so) <= 15` VND | `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/sales/outstanding_settlement.py:150` |
| FarmGate, làm tròn | HALF-UP theo chữ số đồng tiền | `services/farmgate/salefarmgate/farmdigital_base/models/utils.py:17-36` |

> [!rule] Không tự đổi kiểu tiền trên wire: sang `string` hay decimal đều breaking ([Đổi contract](#l-adv-contracts)).

### Gom lại: năm câu của hàng Money

```check
title: Trước khi tin một con số tiền
- [ ] Áp cho mọi đường đối xứng, cùng bộ lọc? :: arch:verification.md:106
- [ ] Hai vế cùng đồng tiền, đơn vị? :: arch:verification.md:106
- [ ] Tỷ giá kiểm trước khi ghi, không lọt 1.0 hay 0? :: arch:verification.md:106
- [ ] Đổi helper dùng chung: mọi bên gọi còn đúng? :: arch:verification.md:189-191
- [ ] Đi theo mọi đường join, không chỉ khoá chính? :: arch:verification.md:106
```

## Làm

### Bài 1: Một payment USD, hai pháp nhân

| | Phiếu A | Phiếu B |
|---|---|---|
| Số tiền | 10.000 USD trả nhà cung cấp | 10.000 USD, cùng ngày |
| Pháp nhân | `farmgatesg` | `farmgatevn` |
| Trạng thái | | `paid`, chưa ai nhập tỷ giá |
| Tỷ giá mua USD | 26.000 | 26.000 |
| Đọc trước | `services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:835-916` | `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/currency_utils.py:63-117` |

Mỗi phiếu: `_needs_rate_one()`, `exchange_rate_entered`, tỷ giá dư nợ VND?

```reveal
title: Đáp án
| | Phiếu A, farmgatesg | Phiếu B, farmgatevn |
|---|---|---|
| `_needs_rate_one()` | `True`: đúng đồng tiền sổ (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:850-855`) | `False`: USD là ngoại tệ |
| `exchange_rate_entered` | `True` với 1.0 | `False`: ngoại tệ 1.0 là chưa nhập (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:909-916`) |
| Màn hình phiếu | Không cảnh báo | "Using temporary FX rate: 26,000 for Outstanding calculation" |
| Dư nợ VND | 1.0 ngoài biên, lùi về 26.000 | Lùi về đơn mua, rồi tỷ giá mua |
| Kết quả | 260.000.000 VND | 260.000.000 VND; nhập 26.050 thành 260.500.000 |

1.0 trên phiếu A đúng, trên phiếu B là dữ liệu sai; phân biệt bằng `company_export`.
```

```reveal
title: Câu thêm: "farmgatesg ghi USD" nằm ở mấy chỗ?
Ba: `COMPANY_LCY_CODE` Python, `farmgateBaseCurrency` Go (`services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:26-31`), SQL warehouse; PR phải liệt kê cả ba (`arch:verification.md:189-191`).
```

### Bài 2: Ba lần trả một phần, viết bằng Go

```facts
title: Khoản giải ngân
1.000 USD :: dư nợ ban đầu
333,33 :: lần trả 1 và 2
333,34 :: lần trả 3
```

Viết `repayment_float_test.go` trong `services/tc-services/internal/disbursement/domain/`: trừ qua biến `float64`, khẳng định bằng 0 trong dung sai.

```lab
title: Chạy test tiền trong runner của stack e2e
env: Đã xong [Dựng máy (2/3)](#l-lab-setup-e2e), đứng ở gốc bản clone `tc-api`
1. Dựng stack nếu chưa chạy
$ make e2e-up
= Lệnh thoát không lỗi
2. Vào runner
$ make e2e-shell
= Dấu nhắc bash trong container e2e-runner
3. Chạy riêng test mới (`services/tc-services/Makefile:41-43`)
$ cd /workspace/services/tc-services && go test -v -run TestThreePartialRepayments ./internal/disbursement/domain/
= Log in ra dư nợ khác 0, == 0 là false, <= 0 là false; test PASS nhờ dung sai
? Ra đúng 0: bạn trừ hằng số; trừ qua biến float64.
```

Bản mẫu, mở sau khi tự viết xong:

```go
package domain

import (
    "math"
    "testing"
)

func TestThreePartialRepayments(t *testing.T) {
    outstanding := 1000.0
    for _, paid := range []float64{333.33, 333.33, 333.34} {
        outstanding -= paid
    }
    t.Logf("outstanding = %v, == 0: %v, <= 0: %v", outstanding, outstanding == 0, outstanding <= 0)
    // Nửa cent: nhỏ hơn đơn vị nhỏ nhất của USD, lớn hơn nhiều sai số float64.
    const tolerance = 0.005
    if math.Abs(outstanding) > tolerance {
        t.Fatalf("outstanding = %v, want 0 within %v", outstanding, tolerance)
    }
}
```

```reveal
title: Giải thích kết quả và dung sai
`outstanding = 1.1368683772161603e-13` nên bucket vẫn tính nợ; dung sai kỹ thuật bám nửa đơn vị nhỏ nhất, còn 15 VND tất toán là quyết định nghiệp vụ, nêu trong PR.
```

Xoá file test sau khi làm xong.

## Kiểm tra

```quiz
? Cộng cột revenue_invoice_vnd của farmgatesg và farmgatevn. Sai ở đâu?
+ Cột farmgatesg mang số USD
- Không sai, cả hai đuôi VND
- Chỉ sai khi hoá đơn nhiều đồng tiền
! `services/tc-services/internal/order/infrastructure/repository/farmgate_mapping.go:23-31`.

? Payment USD farmgatevn có exchange_rate = 1.0. exchange_rate_entered?
- True, mọi số dương là đã nhập
+ False, ngoại tệ 1.0 là giữ chỗ
- True, farmgatevn chi bằng đồng sổ
! Chỉ đồng tiền sổ được 1.0 (`services/farmgate/salefarmgate/farmdigital_buy/models/payment.py:903-916`).

? Ba lần trả trên 1.000 USD bằng float64. Test khẳng định gì?
- Dư nợ còn lại đúng bằng 0
- Dư nợ còn lại nhỏ hơn 0
+ Trị tuyệt đối nhỏ hơn nửa cent
! Phép trừ để lại khoảng `1.1e-13`.

? Đổi outstanding_amount từ double sang string. Đường đúng?
- Sinh lại proto, CI xanh là xong
+ Coi là breaking, deploy cùng mọi consumer
- Giữ số field, chỉ đổi kiểu
! `arch:principles.md:32-37`.
```

## Đọc thêm

- `arch:verification.md`: hàng Money dòng 106.
- `services/farmgate/salefarmgate/farmdigital_extension_stock_sales/models/currency_utils.py`: bộ chọn tỷ giá FarmGate.
- `services/tc-services/internal/shared/reportfx/reportfx.go`: tỷ giá báo cáo.
