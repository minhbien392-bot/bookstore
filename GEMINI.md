    # Đặc tả dự án: Hệ thống Thương mại Điện tử Bán Sách Trực Tuyến (HiHiBookstore)

## 1. Công nghệ bắt buộc
- **Backend (`./backend`)**: Node.js, Express, Prisma ORM (`prisma@6`, `@prisma/client@6`), SQL Server, JWT (`jsonwebtoken`), `bcryptjs`, `nodemailer`, `cors`, `dotenv`, `nodemon`. Chạy cổng `5000`.
- **Frontend (`./frontend`)**: React (Vite), Tailwind CSS, daisyUI (`daisyui`), Lucide React (`lucide-react`), Axios, Zustand, React Router DOM. Chạy cổng `5173`.

## 2. Cơ sở dữ liệu (SQL Server đã tạo sẵn)
- Tên database: `HiHiStore` (SQL Server).
- Các bảng đã tồn tại sẵn: `Users`, `Authors`, `Publishers`, `Categories`, `Books`, `Vouchers`, `Orders`, `OrderItems`, `Reviews`.
- **Quy tắc bắt buộc**: KHÔNG xóa hoặc tạo lại bảng bằng migration mới. Chỉ cấu hình `provider = "sqlserver"` trong `prisma/schema.prisma`, sau đó chạy `npx prisma db pull` và `npx prisma generate` để đồng bộ model.
- Lưu ý: Giữ đúng tên bảng và tên cột PascalCase từ `HiHiStore`. Tiền lưu dạng số nguyên (`Int`, đơn vị VNĐ).

## 3. Bốn yêu cầu nghiệp vụ cốt lõi (Bắt buộc kiểm tra chặt ở Backend)
1. **Thuộc tính ngành sách & Lọc đa tiêu chí**:
   - Quản lý CRUD cho `Authors`, `Publishers`, `Categories`, `Books` (kèm `ISBN` unique, `PublishYear`, `Stock`).
   - API `GET /api/books` hỗ trợ tìm kiếm (`Title`, `ISBN`) và lọc kết hợp động: `authorId`, `categoryId`, `publisherId`, `minPrice`, `maxPrice`, `minRating`, sắp xếp (`price_asc`, `price_desc`, `newest`, `rating_desc`) và phân trang.
2. **Quản lý tồn kho an toàn (Transaction chống âm kho)**:
   - Khi đặt hàng (`POST /api/orders`), toàn bộ quá trình kiểm tra voucher, trừ tồn kho và tạo `Orders`/`OrderItems` phải nằm trong `prisma.$transaction`.
   - Trừ tồn kho bằng câu lệnh điều kiện nguyên tử (`UPDATE Books SET Stock = Stock - @qty WHERE Id = @bookId AND Stock >= @qty` qua `$executeRaw` hoặc `updateMany` kèm điều kiện `Stock: { gte: qty }`). Nếu số dòng cập nhật bằng 0 -> `throw Error` để tự động Rollback, tuyệt đối không để âm kho.
   - Khi hủy đơn ở trạng thái `PENDING`, chạy Transaction đổi sang `CANCELLED` và cộng hoàn lại đúng số lượng `Stock` (đồng thời hoàn lượt `UsedCount` voucher nếu có).
3. **Voucher & Đánh giá có kiểm chứng**:
   - **Voucher**: Kiểm tra `IsActive = 1`, thời hạn (`StartDate <= now <= EndDate`), `Subtotal >= MinOrderValue`, `UsedCount < UsageLimit`. Hỗ trợ `PERCENT` (có trần `MaxDiscount`) và `FIXED`. Trừ lượt dùng an toàn trong Transaction.
   - **Đánh giá (`POST /api/reviews`)**: Bắt buộc truy vấn kiểm tra tài khoản hiện tại có tồn tại đơn hàng trạng thái `COMPLETED` chứa `BookId` đó trong `OrderItems` hay không. Nếu không -> trả `403 Forbidden`. Lưu đánh giá xong phải tính và cập nhật lại `AvgRating` và `ReviewCount` của bảng `Books`.
4. **Luồng đơn hàng & Email bất đồng bộ**:
   - Chỉ cho phép chuyển trạng thái hợp lệ: `PENDING -> SHIPPING -> COMPLETED`, hoặc `PENDING -> CANCELLED`. Chặn mọi chuyển đổi sai luồng.
   - Sau khi Transaction đặt hàng commit thành công, gửi email xác nhận đơn hàng bằng Nodemailer theo cơ chế bất đồng bộ (tách khỏi luồng trả HTTP response để khách nhận phản hồi ngay không bị treo; có fallback log ra console nếu chưa cấu hình SMTP thật).

## 4. Kiến trúc thư mục
- Backend tách rõ: `src/config`, `src/middlewares`, `src/routes`, `src/controllers`, `src/services`, `src/server.js`.
- Code có comment tiếng Việt ngắn gọn ở các đoạn nghiệp vụ quan trọng (Transaction, State Machine, Verified Review) để dễ thuyết trình khi bảo vệ đồ án.