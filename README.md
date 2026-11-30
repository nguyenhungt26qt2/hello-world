# hello-world

Ứng dụng đăng ký/đăng nhập React + PHP + MySQL với trang quản trị admin.

## Hướng dẫn hosting

- [PHP + MySQL trên shared hosting](docs/DEPLOYMENT-PHP-MYSQL.md)
- [ASP.NET Core / .NET trên Windows IIS hosting](docs/DEPLOYMENT-ASPNET.md)
- [cPanel và WordPress](docs/CPANEL-WORDPRESS.md) (nếu tài liệu này đã được thêm vào repository)
- [DirectAdmin / WorldSpace](docs/DEPLOYMENT.md) (nếu tài liệu này đã được thêm vào repository)

### Chọn đúng loại hosting

Backend PHP hiện tại cần hosting chạy PHP và MySQL/MariaDB. ASP.NET Core là runtime khác: không thể tải mã PHP lên IIS rồi chạy như ứng dụng .NET. Muốn host API bằng ASP.NET Core cần viết/chuyển backend sang .NET; React có thể giữ nguyên và gọi API .NET. Có thể đặt frontend React và backend trên hai dịch vụ khác nhau, nhưng cần cấu hình CORS, HTTPS và xác thực phù hợp.
