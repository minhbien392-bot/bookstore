const { AppError } = require('../middlewares/errorHandler');

// Giới hạn tối đa của kiểu INT 32-bit trong SQL Server
const SQL_INT_MAX = 2147483647;

/**
 * Lấy giá trị từ object hỗ trợ cả PascalCase và camelCase.
 */
const pickField = (obj, pascalKey, camelKey) => {
  if (!obj || typeof obj !== 'object') return undefined;
  if (Object.prototype.hasOwnProperty.call(obj, pascalKey)) return obj[pascalKey];
  if (camelKey && Object.prototype.hasOwnProperty.call(obj, camelKey)) return obj[camelKey];
  return undefined;
};

/**
 * Chuyển đổi an toàn sang số hữu hạn, chặn boolean và chuỗi chỉ chứa khoảng trắng.
 */
const toFiniteNumber = (value, errorMessage) => {
  if (
    value === undefined ||
    value === null ||
    typeof value === 'boolean' ||
    (typeof value === 'string' && value.trim() === '')
  ) {
    throw new AppError(400, errorMessage);
  }
  const num = Number(value);
  if (!Number.isFinite(num)) {
    throw new AppError(400, errorMessage);
  }
  return num;
};

/**
 * Parse và kiểm tra số nguyên dương trong phạm vi SQL Server INT.
 */
const parsePositiveInt = (value, fieldName) => {
  const msg = `${fieldName} phải là số nguyên dương hợp lệ`;
  const num = toFiniteNumber(value, msg);
  if (!Number.isInteger(num) || num <= 0 || num > SQL_INT_MAX) {
    throw new AppError(400, msg);
  }
  return num;
};

/**
 * Parse số nguyên không âm (>= 0) trong phạm vi SQL Server INT.
 */
const parseNonNegativeInt = (value, fieldName) => {
  const msg = `${fieldName} phải là số nguyên không âm hợp lệ`;
  const num = toFiniteNumber(value, msg);
  if (!Number.isInteger(num) || num < 0 || num > SQL_INT_MAX) {
    throw new AppError(400, msg);
  }
  return num;
};

/**
 * Parse số thực trong khoảng [min, max].
 */
const parseNumberInRange = (value, fieldName, min, max) => {
  const msg = `${fieldName} phải nằm trong khoảng từ ${min} đến ${max}`;
  const num = toFiniteNumber(value, msg);
  if (num < min || num > max) {
    throw new AppError(400, msg);
  }
  return num;
};

/**
 * Kiểm tra chuỗi bắt buộc không rỗng và trả về chuỗi đã trim.
 */
const parseRequiredString = (value, fieldName, maxLength) => {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new AppError(400, `${fieldName} không được để trống`);
  }
  const trimmed = value.trim();
  if (maxLength && trimmed.length > maxLength) {
    throw new AppError(400, `${fieldName} không được vượt quá ${maxLength} ký tự`);
  }
  return trimmed;
};

/**
 * Kiểm tra chuỗi tùy chọn (cho phép null hoặc bỏ qua).
 */
const parseOptionalString = (value, fieldName, maxLength) => {
  if (value === undefined) return undefined;
  if (value === null || value === '') return null;
  if (typeof value !== 'string') {
    throw new AppError(400, `${fieldName} phải là chuỗi ký tự`);
  }
  const trimmed = value.trim();
  if (maxLength && trimmed.length > maxLength) {
    throw new AppError(400, `${fieldName} không được vượt quá ${maxLength} ký tự`);
  }
  return trimmed;
};

module.exports = {
  pickField,
  parsePositiveInt,
  parseNonNegativeInt,
  parseNumberInRange,
  parseRequiredString,
  parseOptionalString,
};
