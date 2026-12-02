# Cách thêm bài viết cho blog SJNES

Mỗi bài viết là một trang HTML riêng trong thư mục `BLOG`. Trang danh sách là `BLOG.html` ở thư mục gốc.

1. Sao chép `BLOG/BAI-VIET-MAU.html` và đổi tên thành đường dẫn ngắn, không dấu, ví dụ `huong-dan-rom.html`.
2. Mở file mới bằng VS Code hoặc Notepad. Thay `TÊN BÀI VIẾT`, `CHUYÊN MỤC`, `MÔ TẢ NGẮN` và viết nội dung trong phần `blog-article-body`.
3. Mở `BLOG.html`. Sao chép một thẻ `<a class="blog-card ...">...</a>` trong `blog-grid`, sửa tiêu đề/mô tả/chuyên mục và đặt liên kết thành `BLOG/huong-dan-rom.html`.
4. Lưu các file và tải cả `BLOG.html`, thư mục `BLOG` cùng stylesheet `CSS/blog.css` lên hosting.

Nội dung bài viết dùng HTML cơ bản: `<p>` cho đoạn văn, `<h2>` cho tiêu đề mục, `<ul><li>` cho danh sách, `<a href="...">` cho liên kết. Giữ nguyên các đường dẫn stylesheet và nút quay lại trong file mẫu.

Website hiện là HTML tĩnh, chưa có trình biên tập bài viết trực tiếp trên hosting. Phần đăng nhập chỉ dùng cho tài khoản người dùng và quản trị viên, không dùng để đăng bài. Muốn đăng bài, hãy sửa các file như các bước trên rồi tải phiên bản cập nhật lên website.

## Cách mới: đăng bài trực tiếp

Người dùng đăng nhập rồi vào `DANG-BAI.html` để gửi bài. Bài sẽ chờ quản trị viên duyệt tại `ADMIN.html` → Duyệt bài viết; sau khi duyệt sẽ tự xuất hiện trong `BLOG.html`. Cách sửa file HTML thủ công ở trên vẫn dùng được cho bài của dự án.
