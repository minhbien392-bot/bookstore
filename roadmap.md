# ROADMAP DỰ ÁN HIHIBOOKSTORE

## Quy tắc chung (Cấm vi phạm)
- Database SQL Server `HiHiStore` (cột PascalCase, tiền Int VNĐ) đã có sẵn.
- TUYỆT ĐỐI KHÔNG chạy `prisma migrate`, `prisma db push --force-reset` hay xóa bảng.
- Luôn đối chiếu `backend/prisma/schema.prisma` trước khi viết truy vấn Prisma.

## Giai đoạn 2: Hoàn thiện Backend nền tảng (Auth, Danh mục, Sách)
- [ ] Kiểm tra & sửa sạch `/api/auth` (register, login, profile, JWT, bcryptjs) và `src/middlewares/auth.js` (`authMiddleware`, `adminMiddleware`).
- [ ] Kiểm tra & hoàn thiện CRUD `/api/authors`, `/api/publishers`, `/api/categories`, `/api/vouchers` (chặn quyền Admin khi thêm/sửa/xóa).
- [ ] Hoàn thiện `/api/books` (Tiêu chí 1): CRUD đủ quan hệ Tác giả/NXB/Thể loại/Năm XB, bắt lỗi trùng ISBN (400/409), tìm kiếm & lọc đa tiêu chí (từ khóa, khoảng giá, tác giả, thể loại, đánh giá tối thiểu, sắp xếp, phân trang).
- [ ] Test chạy thực tế toàn bộ API Giai đoạn 2 và review bằng `ponytail-review`.

## Giai đoạn 3: Nghiệp vụ cốt lõi (Đơn hàng, Kho, Voucher, Đánh giá, Email)
- [x] Tạo `src/services/emailService.js` gửi mail xác nhận đơn hàng bất đồng bộ (lỗi SMTP không làm hỏng đơn).
- [x] Tạo `src/services/orderService.js` & `src/controllers/orderController.js` (Tiêu chí 2, 3, 4): Prisma `$transaction` trừ kho nguyên tử chống âm kho; validate & cập nhật lượt dùng Voucher; luồng trạng thái chặt `PENDING -> SHIPPING -> COMPLETED` hoặc `PENDING -> CANCELLED` (hoàn kho).
- [x] Tạo `src/controllers/reviewController.js`: chỉ cho user có đơn `COMPLETED` chứa sách đó đánh giá, tự cập nhật `AvgRating` và `ReviewCount`.
- [x] Tạo `src/routes/orderRoutes.js`, `src/routes/reviewRoutes.js` và gắn vào `src/server.js`.
- [x] Test toàn bộ luồng đặt hàng, chống âm kho, hủy hoàn kho, đánh giá và review bằng `ponytail-review`.

## Giai đoạn 4: Dựng Frontend React (./frontend, cổng 5173)
- [x] Khởi tạo dự án React (Vite) + Tailwind CSS + Axios + Zustand + React Router DOM.
- [x] Dựng trang Khách hàng: Trang chủ/Danh sách sách có bộ lọc đa tiêu chí, Chi tiết sách & Đánh giá, Đăng nhập/Đăng ký, Giỏ hàng & Đặt hàng áp Voucher, Lịch sử đơn hàng (có nút hủy đơn PENDING).
- [x] Dựng trang Admin: Quản lý Sách/Tác giả/NXB/Thể loại/Voucher, Quản lý Đơn hàng (chuyển trạng thái PENDING -> SHIPPING -> COMPLETED / CANCELLED).
- [x] Test kết nối Frontend - Backend hoàn chỉnh và rà soát toàn repo bằng `ponytail-audit`.