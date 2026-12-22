/**
 * Lớp lỗi nghiệp vụ có gắn HTTP status code để errorHandler trả về nhất quán.
 */
class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

/**
 * Chuyển mã lỗi Prisma (P2002, P2025, P2003) thành AppError có ngữ cảnh rõ ràng.
 */
const rethrowPrismaError = (error, messages = {}) => {
  if (error?.code === 'P2002' && messages.unique) {
    throw new AppError(409, messages.unique);
  }
  if (error?.code === 'P2025' && messages.notFound) {
    throw new AppError(404, messages.notFound);
  }
  if (error?.code === 'P2003' && messages.fk) {
    throw new AppError(messages.fkStatus || 400, messages.fk);
  }
  throw error;
};

/**
 * Middleware xử lý route không tồn tại (404).
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({ message: `Không tìm thấy đường dẫn ${req.method} ${req.originalUrl}` });
};

/**
 * Middleware xử lý lỗi tập trung cho toàn bộ ứng dụng Express.
 */
const errorHandler = (err, req, res, next) => {
  // Lỗi parse JSON body từ express.json()
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({ message: 'Dữ liệu JSON không hợp lệ' });
  }

  // Lỗi upload file từ Multer (vượt quá dung lượng hoặc sai tên field)
  if (err && err.name === 'MulterError') {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Kích thước ảnh không được vượt quá 5MB' });
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({ message: 'Tên trường upload file không hợp lệ (cần trường "cover")' });
    }
    return res.status(400).json({ message: `Lỗi tải file: ${err.message}` });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ message: err.message });
  }

  // Fallback cho các lỗi Prisma phổ biến nếu chưa được map ở tầng service
  if (err && err.code === 'P2002') {
    return res.status(409).json({ message: 'Dữ liệu bị trùng lặp với bản ghi đã tồn tại' });
  }
  if (err && err.code === 'P2025') {
    return res.status(404).json({ message: 'Không tìm thấy bản ghi yêu cầu' });
  }
  if (err && err.code === 'P2003') {
    return res.status(400).json({ message: 'Vi phạm ràng buộc khóa ngoại với dữ liệu liên quan' });
  }

  console.error('[ErrorHandler]', err);
  return res.status(500).json({ message: 'Lỗi máy chủ nội bộ' });
};

module.exports = { AppError, rethrowPrismaError, notFoundHandler, errorHandler };
