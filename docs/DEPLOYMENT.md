# Deploy PHP + MySQL trên DirectAdmin / WorldSpace

Hướng dẫn này dành cho shared hosting có PHP, MySQL/MariaDB và Apache hoặc web server hỗ trợ rewrite tương đương. Tên menu và khả năng đổi document root tùy nhà cung cấp/gói hosting; nếu panel WorldSpace khác các tên mục bên dưới, hỏi nhà cung cấp để xác nhận document root, PHP version, extensions và SSL.

## 1. Chuẩn bị React build

Trên máy tính đã cài Node.js/npm:

```bash
cd frontend
npm install
npm run build
```

Build output nằm trong `frontend/dist/`. Tải **nội dung bên trong** thư mục đó lên document root domain (thường là `domains/tenmien/public_html/` hoặc `public_html/`), sao cho `index.html` nằm trực tiếp trong web root. Không upload `node_modules/`; shared hosting chỉ cần static files sau khi build.

Tạo `.htaccess` cạnh `index.html` để fallback cho React SPA:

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

Nếu API cũng cùng domain tại `/api`, cần giữ rule API riêng để request `/api/...` không bị chuyển về React `index.html`.

## 2. Tạo MySQL database

### DirectAdmin

1. Mở **Account Manager → MySQL Management** (tên mục có thể tùy phiên bản).
2. Tạo database và database user với mật khẩu mạnh.
3. Cấp user quyền trên database cần dùng.
4. Mở phpMyAdmin từ control panel, chọn database và import `backend/database/schema.sql`.

### WorldSpace

Mở mục MySQL/phpMyAdmin được nhà cung cấp cung cấp trong hosting panel. Tạo database và user, gán quyền, rồi import `backend/database/schema.sql`. Nếu không thấy menu hoặc không chắc database host, liên hệ hỗ trợ WorldSpace và dùng đúng thông tin họ cung cấp.

Trong shared hosting, database/user có thể được panel tự động thêm prefix. Host thường là `localhost` nhưng cần theo giá trị trong panel. Không cần bật remote MySQL khi PHP và DB cùng hosting.

## 3. Tải API PHP và cấu hình

- Ưu tiên đặt PHP API trên subdomain riêng (ví dụ `api.tenmien.com`) và trỏ document root đến `backend/public/`, nếu panel hỗ trợ đổi document root.
- Nếu dùng cùng domain, tạo `public_html/api/` rồi upload nội dung `backend/public/` (gồm `index.php`, `.htaccess`) vào đó. Endpoint sẽ có URL dạng `/api/auth/login`.
- Đặt phần backend riêng và `config.php` ngoài document root nếu có thể. Tạo `config.php` từ `backend/config.example.php`, điền host, database name, user và password. Tuyệt đối không commit file chứa credentials lên GitHub.
- Nếu hosting không cho đặt config ngoài web root, hỏi nhà cung cấp cách chặn truy cập file config. Không để file secrets có thể tải/xem công khai.
- Chọn PHP 8.1 trở lên và kiểm tra extension `pdo_mysql` và `mbstring` đã bật.

Kiểm tra API:

```text
https://tenmien-cua-ban.example/api/health
```

Kết quả mong đợi: JSON `{"status":"ok"}`. Nếu nhận 404, kiểm tra vị trí `index.php`, `.htaccess`, rewrite và document root. Nếu nhận 500, xem PHP error log trong panel; không bật hiển thị lỗi chi tiết trên production.

## 4. HTTPS và session cookie

Bật SSL/Let's Encrypt/AutoSSL trong DirectAdmin hoặc panel hosting, rồi xác nhận frontend và API đều hoạt động qua HTTPS. Cookie phiên của ứng dụng cần HTTPS trên production.

Ưu tiên frontend và API cùng origin (ví dụ `https://tenmien.com` và `https://tenmien.com/api`) để không cần CORS credential phức tạp. Nếu tách API sang subdomain, cấu hình CORS allowlist và cookie cross-origin phù hợp trước khi deploy; không dùng wildcard CORS với credentials. Nếu hosting dùng proxy và PHP không nhận đúng trạng thái HTTPS, hỏi nhà cung cấp cấu hình proxy thay vì tin header tùy ý từ client.

## 5. Tạo admin và kiểm tra

Đăng ký một user thường qua giao diện, rồi trong phpMyAdmin chạy SQL (thay email):

```sql
UPDATE users SET role = 'admin' WHERE email = 'email-cua-ban@example.com';
```

Đăng xuất/đăng nhập lại. Kiểm tra:

1. Trang React tải và đăng ký/đăng nhập thành công.
2. User thường không truy cập được endpoint `/api/admin/users`.
3. Admin xem được danh sách; thao tác xóa không thể xóa chính mình hoặc admin khác.
4. Refresh trực tiếp route React vẫn hoạt động; API route trả JSON chứ không trả `index.html`.
5. PHP error log sạch, HTTPS đang bật và database đã được sao lưu.

## Xử lý lỗi nhanh

- **Không kết nối DB:** xác minh DB host, prefix DB/user, password, quyền user và extension `pdo_mysql`.
- **API 404:** xác minh thư mục API, rewrite, `.htaccess`, `mod_rewrite`/cấu hình tương đương và URL.
- **API 500:** xem PHP error log; không trả stack trace hoặc credentials cho người dùng.
- **CSRF token invalid:** tải lại trang để tạo token/session mới; kiểm tra cookie và cùng origin.
- **Session không lưu:** dùng HTTPS, kiểm tra cookie path/domain và session storage/quota của hosting.
- **React 404 khi refresh:** kiểm tra fallback `.htaccess`, `mod_rewrite` và quyền áp dụng `.htaccess` trên gói hosting.
- **WorldSpace panel khác hướng dẫn:** liên hệ nhà cung cấp để xác nhận document root, PHP extensions, SSL, database host và cách deploy PHP API.
