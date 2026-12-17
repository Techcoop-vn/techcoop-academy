---
id: m2-check
title: "Kiểm nhanh B2: vì sao người ở giữa thiếu tiền"
level: mastery
kind: checkpoint
minutes: 5
roles: [all]
prereq: [books-101-story]
summary: Năm phút tự chấm sau B2, có một câu ôn B1. Bốn câu trắc nghiệm, một bài tính số ngày tiền bị kẹt với số mới, một câu trả lời ngắn có thang điểm.
owner_team: academy
verified: 2026-12-03
goals:
  - Tính được số ngày tiền bị kẹt và số vốn bị giam từ ba con số DIO, DSO, DPO
  - Giải thích vì sao một người bán có lời mà vẫn không trả được nợ
sources:
  - https://corporatefinanceinstitute.com/resources/accounting/cash-conversion-cycle/
  - https://vbpl.moj.gov.vn/TW/Lists/vbpq/Attachments/178414/Ngh%E1%BB%8B%20%C4%91%E1%BB%8Bnh%20156-2025-N%C4%90-CP.docx
  - https://thuvienphapluat.vn/phap-luat-nha-dat/tai-ve-toan-bo-phu-luc-thong-tu-992025ttbtc-thay-the-thong-tu-200-2014-tu-01012026-10694.html
---

| Tự chấm, có một câu ôn B1 | Mức đạt |
|---|---|
| Trắc nghiệm | Đúng ít nhất 3/4 |
| Bài 1, tính | Đúng cả hai số |
| Bài 2, trả lời ngắn | Được 2/3 điểm |
| Chưa đạt | Ôn theo bảng cuối bài; vẫn học tiếp B3 |

Làm trong 5 phút, không mở lại bài cũ.

## Làm

### Bài 1. Một đại lý tiêu bị giam bao nhiêu vốn?

```facts
title: Đại lý thu mua tiêu (số minh hoạ)
15 ngày :: hàng nằm kho (DIO)
30 ngày :: người mua trả sau (DSO)
5 ngày :: nông hộ cho nợ (DPO)
200 tr :: mua hàng mỗi ngày
```

Số ngày tiền kẹt (CCC)? Cần sẵn bao nhiêu vốn?

```reveal
title: Xem đáp án bài 1
| | |
|---|---|
| CCC | DIO + DSO − DPO = 15 + 30 − 5 = **40 ngày** |
| Vốn bị giam | 200 triệu × 40 = **8 tỷ** |
| Lỗi hay gặp | Cộng DPO ra 50 ngày; DPO phải **trừ** |

Sai thì ôn [Khoảng trống vốn](#l-working-capital-story), bước 4 và 5.
```

### Bài 2. Lời 60 triệu mà không trả được nông hộ

| Chị Hoa | Số tiền |
|---|---|
| Mua 20 tấn tiêu | 3 tỷ: trả ngay 2,2 tỷ, nợ 8 hộ 800 triệu |
| Thuê xe, bao, công | 40 triệu |
| Hoá đơn, trả sau 45 ngày | 3,1 tỷ |
| Sổ cuối tháng | Lời 60 triệu, nhưng không trả được 8 hộ |

Viết hai, ba câu: vì sao?

```reveal
title: Thang 3 điểm cho bài 2
| Ý, mỗi ý 1 điểm | |
|---|---|
| Lời là số trên sổ | 3,1 tỷ − 3 tỷ − 40 triệu = 60 triệu, không phải tiền |
| Tiền nằm ở phải thu | 3,1 tỷ, ngày 45 mới về |
| Tiền mặt đã ra hết | Vốn 2,24 tỷ chi hết, tài khoản về 0 |
| 0 điểm | "Chị tiêu hoang", "tính sai lời" |

Dưới 2 điểm thì ôn [Sổ sách 101](#l-books-101-story), bước 5 và 6.
```

## Kiểm tra

```quiz
? Ôn B1. Dòng nào mỏng nhất ở đầu chuỗi?
- Dòng hàng, chưa cân, phân loại
+ Dòng giấy, thường chỉ phiếu cân tay
- Dòng tiền, hộ chưa được trả
! Từ nhà xuất khẩu mới có hợp đồng; ôn bước 2, 5 [bài chuỗi cà phê](#l-agri-chain-story).

? Sổ báo lời 60 triệu. Tài khoản thì sao?
- Được cộng đúng 60 triệu
- Có ít nhất 60 triệu
+ Không nói gì, tiền có thể là 0
! Chỉ dòng sao kê mới là tiền; ôn bước 5 bài sổ sách.

? Vì sao ngân hàng thường chưa cho người thu gom vay?
- Lãi nông nghiệp thấp hơn ngành khác
+ Thiếu tài sản, sổ sách, tiền theo mùa
- Luật cấm cá nhân kinh doanh vay
! Còn giá biến động, khoản nhỏ thẩm định đắt; ôn bước 2 tới 5 bài ngân hàng.

? Bên có vốn trả HTX ngay, nhà máy trả sau 45 ngày. Khoảng chờ đi đâu?
- Biến mất, HTX đã có tiền
- Vẫn ở HTX
+ Sang bên có vốn, kèm rủi ro trả chậm
! Nên bên có vốn thu phí, thẩm định người mua; ôn bước 9, 10 bài khoảng trống vốn.
```

| Câu sai | Ôn lại |
|---|---|
| Quiz câu 1 | [Một hạt cà phê đi từ Đắk Lắk ra thế giới](#l-agri-chain-story), bước 2, 5 |
| Bài 1, quiz câu 4 | [Khoảng trống vốn](#l-working-capital-story), bước 4, 5, 9, 10 |
| Quiz câu 3 | [Ngân hàng nói 'chưa'](#l-bank-gap-story), bước 2 tới 5 |
| Bài 2, quiz câu 2 | [Sổ sách 101](#l-books-101-story), bước 5, 6, 12 |

## Đọc thêm

- [Sổ sách 101](#l-books-101-story), bước 6: bảng cân đối.
- [Khoảng trống vốn](#l-working-capital-story): thêm hai bài tính CCC.
