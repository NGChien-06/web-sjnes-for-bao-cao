# Cách thêm chủ đề cho forum SJNES

Mỗi chủ đề là một trang HTML riêng trong thư mục `FORUM`. Trang danh sách là `FORUM.html` ở thư mục gốc.

1. Sao chép `FORUM/post-template.html` và đổi tên thành đường dẫn ngắn, không dấu, ví dụ `rom-guide.html`.
2. Mở file mới bằng VS Code hoặc Notepad. Thay `TÊN CHỦ ĐỀ`, `CHUYÊN MỤC`, `MÔ TẢ NGẮN` và viết nội dung trong phần `forum-article-body`.
3. Mở `FORUM.html`. Sao chép một thẻ `<a class="forum-card ...">...</a>` trong `forum-grid`, sửa tiêu đề/mô tả/chuyên mục và đặt liên kết thành `FORUM/rom-guide.html`.
4. Lưu các file và tải cả `FORUM.html`, thư mục `FORUM` cùng stylesheet `CSS/forum.css` lên hosting.

Nội dung chủ đề dùng HTML cơ bản: `<p>` cho đoạn văn, `<h2>` cho tiêu đề mục, `<ul><li>` cho danh sách, `<a href="...">` cho liên kết. Giữ nguyên các đường dẫn stylesheet và nút quay lại trong file mẫu.

Website hiện là HTML tĩnh, chưa có trình biên tập chủ đề trực tiếp trên hosting. Phần đăng nhập chỉ dùng cho tài khoản người dùng và quản trị viên, không dùng để đăng bài. Muốn đăng bài, hãy sửa các file như các bước trên rồi tải phiên bản cập nhật lên website.

## Cách mới: đăng bài trực tiếp

Người dùng đăng nhập rồi vào `NEW-POST.html` để gửi bài. Bài sẽ chờ quản trị viên duyệt tại `ADMIN.html` → Duyệt chủ đề; sau khi duyệt sẽ tự xuất hiện trong `FORUM.html`. Cách sửa file HTML thủ công ở trên vẫn dùng được cho bài của dự án.
