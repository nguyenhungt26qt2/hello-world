# Hello World — React + PHP + MySQL

Ứng dụng đăng ký/đăng nhập với giao diện React, REST API PHP, MySQL và trang quản trị admin.

## Công nghệ và yêu cầu

- PHP 8.1+ với `pdo_mysql` và `mbstring`.
- MySQL 8+ hoặc MariaDB tương thích.
- Node.js 20+ và npm để phát triển/build frontend.
- Apache có `.htaccess`/`mod_rewrite` hoặc cấu hình rewrite tương đương.

## Cấu trúc

```text
backend/
  config.example.php      Mẫu cấu hình database (copy thành config.php)
  database/schema.sql     Bảng users
  public/index.php        API router, xác thực và middleware
  public/.htaccess        Rewrite API routes
frontend/
  src/App.jsx             Đăng nhập, đăng ký, dashboard và trang admin
  src/main.jsx            React entry point
  src/styles.css          Responsive styling
  vite.config.js          Dev proxy /api tới PHP
  .env.example            Ví dụ cấu hình frontend
  package.json

docs/                     Hướng dẫn triển khai hosting
```

## Chạy local

1. Tạo database MySQL rồi import schema:
   ```bash
   mysql -u root -p -e 'CREATE DATABASE hello_world CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;'
   mysql -u root -p hello_world < backend/database/schema.sql
   ```
2. Tạo cấu hình riêng, không commit file này:
   ```bash
   cp backend/config.example.php backend/config.php
   ```
   Điền credentials database trong `backend/config.php`.
3. Terminal 1 — chạy PHP API:
   ```bash
   php -S 127.0.0.1:8000 -t backend/public backend/public/index.php
   ```
4. Terminal 2 — chạy React:
   ```bash
   cd frontend
   cp .env.example .env
   npm install
   npm run dev
   ```
5. Mở URL Vite được in ra, thường là `http://localhost:5173`.

## Tạo admin

Đăng ký user thường qua giao diện, sau đó chạy SQL trong MySQL/phpMyAdmin (thay email):

```sql
UPDATE users SET role = 'admin' WHERE email = 'email-cua-ban@example.com';
```

Đăng xuất rồi đăng nhập lại. Endpoint đăng ký luôn tạo role `user`, không nhận role từ client.

## API

Các endpoint dùng JSON và PHP session cookie:

| Method | Path | Quyền |
|---|---|---|
| GET | `/api/health` | Công khai |
| GET | `/api/auth/csrf` | Cấp CSRF token/session |
| POST | `/api/auth/register` | Công khai + CSRF |
| POST | `/api/auth/login` | Công khai + CSRF |
| GET | `/api/auth/me` | Trả user hiện tại nếu đã đăng nhập |
| POST | `/api/auth/logout` | Đã đăng nhập + CSRF |
| GET | `/api/admin/users` | Admin |
| DELETE | `/api/admin/users/{id}` | Admin + CSRF; không xóa admin hay chính mình |

Các POST/DELETE cần header `X-CSRF-Token`. Session cookie là HttpOnly, SameSite=Strict, và Secure khi PHP nhận request qua HTTPS. API trả thông báo lỗi phù hợp, không đưa chi tiết nội bộ ra client.

## Hosting

- [cPanel và WordPress self-hosted](docs/CPANEL-WORDPRESS.md)
- [DirectAdmin / WorldSpace](docs/DEPLOYMENT.md)
- [PHP + MySQL shared hosting](docs/DEPLOYMENT-PHP-MYSQL.md)
- [WordPress.com](docs/WORDPRESS-COM.md) — hướng dẫn sử dụng host riêng cho app và liên kết từ WordPress.com.
- [ASP.NET Core / IIS](docs/DEPLOYMENT-ASPNET.md) — chỉ dùng nếu chuyển backend sang .NET; mã PHP hiện tại không chạy trực tiếp như ứng dụng ASP.NET.

## Bảo mật production

- Không commit `backend/config.php`, credentials, hoặc secrets.
- Chỉ dùng HTTPS; tạo database user riêng, chỉ cấp quyền trên database của ứng dụng.
- Giữ config ngoài document root khi có thể; không bật wildcard CORS với cookies.
- Tạo backup database, cập nhật PHP và kiểm thử quyền admin trước khi public.
- Bổ sung rate limit/monitoring theo khả năng hosting trước khi mở đăng ký công khai rộng rãi.
