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
3. Mở terminal thứ nhất tại thư mục dự án, chạy API:
   ```bash
   php -S 127.0.0.1:8000 -t backend/public backend/public/index.php
   ```
4. Mở terminal thứ hai, chạy frontend:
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

## Deploy lên cPanel hoặc DirectAdmin

Các bước dưới đây áp dụng cho shared hosting có PHP + MySQL/MariaDB. Tên menu có thể thay đổi theo nhà cung cấp. Trước khi deploy, xác nhận gói hosting hỗ trợ PHP 8.1+, `pdo_mysql`, `mbstring`, HTTPS, `.htaccess`/Apache rewrite và cho phép chạy PHP API.

### 1. Build React

Trên máy tính cài Node.js, tại thư mục frontend:

```bash
cd frontend
npm install
npm run build
```

Build nằm trong `frontend/dist/`. Tải **nội dung bên trong** `dist/` lên document root domain (thường `public_html/`), sao cho `index.html` nằm ở document root. Không tải `node_modules/` lên hosting. Frontend mặc định gọi API tương đối qua `/api`.

Đặt file `.htaccess` cạnh `index.html`, để React route hoạt động khi người dùng refresh trang:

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

Nếu API ở `/api`, bảo đảm thư mục API và `.htaccess` của API được giữ riêng để request API không bị trả về trang `index.html`.

### 2. Tạo database và import schema

**cPanel:** mở **MySQL Database Wizard** (hoặc mục quản lý MySQL), tạo database và database user, cấp user quyền trên database. Mở **phpMyAdmin**, chọn database vừa tạo và import `backend/database/schema.sql`.

**DirectAdmin:** mở **MySQL Management**, tạo database và user, cấp quyền; mở phpMyAdmin trong control panel và import `backend/database/schema.sql`.

Hosting thường tự thêm prefix vào tên database/user. Ghi lại đúng database host, tên database, username và password như control panel cung cấp; host thường là `localhost` nhưng cần theo thông tin nhà cung cấp.

### 3. Tải PHP API và cấu hình

- Tạo thư mục `api/` trong document root, rồi tải nội dung `backend/public/` (gồm `index.php` và `.htaccess`) vào đó. Khi bố trí như vậy, API dùng các URL như `/api/auth/login`.
- Đặt mã backend còn lại và `config.php` ngoài document root nếu hosting cho phép. Tạo `config.php` từ `backend/config.example.php`, điền credentials MySQL. Không đưa mật khẩu database lên GitHub.
- Nếu không thể đặt config ngoài document root, hỏi nhà cung cấp cách khóa truy cập file cấu hình; không để file secrets có thể tải/xem công khai.
- Trong panel chọn PHP 8.1+ và kiểm tra bật `pdo_mysql`, `mbstring`. Bảo đảm `.htaccess`/rewrite được hỗ trợ.
- Bật SSL/AutoSSL/Let's Encrypt trong panel. Dùng HTTPS cho cả trang frontend lẫn API.

Kiểm tra `https://tenmien-cua-ban.example/api/health`; kết quả cần là JSON `{"status":"ok"}`. Nếu API báo 404, kiểm tra đường dẫn `api/`, rewrite và `.htaccess`. Nếu báo 500, xem PHP error log trong control panel; không bật hiển thị stack trace trên website thật.

### 4. Kiểm thử sau deploy

1. Mở website, đăng ký user thường, đăng xuất rồi đăng nhập lại.
2. Xác nhận user thường không truy cập được `/api/admin/users`.
3. Cấp role admin bằng SQL ở phần trên, đăng xuất/đăng nhập lại và thử trang quản trị.
4. Thử mở trực tiếp một đường dẫn React rồi refresh; kiểm tra API route vẫn trả JSON.
5. Sao lưu database, thay mật khẩu thử nghiệm và kiểm tra log trước khi public.

## Dùng chung hosting với WordPress

WordPress là CMS chạy trên hosting, không phải một loại hosting riêng. Có thể đặt ứng dụng này trên cùng tài khoản cPanel/DirectAdmin với WordPress; tuy nhiên ứng dụng hiện tại là **một ứng dụng React + PHP độc lập**, không phải plugin WordPress.

### Cách khuyến nghị: tạo subdomain riêng

Ví dụ WordPress ở `https://example.com`, ứng dụng ở `https://app.example.com`:

1. Trong cPanel/DirectAdmin, tạo subdomain `app.example.com` và ghi lại document root.
2. Làm các bước tạo database, tải PHP API và cấu hình như phần cPanel/DirectAdmin ở trên.
3. Build React và tải nội dung `frontend/dist/` vào document root của subdomain. API đặt tại thư mục `api/` để frontend gọi `/api/...` cùng origin.
4. Cấp SSL cho subdomain, sau đó kiểm tra đăng ký, đăng nhập và trang admin.

### Đặt trong thư mục con

Có thể đặt app tại `https://example.com/app/` và API tại `https://example.com/app/api/`, nhưng cần cấu hình Vite `base` thành `/app/`, đặt `VITE_API_BASE=/app/api` trước khi build và đặt SPA `.htaccess` riêng trong thư mục `/app/`. Không thay thế hoặc ghi đè `.htaccess` của WordPress ở document root. Kiểm tra kỹ rewrite để WordPress, React và API không bắt nhầm URL của nhau.

### Phạm vi đăng nhập WordPress

- Tài khoản của app được lưu trong bảng `users` riêng; không dùng chung với `wp_users`.
- Đăng nhập app không đăng nhập WordPress, và admin của app không phải WordPress administrator.
- Không sửa `wp-config.php`, core WordPress hoặc bảng `wp_users` để ép dùng chung xác thực.
- Muốn tích hợp SSO, dùng tài khoản WordPress hoặc biến ứng dụng thành plugin cần thiết kế và lập trình tích hợp riêng, có xác thực, kiểm tra quyền, bảo vệ CSRF/nonce và kiểm thử bảo mật. Hướng dẫn này không cung cấp sẵn chức năng đó.
- Không đặt React fallback ở document root của WordPress vì có thể làm các đường dẫn WordPress bị chuyển sang app. Ưu tiên subdomain riêng.

## Lưu ý bảo mật

- Chỉ sử dụng HTTPS trên production; không dùng MySQL root cho ứng dụng.
- Giữ `config.php` chứa credentials ngoài web root nếu có thể và không commit secrets.
- Không bật wildcard CORS với cookie credentials. Khi frontend/API cùng origin thì không cần mở CORS.
- Dùng mật khẩu mạnh, backup database, cập nhật PHP và kiểm thử phân quyền admin trước khi đưa website vào sử dụng.
