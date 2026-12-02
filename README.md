# SJNES Website

Trang web giới thiệu dự án **SJNES** - trình giả lập Nintendo Entertainment System (NES/Famicom) viết bằng C++, Qt6 và SDL2. Website gồm trang giới thiệu, blog dành cho người dùng và trang quản trị riêng dành cho quản trị viên.

## Tính năng chính

- Giao diện retro-modern với hiệu ứng CRT, tay cầm NES tương tác và âm thanh 8-bit.
- Giới thiệu dự án, tính năng, kiến trúc phần cứng, bảng phím bấm và lộ trình phát triển.
- Blog với danh sách bài viết và các trang nội dung chi tiết.
- Người dùng đã đăng nhập có thể viết và gửi bài tại `DANG-BAI.html`; bài chỉ hiển thị trên blog sau khi quản trị viên duyệt.
- Đăng nhập / đăng ký tài khoản người dùng ngay trên trang chủ.
- Trang quản trị riêng cho tài khoản admin:
  - Thống kê tổng người dùng, tài khoản hoạt động, tài khoản bị khóa.
  - Khóa / mở khóa / xóa tài khoản người dùng.
  - Tìm kiếm người dùng.
  - Duyệt / từ chối (kèm lý do) / xóa bài viết do người dùng gửi, có số bài chờ duyệt.
  - Đổi mật khẩu quản trị.
  - Nhật ký hoạt động (đăng nhập, đăng xuất, đăng ký, khóa, xóa...).

## Công nghệ sử dụng

- HTML5, CSS3, JavaScript thuần (không sử dụng framework).
- Font Awesome 6 và Google Fonts (Inter, Press Start 2P).
- `localStorage` để lưu tài khoản, phiên đăng nhập và nhật ký hoạt động ở phía client.

## Cấu trúc thư mục

```
.
├── INDEX.html              # Trang chủ dành cho người dùng
├── BLOG.html               # Trang danh sách bài viết
├── DANG-BAI.html           # Trang viết bài + theo dõi trạng thái bài của tôi
├── BAI-VIET.html           # Trang đọc bài do người dùng đăng (?id=...)
├── ADMIN.html              # Trang đăng nhập và bảng điều khiển quản trị
├── BLOG/                   # Các bài viết chi tiết
├── CSS/
│   ├── giaodien.css        # Style chính của trang chủ
│   ├── blog.css            # Style cho trang blog
│   └── dangnhap.css        # Style cho đăng nhập, modal và trang quản trị
├── JS/
│   ├── auth.js             # Xử lý tài khoản, phiên đăng nhập, phân quyền
│   ├── dangnhap.js         # Logic modal đăng nhập / đăng ký trên trang chủ
│   ├── baiviet.js          # Lưu bài, trạng thái chờ duyệt/đã duyệt/từ chối, phân quyền
│   ├── dangbai.js          # Logic trang đăng bài
│   ├── quanri.js           # Logic bảng điều khiển quản trị
│   └── lenh.js             # Hiệu ứng trang chủ, tay cầm ảo, âm thanh, CRT
├── IMAGES/
│   └── SJNES.ico
└── README.md
```

## Quy trình đăng bài và kiểm duyệt

1. Người dùng đăng nhập, vào **Blog → Viết bài** (`DANG-BAI.html`), nhập tiêu đề, chuyên mục, mô tả ngắn, nội dung rồi gửi.
2. Bài có trạng thái **Chờ duyệt**: chỉ tác giả và quản trị viên xem được, chưa hiện ở `BLOG.html`.
3. Quản trị viên vào `ADMIN.html` → **Duyệt bài viết**, đọc nội dung rồi chọn **Duyệt**, **Từ chối** (có thể ghi lý do) hoặc **Xóa**.
4. Bài **Đã đăng** xuất hiện ở mục "Bài viết từ cộng đồng" trong `BLOG.html`. Bài bị từ chối hiển thị lý do ở trang của tác giả.
5. Bài của tài khoản admin được đăng ngay, không cần duyệt.

Nội dung bài viết là văn bản thường (tách đoạn bằng dòng trống) và luôn được hiển thị bằng `textContent`, nên mã HTML/JS chèn vào sẽ không được thực thi.

## Chạy dự án

Chạy lệnh sau tại thư mục gốc của dự án:

```bash
python3 -m http.server 8000
```

Sau đó mở trình duyệt tại:

```text
http://localhost:8000/INDEX.html
```

Có thể dùng extension **Live Server** trong VS Code. Không nên mở trực tiếp file HTML bằng `file://` vì một số trình duyệt có thể chặn `localStorage` hoặc tài nguyên.

## Tài khoản demo

| Vai trò | Tên đăng nhập | Mật khẩu | Trang sử dụng |
| --- | --- | --- | --- |
| Người dùng | `user` | `user123` | `INDEX.html` |
| Quản trị viên | `admin` | `admin123` | `ADMIN.html` |

Người dùng cũng có thể tự đăng ký tài khoản mới từ modal đăng nhập trên trang chủ.

### Luồng đăng nhập

- Đăng nhập bằng tài khoản người dùng trên trang chủ: ở lại trang chủ, nút **Đăng nhập** được thay bằng tên đăng nhập hiện tại kèm nút đăng xuất.
- Đăng nhập bằng tài khoản admin trên trang chủ: hệ thống tự động chuyển sang `ADMIN.html`.
- Tài khoản người dùng không thể truy cập bảng điều khiển quản trị.
- Tài khoản admin có thể truy cập trực tiếp `ADMIN.html` để đăng nhập.

## Tùy chỉnh tài khoản mặc định

Tài khoản mặc định được khai báo trong `JS/auth.js`:

```js
const DEFAULT_USERS = [
    {
        username: "admin",
        password: "admin123",
        role: "admin",
        displayName: "Quản trị viên",
        status: "active",
        createdAt: "2026-01-01T08:00:00.000Z"
    },
    {
        username: "user",
        password: "user123",
        role: "user",
        displayName: "Người dùng",
        status: "active",
        createdAt: "2026-01-01T08:00:00.000Z"
    }
];
```

Có thể đổi tên đăng nhập, mật khẩu hoặc tên hiển thị tại đây. Dữ liệu đã lưu trong trình duyệt sẽ không tự cập nhật theo giá trị mới; cần xóa `localStorage` của trang nếu muốn tạo lại dữ liệu mặc định.

## Lưu ý bảo mật

Đây là hệ thống đăng nhập và kiểm duyệt **demo phía client**, phục vụ mục đích học tập và báo cáo. Tài khoản, mật khẩu và phiên đăng nhập được lưu trong `localStorage` nên không phù hợp để triển khai thực tế. Đặc biệt, bài viết cũng lưu trong `localStorage` của từng trình duyệt, nên bài gửi từ máy này **không tự xuất hiện ở máy của admin** hay của người đọc khác. Để chạy thật cần backend + cơ sở dữ liệu; có thể thay các hàm `readPosts`/`writePosts` trong `JS/baiviet.js` bằng lời gọi API. Khi cần sử dụng thật, cần xây dựng backend, mã hóa mật khẩu và xác thực phía máy chủ.

## Liên kết dự án

- Kho mã nguồn: [https://github.com/NGChien-06/SJNES](https://github.com/NGChien-06/SJNES)
