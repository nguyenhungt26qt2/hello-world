# Deploy ứng dụng lên hosting PHP + MySQL

Hướng dẫn tổng quát cho shared hosting có PHP và MySQL/MariaDB (cPanel, DirectAdmin hoặc panel tương tự). Tên menu có thể khác theo nhà cung cấp. Trước khi mua gói, xác nhận hosting hỗ trợ PHP 8.1+, PDO MySQL (`pdo_mysql`), `mbstring`, HTTPS và rewrite bằng `.htaccess`.

## 1. Build frontend React

Trên máy tính có Node.js và npm, tại thư mục frontend:

```bash
cd frontend
npm ci
npm run build
```

Nếu chưa có `package-lock.json`, chạy `npm install` thay cho `npm ci`. Build tạo thư mục `dist/`. Tải **nội dung bên trong** `dist/` lên document root domain, ví dụ `public_html/`; file `index.html` cần nằm ngay trong document root. Không tải `node_modules/` lên hosting. Nếu ứng dụng đặt ở thư mục con như `/app/`, cần cấu hình Vite `base` đúng đường dẫn trước khi build và đặt API URL theo đúng vị trí thực tế.

Tạo `.htaccess` cạnh `index.html` để các route React hoạt động khi refresh:

```apache
Options -Indexes
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]
  RewriteRule ^ index.html [L]
</IfModule>
```

Nếu frontend và API cùng domain, dùng đường dẫn API tương đối như `/api`. Giữ rule API riêng để các request `/api/...` được chuyển tới PHP, không bị React fallback bắt mất.

## 2. Tạo database

Trong hosting control panel:

1. Tạo database MySQL/MariaDB.
2. Tạo user riêng với mật khẩu mạnh và cấp quyền trên database đó.
3. Mở phpMyAdmin, chọn đúng database và import file schema dự án (ví dụ `backend/database/schema.sql`, nếu có trong mã nguồn).
4. Ghi chính xác database host, tên database, username và password do panel cung cấp. Shared hosting thường thêm prefix tên tài khoản vào DB/user; đừng tự bỏ prefix.

Không dùng tài khoản MySQL `root` cho ứng dụng và không mở kết nối MySQL từ xa nếu không cần. PHP và database cùng hosting thường kết nối qua `localhost` hoặc giá trị host do nhà cung cấp chỉ định.

## 3. Tải PHP API và cấu hình database

- Đặt public entry point của API trong đường dẫn thích hợp, ví dụ `public_html/api/` hoặc document root của subdomain `api.example.com`.
- Nếu có thể, đặt mã nguồn riêng và file chứa mật khẩu DB **ngoài document root**. Chỉ public các file API cần phục vụ HTTP.
- Tạo file cấu hình từ mẫu của dự án, nhập credentials của hosting và đảm bảo file secrets không được đưa lên Git.
- Kiểm tra API có dùng prepared statements, hash mật khẩu bằng `password_hash()`/`password_verify()`, kiểm tra quyền admin phía server, và không trả lỗi nội bộ hoặc credentials cho client.
- Bật các extension cần thiết trong PHP Selector/MultiPHP INI Editor nếu panel cho phép. Nếu thiếu `pdo_mysql`, nhờ nhà cung cấp bật.

Không đặt cấu hình DB trong thư mục public có thể tải/xem được. Nếu nhà cung cấp không cho lưu ngoài document root, hỏi họ cách bảo vệ file config và xác minh từ trình duyệt rằng config không thể bị truy cập.

## 4. HTTPS và kiểm thử

Bật SSL/AutoSSL/Let's Encrypt trong panel hoặc nhờ nhà cung cấp cấp chứng chỉ. Dùng HTTPS cho cả trang React lẫn API; đừng gửi thông tin đăng nhập qua HTTP.

Kiểm thử sau triển khai:

1. Mở trang chính và xác nhận JS/CSS tải thành công.
2. Kiểm tra endpoint health API (nếu dự án có), ví dụ `/api/health`.
3. Đăng ký tài khoản thường, đăng xuất rồi đăng nhập lại.
4. Xác nhận tài khoản thường không gọi được endpoint admin; chỉ role admin được phép xem/quản lý người dùng.
5. Mở một route React trực tiếp rồi refresh; kiểm tra API route vẫn trả JSON, không trả `index.html`.
6. Kiểm tra PHP error log trong panel nếu API trả 500; không bật `display_errors` trên production.
7. Sao lưu database, thay mật khẩu thử nghiệm và giới hạn quyền database user ở mức cần thiết.

## Lỗi thường gặp

- **Database connection failed:** xác minh DB host, prefix DB/user, mật khẩu, quyền user và extension `pdo_mysql`.
- **API 404:** kiểm tra vị trí `index.php`, URL base của API, `.htaccess` và rewrite support.
- **Trang React 404 khi refresh:** `.htaccess` không được áp dụng hoặc fallback đặt sai thư mục.
- **API trả HTML thay JSON:** quy tắc SPA rewrite đang bắt cả đường dẫn API; sửa thứ tự/điều kiện rewrite.
- **Login/CSRF/session không ổn định:** cùng origin, HTTPS và cookie session hoạt động; kiểm tra PHP session storage/quota và log.
- **Lỗi 500:** xem error log; không hiển thị stack trace cho khách truy cập.

Tên menu, host DB và khả năng cấu hình document root phụ thuộc gói hosting. Với lỗi quyền server hoặc thiếu extension, liên hệ nhà cung cấp thay vì cấp quyền tệp quá rộng.
