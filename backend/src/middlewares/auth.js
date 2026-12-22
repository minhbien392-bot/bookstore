const jwt = require('jsonwebtoken');

/**
 * Middleware xác thực JWT từ header Authorization: Bearer <token>.
 */
const authMiddleware = (req, res, next) => {
  const authHeader = req.header('Authorization');
  if (!authHeader || !/^Bearer\s+/i.test(authHeader)) {
    return res.status(401).json({ message: 'Không có token, quyền truy cập bị từ chối' });
  }

  const token = authHeader.replace(/^Bearer\s+/i, '').trim();
  if (!token) {
    return res.status(401).json({ message: 'Không có token, quyền truy cập bị từ chối' });
  }

  if (!process.env.JWT_SECRET) {
    return res.status(500).json({ message: 'Lỗi cấu hình máy chủ: thiếu JWT_SECRET' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Token không hợp lệ hoặc đã hết hạn' });
  }
};

/**
 * Middleware phân quyền chỉ cho phép tài khoản ADMIN.
 */
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ message: 'Truy cập bị từ chối. Cần quyền ADMIN' });
  }
  return next();
};

module.exports = { authMiddleware, adminMiddleware };
