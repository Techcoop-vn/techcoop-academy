## Thay đổi gì

<!-- Bài nào (id), vì sao. Một đến ba dòng. -->

## Năm cổng trước khi merge

Tick từng cổng; cổng không áp dụng thì ghi `n/a` và lý do.

### 1. Input constraint (đầu vào)
- [ ] Mọi khẳng định về hệ thống đến từ code hoặc tài liệu có citation; không bịa, chỗ chưa chắc ghi rõ là chưa xác minh
- [ ] Không bí mật: không mật khẩu, token, chuỗi kết nối, IP nội bộ (AUTHORING.md, nguyên tắc 3)
- [ ] Dữ kiện chính sách có hạn đã có `fact_owner` và `valid_until` hoặc `review_due`

### 2. Format (định dạng)
- [ ] `python3 build.py --dry`: 0 ERROR
- [ ] `python3 build.py --words`: 0 bài vượt ngân sách 120 chữ
- [ ] Front matter đủ khoá, có `owner_team` nằm trong `content/owners.json`; heading đúng năm phần, đúng thứ tự (mẫu ở `templates/`)
- [ ] Đổi `owner_team` hoặc `content/owners.json` thì đã chạy `python3 build.py --codeowners`

### 3. Citation (nguồn)
- [ ] `python3 build.py --dry --check --repos ..`: 0 citation gãy, 0 `make` target lạ
- [ ] Đọc thêm có link hoặc citation kiểm được (đường dẫn file có tiền tố repo)

### 4. Independent review (người khác duyệt)
- [ ] Một người không phải tác giả đã đọc bài: reviewer của `owner_team`, hoặc người ở dòng `*` trong `.github/CODEOWNERS`
- [ ] Dữ kiện nghiệp vụ đã được `fact_owner` xác nhận (ghi tên và ngày ở đây)

### 5. Content test (thử nội dung)
- [ ] Đã build rồi mở `dist/standalone.html`: đọc lại bài, bấm hết sơ đồ, quiz, lab
- [ ] Mỗi quiz có ít nhất 3 câu, lời giải thích một câu, đáp án đúng không lộ vì dài hơn
- [ ] Lệnh trong lab chạy được như viết (dòng `$` chỉ là lệnh shell)

## Bằng chứng

<!-- Dán dòng cuối của các lệnh ở cổng 2 và 3. Thay đổi giao diện: ảnh desktop và mobile. -->
