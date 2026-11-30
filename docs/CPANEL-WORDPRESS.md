# Deploy trên cPanel và dùng chung hosting với WordPress

Tài liệu này dành cho shared hosting có cPanel, PHP và MySQL/MariaDB. WordPress là CMS chạy trên hosting, không phải loại hosting riêng. Ứng dụng này là frontend React và PHP API độc lập, **không phải plugin WordPress**.

Tên menu có thể khác theo phiên bản cPanel và nhà cung cấp. Trước khi deploy, xác nhận hosting hỗ trợ PHP 8.1+, `pdo_mysql`, `mbstring`, HTTPS và Apache `.htaccess`/`mod_rewrite`.

## Cách khuyến nghị: dùng subdomain riêng

Ví dụ WordPress ở `https://example.com`, ứng dụng ở `https://app.example.com`, API tại `https://app.example.com/api`.

1. Trong cPanel, mở **Domains** và tạo `app.example.com`. Ghi lại document root được cPanel tạo.
2. Trong **MultiPHP Manager**, chọn PHP 8.1+ cho domain/subdomain. Trong **Select PHP Version/Extensions** (nếu có), kiểm tra bật `pdo_mysql` và `mbstring`.
3. Mở **MySQL Database Wizard** để tạo database và database user. Gán user vào database với quyền cần thiết. cPanel thường thêm prefix tên tài khoản vào DB/user; dùng đúng tên cPanel hiển thị.
4. Mở **phpMyAdmin**, chọn database vừa tạo và import `backend/database/schema.sql`.
5. Trên máy tính có Node.js, build React:
   ```bash
   cd frontend
   npm install
   npm run build
   ```
   Tải **nội dung bên trong** `frontend/dist/` vào document root của subdomain, sao cho `index.html` nằm ngay ở thư mục gốc. Không upload `node_modules/`.
6. Tạo thư mục `api/` trong document root, upload nội dung `backend/public/` (gồm `index.php` và `.htaccess`) vào thư mục đó. API sẽ có đường dẫn `/api/...`.
7. Đặt mã backend còn lại và file `config.php` ngoài document root nếu hosting cho phép. Tạo cấu hình từ `backend/config.example.php` và điền DB host, tên database, username, password theo cPanel. Không commit hoặc public credentials. Nếu không thể lưu config ngoài web root, hỏi hosting cách bảo vệ file đó.
8. Bật HTTPS/AutoSSL trong cPanel hoặc nhờ nhà cung cấp cấp SSL. Frontend và API nên dùng cùng origin.

Tạo file `.htaccess` cạnh `index.html` để React routes hoạt động khi refresh:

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

Đảm bảo API có `.htaccess` riêng và rewrite endpoint về `index.php`. Quy tắc API cần được xử lý trước SPA fallback để `/api/...` không trả nhầm `index.html`.

Kiểm tra `https://app.example.com/api/health`; kết quả mong đợi là JSON `{"status":"ok"}`.

## Đặt ứng dụng trong thư mục con của WordPress

Ví dụ WordPress ở `https://example.com/`, app ở `https://example.com/app/`, API ở `https://example.com/app/api/`. Cách này cần cấu hình đường dẫn build chính xác; subdomain riêng ở trên thường dễ vận hành hơn.

1. Trong **File Manager**, tạo `public_html/app/` (hoặc thư mục web root tương ứng của domain).
2. Tải API vào `public_html/app/api/`. Đặt backend config ngoài `public_html` nếu hosting cho phép.
3. Tạo database/user, gán quyền, import schema và cấu hình PHP như các bước trên.
4. Trước khi build, đặt `VITE_API_BASE=/app/api` trong `frontend/.env` và thêm `base: '/app/'` vào `defineConfig` trong `frontend/vite.config.js`, ví dụ:
   ```js
   export default defineConfig({
     base: '/app/',
     plugins: [react()],
     server: { proxy: { '/api': { target: 'http://127.0.0.1:8000', changeOrigin: true } } },
   });
   ```
5. Build lại bằng `npm run build`, tải nội dung `frontend/dist/` vào `public_html/app/`.
6. Đặt SPA `.htaccess` riêng trong `/app/`, không ghi đè `.htaccess` WordPress tại document root.

Ví dụ `.htaccess` cho app trong thư mục con:

```apache
Options -Indexes
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /app/
  RewriteCond %{REQUEST_FILENAME} -f [OR]
  RewriteCond %{REQUEST_FILENAME} -d
  RewriteRule ^ - [L]
  RewriteRule ^ index.html [L]
</IfModule>
```

Kiểm tra API tại `https://example.com/app/api/health`, mở app, refresh một route React và xác nhận các permalink WordPress vẫn hoạt động. Nếu WordPress/plugin bảo mật tác động đến rewrite, backup `.htaccess` trước khi thay đổi; không xóa các rule WordPress một cách mù quáng.

## Quan hệ với tài khoản WordPress

- Ứng dụng lưu tài khoản trong bảng `users` riêng; không dùng chung với bảng `wp_users`.
- Đăng nhập app không đăng nhập WordPress. Admin của app không phải administrator WordPress.
- Không sửa `wp-config.php`, core WordPress hoặc bảng `wp_users` để ép dùng chung xác thực.
- Muốn SSO, đăng nhập bằng tài khoản WordPress hoặc biến ứng dụng thành plugin cần thiết kế tích hợp riêng, kiểm tra quyền và bảo vệ CSRF/nonce. Hướng dẫn này không cung cấp sẵn chức năng đó.
- Không đặt React fallback ở document root của WordPress vì có thể chuyển nhầm các URL WordPress sang app.

## Tạo admin và kiểm thử bảo mật

Đăng ký tài khoản bình thường, rồi trong phpMyAdmin chạy (thay email):

```sql
UPDATE users SET role = 'admin' WHERE email = 'email-cua-ban@example.com';
```

Đăng xuất/đăng nhập lại và thử trang quản trị. Kiểm tra user thường không gọi được `/api/admin/users`; bật HTTPS; xác nhận cookie session hoạt động; sao lưu database trước khi public.

## Xử lý lỗi thường gặp

- **DB connection failed:** kiểm tra host DB, prefix tên database/user, quyền user và extension `pdo_mysql`.
- **API 404:** kiểm tra đường dẫn `api/`, file `index.php`, `.htaccess` và rewrite support.
- **API 500:** xem **Metrics → Errors** hoặc PHP error log; không hiển thị stack trace/credentials.
- **Asset React 404 ở `/app/`:** xác nhận `base: '/app/'`, build lại và upload đúng nội dung `dist/`.
- **CSRF/session lỗi:** kiểm tra HTTPS, cùng origin, cookie và PHP session storage; tải lại trang để lấy token/session mới.
- **WordPress hoặc React route lỗi:** kiểm tra các rule `.htaccess` riêng của từng thư mục và khôi phục bản backup khi cần.
