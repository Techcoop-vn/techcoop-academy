---
id: m3-check
title: "Kiểm nhanh B3: TechCoop trong 60 giây"
level: mastery
kind: checkpoint
minutes: 10
roles: [all]
prereq: [agrifintech-models]
summary: Bài tổng hợp đầu tiên, không chấm điểm. Năm câu trắc nghiệm cộng dồn B1 tới B3, một bài ghép hình một đơn của TechCoop, và một bản ghi âm 1 phút cho người ngoài ngành mà mentor nghe.
owner_team: academy
verified: 2026-12-03
goals:
  - Ghép được một hình: ai được trả ngay, ai trả sau, TechCoop kiếm từ đâu, ai chịu khi người mua không trả
  - Giải thích TechCoop trong 1 phút cho người ngoài ngành, không dùng từ chuyên môn chưa giải thích
sources:
  - frappe:techcoop_frappe/techcoop_integrations/groot/handbook_content/products-and-services.md
  - https://english.luatvietnam.vn/tai-chinh/circular-31-2024-tt-nhnn-classification-of-assets-in-the-operation-of-commercial-banks-359315-d1.html
  - https://www.trade.gov/methods-payment
---

Không chấm điểm; mentor nghe bản ghi âm trong 5 phút và chỉ ra một chỗ hiểu sai, nếu có.

```facts
title: Mức đạt để tự kiểm
4/5 :: câu trắc nghiệm, ít nhất
4/4 :: ô của bài ghép hình
2/3 :: điểm bản ghi âm tự chấm
```

Chưa đạt thì ôn theo bảng cuối bài.

## Làm

### Bài 1. Ghép một hình

```facts
title: Số liệu minh hoạ
8 tấn :: điều thô, HTX bán cho xưởng
800 tr :: TechCoop mua của HTX (cần tiền ngay)
820 tr :: bán cho xưởng, trả sau 30 ngày
```

| Câu hỏi | Trả lời của bạn |
|---|---|
| 1. Ai được trả ngay, ai trả sau? | |
| 2. Ai là khách hàng, ai là nhà cung cấp? | |
| 3. TechCoop kiếm từ đâu? | |
| 4. Xưởng không trả thì ai chịu? Có bảo lãnh thì sao? | |

```reveal
title: Xem đáp án bài 1
| Ô | Đáp án |
|---|---|
| 1 | HTX nhận 800 ngay khi giao đủ giấy; xưởng trả 820 sau 30 ngày |
| 2 | Khách: xưởng (trả sau, trong hạn mức). Nhà cung cấp: HTX. Vai do đơn quyết định |
| 3 | 20 triệu = phí 2,5%/30 ngày sẵn trong giá, không cộng theo ngày. Xuất khẩu: phí theo ngày |
| 4 | Nội địa: **TechCoop** mất 800, vẫn trả lãi bên cho vay. Có bảo lãnh: **bên bảo lãnh** bù trước trong khả năng; vượt thì **TechCoop** chịu |
```

### Bài 2. Ghi âm 1 phút

| Yêu cầu | |
|---|---|
| Ghi | Điện thoại, tối đa 1 phút, không đọc giấy |
| Nghe | Người chưa làm nông nghiệp, tài chính |
| Gửi | Bản ghi cho mentor |
| Khung | Vì sao thiếu tiền → ngân hàng chưa giúp → TechCoop đứng đâu → kiếm gì, chịu gì |

```reveal
title: Thang 3 điểm cho bản ghi
| Ý (1 điểm) | Nói được |
|---|---|
| Vấn đề | Bán cần tiền ngay, mua trả sau; ngân hàng chưa cho vay (thiếu tài sản bảo đảm, sổ sách, tiền theo mùa) |
| TechCoop làm gì | Đứng tên hai hợp đồng; trả bên bán khi giao, thu bên mua sau; không đưa tiền cho khách |
| Kiếm gì, chịu gì | Phí, chênh lệch giá; người mua không trả thì TechCoop mất (bảo lãnh bù trước), nên kiểm người mua, đặt hạn mức |

Trừ ý nếu nói "TechCoop cho nông dân vay tiền" hoặc dùng hạn mức, giải ngân mà không giải thích.
```

```check
title: Mentor kiểm khi nghe bản ghi
- [ ] Đúng ai được trả ngay, ai trả sau :: Hay sai: nghĩ TechCoop đưa tiền cho khách
- [ ] TechCoop đứng tên hai hợp đồng, không phải sàn
- [ ] Đúng TechCoop kiếm từ đâu :: Phí nội địa sẵn trong giá bán
- [ ] Đúng ai chịu khi người mua không trả
- [ ] Không từ chuyên môn nào chưa giải thích
- [ ] Chỉ ra một chỗ hiểu sai, nếu có, và bước cần ôn
```

## Kiểm tra

```quiz
? Ôn B1. Trung gian nào của lô cà phê ôm tiền lâu nhất?
- Thương lái, trả tiền mặt tại vườn
- Đại lý, gom hàng nhiều hộ
+ Nhà xuất khẩu, trả đại lý trước
! Càng gần cuối chuỗi càng ôm nhiều tiền, lâu hơn.

? Ôn B2. CCC 57 ngày còn 12 nhờ bên có vốn trả ngay. 45 ngày kia đi đâu?
+ Sang bên có vốn, kèm rủi ro
- Biến mất, người mua trả sớm hơn
- Về nông hộ, họ chờ lâu hơn
! Nên bên có vốn thu phí, thẩm định người mua, đặt hạn mức.

? TechCoop "trả thay khách" 500 triệu cho HTX. Về pháp lý là gì?
- Đưa 500 cho khách tự trả HTX
- Cho HTX vay 500 trong 30 ngày
+ Trả hoá đơn mua; khách nợ hoá đơn bán
! Tiền đi thẳng vào lô hàng, không qua tay khách.

? Mua 500, bán 512,5, khách trả đúng ngày 30. Phí tính sao?
- Cộng dồn theo ngày tới ngày 30
+ Sẵn trong giá bán, nợ 512,5 từ đầu
- Tính khi trả, theo lãi ngân hàng
! Trả sớm được chiết khấu; phí xuất khẩu mới tính theo ngày.

? Lô tiêu có bảo lãnh, người mua trả muộn 10 ngày. Ai thiệt?
- TechCoop, lãi ròng giảm
+ Bên bảo lãnh, phần chia giảm
- Nhà cung cấp, trả lại tiền cọc
! Lãi ròng không đổi, phí tăng theo ngày; phần chia âm thì bên bảo lãnh trả trong khả năng.
```

| Câu sai | Ôn lại |
|---|---|
| Quiz câu 1 | [Một hạt cà phê đi từ Đắk Lắk ra thế giới](#l-agri-chain-story), bước 9 |
| Quiz câu 2 | [Khoảng trống vốn](#l-working-capital-story), bước 9, 10 |
| Quiz câu 3, bài 1 ô 1, 2, 4 | [TechCoop đứng giữa](#l-techcoop-middle-story), bước 3, 4, 9, 10 |
| Quiz câu 4, bài 1 ô 3 | [Một đơn cà phê nội địa](#l-domestic-financing-story), bước 7 |
| Quiz câu 5, bài 1 ô 3, 4 | [Một thương vụ lãi bao nhiêu](#l-techcoop-earns-story), bước 5, 6, 8, 9, 11 |

## Đọc thêm

- [Ba mô hình](#l-agrifintech-models): ví dụ "mua rồi bán lại" trước khi ghi âm.
- [Ai là ai quanh một đơn](#l-cast-story): khi bản ghi thiếu "ai kiểm gì".
