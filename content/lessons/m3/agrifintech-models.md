---
id: agrifintech-models
title: "TechCoop so với thế giới: ba mô hình"
level: foundation
kind: concept
minutes: 5
roles: [all]
prereq: [techcoop-earns-story]
summary: Ba mô hình kinh doanh mà TechCoop ghép lại - mua rồi bán lại, tài trợ trong chuỗi, thẩm định bằng dữ liệu - và ba bài học từ những công ty đi trước đã ngã.
owner_team: academy
verified: 2026-11-26
goals:
  - Gọi tên ba mô hình TechCoop ghép lại và chỉ ra mỗi mô hình ở đâu trong một đơn đã học
  - Xếp một tình huống mới vào đúng mô hình
  - Nói được ba bài học từ các công ty cùng ngành đã thất bại, và mỗi bài học đòi gì ở hệ thống
sources:
  - https://www.gsma.com/mobilefordevelopment/wp-content/uploads/2021/10/Agri-DFS-Emerging-business-models-to-support-the-financial-inclusion-of-smallholder-farmers.pdf
  - https://www.scmp.com/news/asia/southeast-asia/article/3295771/indonesias-us14-billion-fish-start-faked-most-sales-report-claims
---

## Khởi động

```reveal
title: Đơn cà phê nội địa: TechCoop ký chứng từ với ai?
Mua của HTX, bán cho công ty thu mua; trả HTX ngay, thu khách sau 30 ngày.
```

```reveal
title: Lô tiêu xuất khẩu: TechCoop giữ phần nào của 38 triệu?
Phí tài trợ 18,125; phần còn lại 19,875 chia cho bên bảo lãnh.
```

## Hiểu

GSMA chia agrifintech thành sáu mô hình; phần lớn ghép hai tới bốn. TechCoop ghép ba.

```tree
title: TechCoop ghép ba mô hình trong một đơn
Một đơn của TechCoop | hàng, tiền, giấy đi cùng nhau
  Mua rồi bán lại | offtake: lời từ chênh lệch giá
    Mua của HTX hoặc NCC | hợp đồng mua
    Bán cho công ty thu mua | hợp đồng bán
  Tài trợ trong chuỗi | phí theo ngày tiền chạy trước
    Trả NCC ngay | lô tiêu: 2,5% mỗi 30 ngày
    Thu người mua sau | gốc cộng phí
  Thẩm định bằng dữ liệu | thay tài sản thế chấp
    Kết quả QC | hàng đúng chuẩn
    Lịch sử giao và trả | với TechCoop
```

```seq
title: Ba mô hình dựa vào nhau
actors: mb=Mua bán | lo=Lô hàng | dl=Dữ liệu | td=Thẩm định
mb -> lo: tiền vào đúng lô hàng :: TechCoop đứng tên nên tiền không vào túi khách.
lo -> dl: để lại dữ liệu giao, QC, trả nợ
dl -> td: thẩm định đơn sau :: Thay tài sản thế chấp mà nông nghiệp thường thiếu.
```

Ba công ty ở Indonesia và Kenya ngã theo ba kiểu:

| Đã xảy ra | Hệ thống phải |
|---|---|
| Nợ xấu tăng, mất giấy phép | Theo dõi quá hạn sớm |
| Hai bộ sổ, doanh thu thổi phồng | Một nguồn số, khớp sao kê |
| Người vay, nhân viên khai sai | Trả công khi dữ liệu qua kiểm |

## Làm

Xếp mỗi tình huống vào một mô hình.

```reveal
title: 1. Nhà máy điều đòi tiền ngày 3, người mua Dubai trả ngày 60.
**Tài trợ trong chuỗi**: tiền chạy trước 57 ngày.
```

```reveal
title: 2. Khách chưa có báo cáo kiểm toán, nhưng 12 lô qua QC, trả đúng hạn.
**Thẩm định bằng dữ liệu**: lịch sử thay hồ sơ ngân hàng.
```

```reveal
title: 3. TechCoop đứng tên mua 20 tấn sắn lát, bán đúng lô đó cho nhà máy.
**Mua rồi bán lại**: TechCoop chịu nếu một bên bỏ.
```

```reveal
title: 4. Báo cáo nhà đầu tư lấy doanh thu từ bảng tính, không khớp sao kê.
**Một nguồn số liệu, khớp tiền thật**: đúng kiểu hai bộ sổ.
```

## Kiểm tra

```quiz
? TechCoop khác sàn môi giới nông sản ở đâu?
- Chỉ nối hai bên, thu phí khớp
+ Đứng tên mua và bán, chịu rủi ro
- Chỉ cho vay tiền mặt
! Mua rồi bán lại: TechCoop ký cả hai hợp đồng.

? Tài trợ trong chuỗi kiếm tiền từ đâu?
+ Phí theo số ngày tiền chạy trước
- Lãi vay tiền mặt cho nông hộ
- Phí thuê bao phần mềm hằng tháng
! Như 2,5% mỗi 30 ngày ở lô tiêu.

? Vì sao thẩm định bằng QC thay vì thế chấp?
- Luật cấm thế chấp khi mua nông sản
- QC rẻ hơn thuê định giá
+ Khách thường thiếu tài sản và sổ sách
! Nên ngân hàng nói "chưa" với họ.

? Chống hai bộ sổ, hệ thống phải làm gì?
- Thêm bước duyệt tay
+ Một nguồn số, có vết sửa, khớp sao kê
- Mỗi phòng giữ bảng riêng
! Nhiều bảng riêng chính là cách hai bộ sổ ra đời.
```

## Đọc thêm

| Mô hình | Ví dụ |
|---|---|
| Tài trợ vật tư đầu vụ | Apollo Agriculture (Kenya), DeHaat (Ấn Độ) |
| Mua rồi bán lại, ứng trước | eFishery (Indonesia), Samunnati (Ấn Độ) |
| Sàn B2B kèm tài chính | Ninjacart (Ấn Độ), TaniHub (Indonesia), Twiga Foods (Kenya) |
| Tài trợ trong chuỗi | Samunnati (Ấn Độ) |
| Thẩm định bằng dữ liệu | Apollo Agriculture, TaniFund (Indonesia) |
| Truy xuất và QC | Koltiva (Indonesia) |

- [GSMA, Agri DFS: Emerging business models (2021)](https://www.gsma.com/mobilefordevelopment/wp-content/uploads/2021/10/Agri-DFS-Emerging-business-models-to-support-the-financial-inclusion-of-smallholder-farmers.pdf): nguồn sáu mô hình.
- [SCMP về eFishery (2025)](https://www.scmp.com/news/asia/southeast-asia/article/3295771/indonesias-us14-billion-fish-start-faked-most-sales-report-claims): ca hai bộ sổ.
- [GSMA về Apollo Agriculture](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/blog/ai-driven-smallholder-farmer-lending-in-africa-insights-from-apollo-agriculture/): chấm điểm nông hộ.
