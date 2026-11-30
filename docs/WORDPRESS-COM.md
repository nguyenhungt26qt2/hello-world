# Hướng dẫn dùng ứng dụng với WordPress.com (không dùng cPanel/DirectAdmin)

Tài liệu này dành riêng cho website được host trên **WordPress.com**. WordPress.com là nền tảng managed hosting: bạn không quản lý máy chủ như trên shared hosting thông thường. Khả năng cài plugin, tải mã tùy chỉnh và truy cập môi trường server phụ thuộc gói hiện tại và quy định của WordPress.com; hãy kiểm tra trang hỗ trợ/gói dịch vụ hiện hành trước khi triển khai.

## Điểm quan trọng: ứng dụng hiện tại không cài trực tiếp nguyên bộ lên WordPress.com

Repository này là một ứng dụng độc lập gồm React frontend và PHP API sử dụng MySQL riêng. WordPress.com không phải nơi để upload tùy ý một ứng dụng React/PHP, sửa cấu hình web server, tạo database độc lập/phpMyAdmin hoặc mở kết nối MySQL như shared hosting có cPanel/DirectAdmin.

Vì vậy, **không thể làm theo hướng dẫn upload `frontend/dist/`, `backend/public/` và `config.php` lên WordPress.com**. Không thể cài PHP API hiện tại chỉ bằng cách dán mã vào trang/page WordPress. React frontend và PHP + MySQL API cần một dịch vụ hosting riêng có hỗ trợ tương ứng.

## Phương án khuyến nghị: WordPress.com làm website, ứng dụng chạy ở host riêng

Ví dụ:

- Website WordPress.com: `https://tenwebsite.wordpress.com` hoặc domain riêng kết nối WordPress.com.
- Ứng dụng: `https://app.tenmien-cua-ban.com` trên static hosting.
- PHP API + MySQL: `https://api.tenmien-cua-ban.com` trên PHP hosting/VPS hỗ trợ PHP và database.

Các bước tổng quát:

1. Giữ website và nội dung bài viết trên WordPress.com.
2. Deploy ứng dụng React + PHP + MySQL lên một nhà cung cấp riêng hỗ trợ PHP 8.1+, `pdo_mysql`, MySQL/MariaDB và HTTPS. Xem [`DEPLOYMENT-PHP-MYSQL.md`](DEPLOYMENT-PHP-MYSQL.md) hoặc các hướng dẫn nhà cung cấp trong tài liệu dự án.
3. Nếu frontend và API đặt khác origin, cấu hình API chỉ cho phép origin frontend chính xác (allowlist). Cấu hình credential cookies, SameSite, Secure và CSRF đồng bộ; không dùng wildcard CORS với credentials. Nếu không tự tin cấu hình cross-origin cookies, đặt frontend/API cùng origin hoặc dùng reverse proxy được nhà cung cấp hỗ trợ.
4. Trong WordPress.com, thêm liên kết/menu/nút dẫn tới URL ứng dụng. Có thể tạo trang giới thiệu ứng dụng và nút “Đăng nhập / Đăng ký”.
5. Bật HTTPS cho cả WordPress.com và host ứng dụng, rồi kiểm thử đăng ký, đăng nhập, logout, role user/admin và session trên trình duyệt.

WordPress.com trong phương án này chỉ hiển thị website và liên kết tới ứng dụng; ứng dụng **không tự dùng chung tài khoản WordPress**.

## Phương án headless hoặc plugin WordPress.com

Nếu muốn dùng WordPress.com như backend nội dung hoặc muốn có logic PHP bên trong WordPress, hãy xác nhận trước rằng gói WordPress.com hiện tại cho phép plugin/custom code cần thiết. Những khả năng và giới hạn có thể phụ thuộc gói và thay đổi theo thời gian.

Có thể cần phát triển plugin WordPress riêng để cung cấp REST API và triển khai lại luồng người dùng theo API/permission model của WordPress. Đây là một dự án tích hợp khác, không phải thao tác đưa nguyên PHP API/MySQL schema của repository này vào WordPress.com.

Không nên:

- giả định có thể truy cập trực tiếp MySQL WordPress.com bằng credentials như trên shared hosting;
- sửa server config, `.htaccess`, Nginx hoặc `wp-config.php`;
- tạo API PHP tùy ý bằng cách dán mã PHP vào nội dung page/post;
- ghi trực tiếp bảng `wp_users` hoặc tự sửa database WordPress;
- cho rằng đăng nhập ứng dụng sẽ tự đăng nhập WordPress.com.

Nếu cần SSO hoặc tài khoản dùng chung, phải thiết kế tích hợp xác thực riêng (ví dụ OAuth/SSO phù hợp), phân quyền server-side, bảo vệ CSRF và kiểm thử bảo mật. Không lưu mật khẩu WordPress để tự đăng nhập thay người dùng.

## Checklist trước khi triển khai

- [ ] Chọn host riêng cho React và PHP/MySQL API, trừ khi đã xác minh rõ gói WordPress.com của bạn hỗ trợ phương thức tích hợp cần thiết.
- [ ] Đã có domain/subdomain và HTTPS cho app/API.
- [ ] Database user riêng, quyền tối thiểu; secrets không nằm trong public web root hoặc Git.
- [ ] CORS chỉ cho phép origin frontend cần thiết (nếu khác origin); cookie/CSRF được kiểm thử.
- [ ] Tài khoản admin của ứng dụng được cấp quyền an toàn; user thường không truy cập API admin.
- [ ] WordPress.com chỉ liên kết tới ứng dụng, trừ khi đã xây dựng và kiểm tra plugin/SSO riêng.
- [ ] Đã đọc tài liệu WordPress.com mới nhất về PHP environment và gói hỗ trợ plugin trước khi mua/nâng cấp.

## Tài liệu tham khảo

- [WordPress.com Support: PHP environment](https://wordpress.com/support/php-environment/)
- [WordPress.com Support](https://wordpress.com/support/)
- [Hướng dẫn PHP + MySQL tổng quát của dự án](DEPLOYMENT-PHP-MYSQL.md)
