const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../config/prisma');
const { AppError } = require('../middlewares/errorHandler');
const { pickField, parseRequiredString, parsePositiveInt } = require('./validation');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Chuẩn hóa và kiểm tra định dạng email.
 */
const validateEmail = (rawEmail) => {
  const email = parseRequiredString(rawEmail, 'Email', 150).toLowerCase();
  if (!EMAIL_REGEX.test(email)) {
    throw new AppError(400, 'Email không đúng định dạng');
  }
  return email;
};

/**
 * Đăng ký tài khoản mới với mật khẩu băm bằng bcryptjs và vai trò mặc định CUSTOMER.
 */
const registerUser = async (payload) => {
  const email = validateEmail(pickField(payload, 'Email', 'email'));
  const rawPassword = pickField(payload, 'Password', 'password');
  const fullName = parseRequiredString(pickField(payload, 'FullName', 'fullName'), 'Họ tên', 150);

  if (typeof rawPassword !== 'string' || rawPassword.length < 6) {
    throw new AppError(400, 'Mật khẩu phải có ít nhất 6 ký tự');
  }

  const existingUser = await prisma.users.findUnique({ where: { Email: email } });
  if (existingUser) {
    throw new AppError(400, 'Email đã tồn tại');
  }

  const passwordHash = await bcrypt.hash(rawPassword, 10);

  try {
    const user = await prisma.users.create({
      data: {
        Email: email,
        PasswordHash: passwordHash,
        FullName: fullName,
      },
      select: {
        Id: true,
        Email: true,
        FullName: true,
        Role: true,
      },
    });

    return {
      message: 'Đăng ký thành công',
      user: {
        id: user.Id,
        email: user.Email,
        fullName: user.FullName,
        role: user.Role,
      },
    };
  } catch (error) {
    if (error.code === 'P2002') {
      throw new AppError(400, 'Email đã tồn tại');
    }
    throw error;
  }
};

/**
 * Đăng nhập bằng email và mật khẩu, trả về JWT token.
 */
const loginUser = async (payload) => {
  const email = validateEmail(pickField(payload, 'Email', 'email'));
  const rawPassword = pickField(payload, 'Password', 'password');

  if (typeof rawPassword !== 'string' || rawPassword.length === 0) {
    throw new AppError(400, 'Mật khẩu không được để trống');
  }

  const user = await prisma.users.findUnique({ where: { Email: email } });
  if (!user) {
    throw new AppError(400, 'Email hoặc mật khẩu không đúng');
  }

  const isMatch = await bcrypt.compare(rawPassword, user.PasswordHash);
  if (!isMatch) {
    throw new AppError(400, 'Email hoặc mật khẩu không đúng');
  }

  if (!process.env.JWT_SECRET) {
    throw new AppError(500, 'Lỗi cấu hình máy chủ: thiếu JWT_SECRET');
  }

  const token = jwt.sign(
    { userId: user.Id, role: user.Role },
    process.env.JWT_SECRET,
    { expiresIn: '1d' }
  );

  return {
    token,
    user: {
      id: user.Id,
      email: user.Email,
      fullName: user.FullName,
      role: user.Role,
    },
  };
};

/**
 * Lấy thông tin profile của user đang đăng nhập (không trả PasswordHash).
 */
const getCurrentUser = async (userId) => {
  const id = parsePositiveInt(userId, 'userId');
  const user = await prisma.users.findUnique({
    where: { Id: id },
    select: {
      Id: true,
      Email: true,
      FullName: true,
      Role: true,
      CreatedAt: true,
    },
  });

  if (!user) {
    throw new AppError(404, 'Không tìm thấy người dùng');
  }

  return {
    id: user.Id,
    email: user.Email,
    fullName: user.FullName,
    role: user.Role,
    createdAt: user.CreatedAt,
  };
};

module.exports = { registerUser, loginUser, getCurrentUser };
