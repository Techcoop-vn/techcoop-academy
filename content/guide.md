## Cách học hiệu quả

- **Đi theo lộ trình của vai trò.** Chọn vai trò ở góc trên bên phải. Lộ trình sắp bài theo sáu chặng; bài sau dựa vào bài trước. Ô "cần học trước" trên một bài nghĩa là còn bài tiên quyết chưa xong.
- **Làm phần Làm.** Đọc sơ đồ tuần tự thì bấm từng bước; gặp đường dẫn code thì mở file và tìm dòng đó. Lab thì chạy thật trên máy.
- **Trả lời trước khi mở đáp án.** Ở phần Khởi động và quiz, tự trả lời trong đầu rồi mới bấm. Nhớ lại có cố gắng là cách để nhớ lâu.
- **Ôn mỗi ngày một chút.** Mục Ôn tập đưa lại câu hỏi đúng lúc sắp quên. Mười phút mỗi sáng là đủ.
- **Hỏi sớm.** Kẹt quá 30 phút ở một bước lab thì hỏi trên kênh của team hoặc hỏi Bảo An ở cuối bài. Ghi lại chỗ kẹt để học viện được sửa.

## Mentor dùng học viện thế nào

1. Gửi người mới link học viện và nhờ họ chọn vai trò ngay trong buổi đầu.
2. Mở mục **Tiến độ nhóm**: người có quyền chỉnh sửa trang thấy tiến độ, tỷ lệ quiz đúng lần đầu và bài tiếp theo của từng người.
3. Mỗi tuần hỏi người mới một luồng end-to-end đã học và nhờ họ vẽ lại trên bảng. Không vẽ lại được là chưa hiểu.
4. Capstone ở chặng Làm chủ có rubric; mentor chấm và góp ý trực tiếp.

## Đóng góp và sửa bài

Nội dung nằm trong thư mục `academy/` (ở workspace TechCoop): mỗi bài một file Markdown trong `content/lessons/`, bản đồ hệ thống trong `content/system.json`, thuật ngữ trong `content/glossary.md`, kế hoạch lộ trình trong `content/plan.json`. Quy chuẩn soạn bài ở `AUTHORING.md`.

```bash
cd academy
python3 build.py --check
```

Lệnh trên dựng lại trang trong `dist/` và kiểm mọi đường dẫn code, số dòng và lệnh `make` với các repo clone bên cạnh. Bài có lỗi thì build báo ERROR kèm tên file.

Khi code đổi làm bài sai: sửa bài, cập nhật ngày `verified` trong front matter, chạy `--check`, rồi xuất bản lại.
