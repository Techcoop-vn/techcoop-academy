---
id: bank-gap-story
title: Ngân hàng nói 'chưa', và chuỗi tín dụng ngầm
level: foundation
kind: story
minutes: 7
roles: [all]
prereq: [working-capital-story]
scene: bank-gap
summary: Chị Hoa cần 3 tỷ trong 45 ngày. Năm lý do ngân hàng ngại, các nguồn tiền ẩn trong chuỗi và giá thật của chúng, và bên tài trợ đứng trong chuỗi khác ngân hàng ở đâu.
owner_team: academy
verified: 2026-11-26
goals:
  - Kể được năm lý do ngân hàng khó cho vay một cơ sở thu mua nông sản
  - Quy chi phí của ứng trước, gối đầu và phí tài trợ ra cùng một thước đo %/năm
  - Giải thích vì sao chuỗi tín dụng ngầm gãy dây chuyền và bên tài trợ trong chuỗi dựa vào dữ liệu gì
sources:
  - https://vbpl.moj.gov.vn/TW/Lists/vbpq/Attachments/178414/Ngh%E1%BB%8B%20%C4%91%E1%BB%8Bnh%20156-2025-N%C4%90-CP.docx
  - https://tapchinganhang.gov.vn/tin-dung-nong-nghiep-nong-thon-gop-phan-thuc-day-phat-trien-ben-vung-nganh-nong-nghiep-va-xay-dung-nong-thon-moi-17037.html
  - https://doanhnhan.baophapluat.vn/ly-do-nguoi-nong-dan-gap-kho-khi-vay-von-khac-phuc-hau-qua-bao-lu.md
---

## Làm

Quy về %/năm: %/tháng × 12. Tính trước khi xem thẻ.

```reveal
title: 1. Thương lái ứng vựa 600 triệu 30 ngày, đổi lại bán rẻ 1.500 đ/kg trên 20 tấn. Chi phí ẩn?
30 triệu / 600 triệu = **5% cho 30 ngày**, khoảng **60%/năm**, không ai gọi là lãi.
```

```reveal
title: 2. Nhà xuất khẩu trả sớm ngày 30, chị Hoa trả bên tài trợ ngay. Phí?
2,2 tỷ × 2,5% × 30/30 = **55 triệu**, thay vì 82,5 triệu nếu đủ 45 ngày.
```

```reveal
title: 3. "Domino": chậm 20 ngày, sao đại lý vật tư mất tiền?
Tiền đi theo dây: nhà xuất khẩu → chị Hoa → 8 hộ → đại lý; không ai có vốn dự phòng.
```

```reveal
title: 4. Ai trả bên tài trợ trong chuỗi, từ tài khoản nào?
**Chị Hoa**, từ tài khoản chị; mua lại khoản phải thu là bao thanh toán (factoring), dịch vụ khác.
```

## Kiểm tra

```quiz
? NĐ 156/2025 cho vay không thế chấp tới 500 triệu. Với chị Hoa?
- Ngân hàng phải duyệt nếu chị xin
+ Ngân hàng được phép, nhưng tự quyết
- Lãi suất do Nhà nước quy định
! "Được phép" không phải "sẽ được"; năm lý do kia vẫn còn.

? Tám hộ giao trước, nhận tiền sau 45 ngày. Thực chất?
+ Hộ cho chị Hoa vay bằng hàng
- Chị Hoa cho hộ vay
- Mua bán sòng phẳng
! 3.000 đ/kg họ đòi thêm là giá khoản vay.

? Nguồn nào đắt nhất quy ra %/năm?
- Bên tài trợ trong chuỗi, khoảng 30%
- Nông hộ gối đầu, khoảng 16%
+ Nhà xuất khẩu ứng trước, khoảng 36%
! 40 triệu ép giá cho 900 triệu, 45 ngày ≈ 3%/tháng.

? Bên tài trợ trong chuỗi dựa chủ yếu vào đâu?
- Sổ đỏ và giá trị kho thuê
+ Đơn mua, lịch sử giao, kiểm chất lượng
- Lãi suất niêm yết ngân hàng
! Đứng trong giao dịch nên dựa dòng hàng, dữ liệu.
```

## Đọc thêm

- [Nghị định 156/2025/NĐ-CP, văn bản gốc](https://vbpl.moj.gov.vn/TW/Lists/vbpq/Attachments/178414/Ngh%E1%BB%8B%20%C4%91%E1%BB%8Bnh%20156-2025-N%C4%90-CP.docx): trần vay không tài sản bảo đảm.
- [Báo Pháp luật, nông dân khó vay](https://doanhnhan.baophapluat.vn/ly-do-nguoi-nong-dan-gap-kho-khi-vay-von-khac-phuc-hau-qua-bao-lu.md): "được phép" chưa thành "được vay".
