# Deploy frontend React và backend ASP.NET Core lên Windows/IIS hosting

## Lưu ý tương thích trước khi triển khai

Hosting ASP.NET Core chạy ứng dụng .NET, không thực thi trực tiếp PHP. Vì vậy:

- Nếu sử dụng backend PHP hiện tại, hãy deploy PHP API lên hosting hỗ trợ PHP + MySQL theo hướng dẫn tương ứng; IIS chỉ có thể phục vụ React static files hoặc proxy tới API khác nếu nhà cung cấp cho phép.
- Nếu muốn API chạy trên ASP.NET Core, cần viết/chuyển backend PHP sang ASP.NET Core. React có thể giữ nguyên, nhưng API endpoints, xác thực, session/CSRF và kết nối cơ sở dữ liệu phải được triển khai lại và kiểm thử.
- Xác nhận nhà cung cấp hỗ trợ phiên bản .NET mục tiêu và quyền chạy ASP.NET Core. Shared Windows hosting thường hạn chế cài runtime; VPS/Windows Server cho phép quản trị đầy đủ hơn.

Các bước dưới đây áp dụng cho backend ASP.NET Core đã có source code và một Windows Server/IIS hosting được cấu hình để chạy ASP.NET Core. Ví dụ dùng .NET 8; chọn phiên bản còn được nhà cung cấp hỗ trợ và tương thích với project.

## 1. Chuẩn bị ứng dụng

Trên máy phát triển cài .NET SDK phù hợp. Build/publish project API:

```powershell
dotnet restore
dotnet publish .\src\YourApi\YourApi.csproj -c Release -o .\publish
```

Thay `src\YourApi\YourApi.csproj` bằng đường dẫn project thực tế. Nếu frontend React được build riêng:

```bash
cd frontend
npm ci
npm run build
```

Có thể host React static files trên IIS cùng site hoặc trên một static host khác. Nếu đặt build React trong `wwwroot` của ASP.NET Core app, cấu hình ứng dụng để phục vụ static files và SPA fallback; nếu host tách riêng, thiết lập API base URL theo domain API.

## 2. IIS / Windows Server

Với VPS hoặc máy chủ do bạn quản lý:

1. Cài IIS và ASP.NET Core Hosting Bundle tương ứng với runtime mục tiêu. Hosting Bundle cung cấp ASP.NET Core Module để IIS chuyển request vào ứng dụng. Khởi động lại IIS sau khi cài/cập nhật theo hướng dẫn chính thức của Microsoft.
2. Tạo site trong IIS, gán binding domain/HTTPS và đặt physical path tới thư mục publish.
3. Dùng Application Pool riêng; với ASP.NET Core thường đặt **.NET CLR Version: No Managed Code**. ASP.NET Core Module khởi chạy ứng dụng .NET.
4. Đảm bảo identity của Application Pool có quyền đọc/thực thi thư mục publish và quyền ghi chỉ ở các thư mục cần thiết (ví dụ logs/uploads nếu app cần).
5. Giữ file `web.config` do `dotnet publish` tạo trong thư mục deploy; file này cấu hình ASP.NET Core Module. Không tự xóa nếu dùng IIS hosting model.
6. Cấu hình binding HTTPS và chứng chỉ hợp lệ trong IIS hoặc panel hosting.

Với shared Windows hosting, không tự cài Hosting Bundle hoặc sửa IIS nếu không có quyền. Gửi nhà cung cấp target framework, runtime hosting model và yêu cầu hỗ trợ deploy ASP.NET Core; làm theo hướng dẫn riêng của họ.

## 3. Cấu hình database và secrets

ASP.NET Core có thể dùng SQL Server, PostgreSQL, MySQL hoặc database khác tùy provider và cấu hình app. Điều này độc lập với PHP hosting: muốn dùng MySQL thì ứng dụng .NET cần thư viện/provider và connection string tương ứng.

Không commit mật khẩu production vào source control. Cấu hình connection string bằng môi trường/secret manager hoặc mục cấu hình an toàn của control panel. Ví dụ tên biến thường dùng:

```text
ConnectionStrings__Default=...connection-string...
ASPNETCORE_ENVIRONMENT=Production
```

Tên biến connection string phụ thuộc `appsettings` và cách ứng dụng đọc cấu hình. Không sao chép ví dụ connection string chưa thay placeholder vào production. Cấp quyền database tối thiểu cần thiết, bật TLS nếu nhà cung cấp yêu cầu, và không mở cổng database ra internet nếu không cần.

## 4. CORS, frontend và xác thực

Nếu React và API dùng domain/origin khác nhau, API phải chỉ cho phép origin frontend đã biết. Với cookie authentication, cấu hình CORS credentials, cookie `Secure`/`SameSite`, CSRF protection và HTTPS tương thích; không dùng wildcard origin khi cho phép credentials. Nếu có thể, đặt frontend/API cùng origin hoặc dùng reverse proxy được nhà cung cấp hỗ trợ.

Chuyển từ PHP sang .NET không tự chuyển session hoặc tài khoản. Cần xác định schema, password hash compatibility/migration, role mapping, API contract và cơ chế logout trước khi đổi frontend sang API mới.

## 5. Kiểm thử và chẩn đoán

- Mở health endpoint (nếu app cung cấp) và xem IIS logs.
- Kiểm tra Windows Event Viewer, stdout logs tạm thời theo hướng dẫn Microsoft và log của ứng dụng khi gặp HTTP 500. Tắt stdout logging hoặc giới hạn log sau khi chẩn đoán để tránh đầy ổ đĩa.
- Kiểm tra app pool identity, quyền thư mục, runtime/Hosting Bundle đúng phiên bản và environment variables.
- Kiểm tra CORS, HTTPS và cookie trong Developer Tools của trình duyệt.
- Không bật trang lỗi chi tiết hoặc ghi secrets vào log production.
- Sao lưu database và xác nhận quy trình cập nhật/rollback trước khi phát hành.

Nếu nhà cung cấp chỉ bán hosting PHP + MySQL, tài liệu ASP.NET Core này không áp dụng trực tiếp; cần gói Windows/IIS có hỗ trợ ASP.NET Core hoặc VPS phù hợp.
