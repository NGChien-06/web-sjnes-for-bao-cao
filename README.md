# SJNES Website

Trang web giới thiệu dự án **SJNES** - trình giả lập Nintendo Entertainment System (NES/Famicom) viết bằng C++, Qt6 và SDL2. Website gồm trang giới thiệu, forum dành cho người dùng và trang quản trị riêng dành cho quản trị viên.

## Tính năng chính

- Giao diện retro-modern với hiệu ứng CRT và điều hướng mượt.
- Giới thiệu dự án, tính năng, kiến trúc phần cứng, bảng phím bấm và lộ trình phát triển.
- Diễn đàn kiểu forum: danh sách chủ đề theo chuyên mục, tìm kiếm, lọc khu vực, sắp xếp theo mới nhất / trả lời / lượt xem.
- Chủ đề ghim, lượt xem, thả tim, trích dẫn (quote), phân trang phản hồi và hồ sơ tác giả trong mỗi bài viết.
- Người dùng đã đăng nhập có thể tạo chủ đề tại `NEW-POST.html` và phản hồi trong trang chủ đề; chủ đề chỉ hiển thị công khai sau khi quản trị viên duyệt.
- Đăng nhập / đăng ký tài khoản người dùng ngay trên trang chủ.
- Trang quản trị riêng cho tài khoản admin:
  - Thống kê tổng người dùng, tài khoản hoạt động, tài khoản bị khóa.
  - Khóa / mở khóa / xóa tài khoản người dùng.
  - Tìm kiếm người dùng.
  - Duyệt / từ chối (kèm lý do) / xóa chủ đề do người dùng gửi, có số chủ đề chờ duyệt.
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
├── FORUM.html              # Trang danh sách chủ đề của forum
├── NEW-POST.html           # Trang tạo chủ đề + theo dõi trạng thái chủ đề của tôi
├── POST.html               # Trang xem chủ đề và phản hồi (?id=...)
├── ADMIN.html              # Trang đăng nhập và bảng điều khiển quản trị
├── PROFILE.html            # Trang hồ sơ người dùng
├── FORUM/                  # Các chủ đề chi tiết (HTML tĩnh)
│   ├── post-template.html  # Mẫu tạo chủ đề tĩnh
│   ├── guide.html          # Hướng dẫn thêm chủ đề
│   ├── guide.md
│   ├── fds.html
│   ├── nsf-music.html
│   ├── sound-monitor.html
│   └── sjnes-26.html
├── CSS/
│   ├── main.css            # Style chính của trang chủ
│   ├── forum.css           # Style cho trang forum, chủ đề và phản hồi
│   └── auth.css            # Style cho đăng nhập, modal và trang quản trị
├── JS/
│   ├── auth.js             # Xử lý tài khoản, phiên đăng nhập, phân quyền
│   ├── login.js            # Logic modal đăng nhập / đăng ký trên trang chủ
│   ├── forum.js            # Lưu chủ đề, phản hồi, thả tim, lượt xem, trạng thái duyệt
│   ├── forum-list.js       # Tìm kiếm, lọc, sắp xếp danh sách và thống kê diễn đàn
│   ├── thread.js           # Hiển thị chủ đề, trích dẫn, thả tim, phân trang phản hồi
│   ├── new-post.js         # Logic trang tạo chủ đề
│   ├── admin.js            # Logic bảng điều khiển quản trị
│   └── main.js             # Hiệu ứng trang chủ, menu di động, CRT, toast
├── IMAGES/
│   └── SJNES.ico
└── README.md
```

## Quy trình tạo chủ đề, phản hồi và kiểm duyệt

1. Người dùng đăng nhập, vào **Forum → Viết bài** (`NEW-POST.html`), nhập tiêu đề, chuyên mục, mô tả ngắn, nội dung rồi gửi.
2. Chủ đề có trạng thái **Chờ duyệt**: chỉ tác giả và quản trị viên xem được, chưa hiện ở `FORUM.html`.
3. Quản trị viên vào `ADMIN.html` → **Duyệt chủ đề**, đọc nội dung rồi chọn **Duyệt**, **Từ chối** (có thể ghi lý do) hoặc **Xóa**. Chỉ tài khoản admin có quyền duyệt/từ chối chủ đề của người dùng.
4. Chủ đề **Đã đăng** xuất hiện ở mục "Chủ đề từ cộng đồng" trong `FORUM.html`. Chủ đề bị từ chối hiển thị lý do ở trang của tác giả.
5. Người dùng đã đăng nhập có thể gửi **phản hồi** trong trang chủ đề (`POST.html`); tác giả phản hồi hoặc admin có thể xóa phản hồi.
6. Chủ đề của tài khoản admin được đăng ngay, không cần duyệt.

## Chức năng diễn đàn

- **Tìm kiếm** theo tiêu đề, tác giả, chuyên mục; **lọc** theo khu vực và **sắp xếp** theo mới nhất / nhiều trả lời / nhiều lượt xem (`JS/forum-list.js`).
- **Chủ đề ghim** hiển thị đầu danh sách; mỗi chủ đề có số trả lời, lượt xem và hoạt động cuối.
- **Trang chủ đề** hiển thị hồ sơ tác giả (vai trò, ngày tham gia, số bài viết), nội dung, **thả tim**, **trích dẫn** và **phân trang phản hồi** (`JS/thread.js`).
- Lượt xem tăng khi mở chủ đề; số liệu thống kê và "Bài mới nhất" ở sidebar được cập nhật động.

Nội dung chủ đề và phản hồi là văn bản thường (tách đoạn bằng dòng trống) và luôn được hiển thị bằng `textContent`, nên mã HTML/JS chèn vào sẽ không được thực thi.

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

Đây là hệ thống đăng nhập và kiểm duyệt **demo phía client**, phục vụ mục đích học tập và báo cáo. Tài khoản, mật khẩu và phiên đăng nhập được lưu trong `localStorage` nên không phù hợp để triển khai thực tế. Đặc biệt, chủ đề cũng lưu trong `localStorage` của từng trình duyệt, nên bài gửi từ máy này **không tự xuất hiện ở máy của admin** hay của người đọc khác. Để chạy thật cần backend + cơ sở dữ liệu; có thể thay các hàm `readPosts`/`writePosts` trong `JS/forum.js` bằng lời gọi API. Khi cần sử dụng thật, cần xây dựng backend, mã hóa mật khẩu và xác thực phía máy chủ.

## Liên kết dự án

- Kho mã nguồn: [https://github.com/NGChien-06/SJNES](https://github.com/NGChien-06/SJNES)
