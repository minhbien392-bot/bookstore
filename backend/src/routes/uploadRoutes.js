const express = require('express');
const multer = require('multer');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');
const { authMiddleware, adminMiddleware } = require('../middlewares/auth');
const { AppError } = require('../middlewares/errorHandler');

const router = express.Router();

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

// Lưu file tạm trong RAM (memoryStorage), tuyệt đối không ghi xuống ổ đĩa cục bộ
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(new AppError(400, 'Chỉ chấp nhận file ảnh định dạng JPG, PNG hoặc WEBP'));
    }
    return cb(null, true);
  },
});

const uploadBufferToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'hihibookstore/books',
        resource_type: 'image',
        quality: 'auto',
        fetch_format: 'auto',
      },
      (error, result) => {
        if (error) {
          console.error('[CloudinaryUpload]', error.message || error);
          return reject(new AppError(502, 'Không thể tải ảnh lên Cloudinary, kiểm tra cấu hình tài khoản'));
        }
        return resolve(result);
      }
    );

    stream.end(buffer);
  });

router.post(
  '/book-cover',
  authMiddleware,
  adminMiddleware,
  upload.single('cover'),
  async (req, res) => {
    if (!isCloudinaryConfigured()) {
      throw new AppError(500, 'Máy chủ chưa cấu hình đầy đủ thông tin Cloudinary');
    }

    if (!req.file) {
      throw new AppError(400, 'Vui lòng chọn file ảnh bìa sách để tải lên');
    }

    const result = await uploadBufferToCloudinary(req.file.buffer);
    return res.json({
      url: result.secure_url,
      publicId: result.public_id,
    });
  }
);

module.exports = router;
