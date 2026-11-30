# hello-world

Ứng dụng đăng ký/đăng nhập React + PHP + MySQL với trang quản trị admin.

## Yêu cầu

- PHP 8.1 trở lên, extension `pdo_mysql` và `mbstring`.
- MySQL 8+ hoặc MariaDB tương thích.
- Node.js/npm để build giao diện React; Node.js không cần chạy trên shared hosting sau khi build.
- HTTPS/SSL cho website và API.

## Chạy dự án ở máy local

1. Tạo database MySQL và import `backend/database/schema.sql`.
2. Sao chép `backend/config.example.php` thành `backend/config.php`, điền thông tin kết nối database. Không commit file `config.php` chứa mật khẩu.
3. Chạy API:
   ```bash
   php -S 127.0.0.1:8000 -t backend/public backend/public/index.php
   ```
4. Ở terminal khác, chạy frontend:
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
5. Mở địa chỉ Vite hiển thị trong terminal, thường là `http://localhost:5173`.

## Tạo tài khoản quản trị admin

Đăng ký tài khoản thường trước, rồi chạy SQL trong phpMyAdmin/MySQL (thay email bằng email tài khoản của bạn):

```sql
UPDATE users SET role = 'admin' WHERE email = 'email-cua-ban@example.com';
```

Đăng xuất và đăng nhập lại. API đăng ký chỉ tạo tài khoản `user`, không cho người dùng tự cấp quyền admin.

## API chính

API dùng JSON, PHP session cookie và CSRF token:

- `GET /api/health`
- `GET /api/auth/csrf`
- `POST /api/auth/register` — `{ "name", "email", "password" }`
- `POST /api/auth/login` — `{ "email", "password" }`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `GET /api/admin/users` — chỉ admin
- `DELETE /api/admin/users/{id}` — chỉ admin; không xóa được chính mình hoặc admin khác

Các request POST/DELETE cần gửi header `X-CSRF-Token`, lấy token từ endpoint `/api/auth/csrf`. Nên để frontend và API cùng origin để cookie phiên hoạt động đơn giản, không phải bật CORS rộng.

## Hướng dẫn triển khai hosting

- [WordPress.com (không dùng cPanel/DirectAdmin)](docs/WORDPRESS-COM.md): giải thích giới hạn managed hosting và cách dùng host riêng cho ứng dụng, liên kết từ WordPress.com.
- [cPanel và WordPress self-hosted](docs/CPANEL-WORDPRESS.md): cài trên cPanel và dùng chung hosting với WordPress.
- [DirectAdmin / WorldSpace](docs/DEPLOYMENT.md): cài đặt PHP + MySQL trên shared hosting.
- [PHP + MySQL (hướng dẫn tổng quát)](docs/DEPLOYMENT-PHP-MYSQL.md)
- [ASP.NET Core / IIS](docs/DEPLOYMENT-ASPNET.md): dành cho trường hợp chuyển backend sang .NET; mã PHP hiện tại không chạy trực tiếp trên IIS như ứng dụng ASP.NET.

## Lưu ý bảo mật

- Chỉ sử dụng HTTPS trên production; không dùng MySQL root cho ứng dụng.
- Giữ `config.php` chứa credentials ngoài web root nếu có thể và không commit secrets.
- Không bật wildcard CORS với cookie credentials. Khi frontend/API cùng origin thì không cần mở CORS.
- Dùng mật khẩu mạnh, backup database, cập nhật PHP và kiểm thử phân quyền admin trước khi đưa website vào sử dụng.
