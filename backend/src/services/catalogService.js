const prisma = require('../config/prisma');
const { AppError, rethrowPrismaError } = require('../middlewares/errorHandler');
const {
  pickField,
  parsePositiveInt,
  parseNonNegativeInt,
  parseRequiredString,
  parseOptionalString,
} = require('./validation');

const VALID_DISCOUNT_TYPES = new Set(['PERCENT', 'FIXED']);

const parseDateValue = (value, fieldName) => {
  if (value === undefined || value === null || value === '') {
    throw new AppError(400, `${fieldName} không được để trống`);
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new AppError(400, `${fieldName} không đúng định dạng ngày giờ hợp lệ`);
  }
  return date;
};

const parseBooleanValue = (value, fieldName) => {
  if (typeof value === 'boolean') return value;
  if (value === 'true' || value === 1 || value === '1') return true;
  if (value === 'false' || value === 0 || value === '0') return false;
  throw new AppError(400, `${fieldName} phải là giá trị boolean (true/false)`);
};

/**
 * Chuẩn hóa payload cho Authors (hỗ trợ cả PascalCase và camelCase).
 */
const buildAuthorData = (payload, isUpdate) => {
  const data = {};
  const rawName = pickField(payload, 'Name', 'name');
  const rawBio = pickField(payload, 'Bio', 'bio');

  if (!isUpdate || rawName !== undefined) {
    data.Name = parseRequiredString(rawName, 'Tên tác giả', 150);
  }
  if (rawBio !== undefined) {
    data.Bio = parseOptionalString(rawBio, 'Tiểu sử');
  }
  return data;
};

/**
 * Chuẩn hóa payload cho Publishers và Categories (chỉ gồm trường Name).
 */
const buildNamedEntityData = (label, maxLength) => (payload, isUpdate) => {
  const data = {};
  const rawName = pickField(payload, 'Name', 'name');

  if (!isUpdate || rawName !== undefined) {
    data.Name = parseRequiredString(rawName, label, maxLength);
  }
  return data;
};

/**
 * Chuẩn hóa và kiểm tra logic nghiệp vụ cho Vouchers (PERCENT/FIXED, thời hạn, hạn mức).
 */
const buildVoucherData = (payload, isUpdate, existing = null) => {
  const data = {};

  const rawCode = pickField(payload, 'Code', 'code');
  const rawType = pickField(payload, 'DiscountType', 'discountType');
  const rawValue = pickField(payload, 'DiscountValue', 'discountValue');
  const rawMinOrder = pickField(payload, 'MinOrderValue', 'minOrderValue');
  const rawMaxDiscount = pickField(payload, 'MaxDiscount', 'maxDiscount');
  const rawStartDate = pickField(payload, 'StartDate', 'startDate');
  const rawEndDate = pickField(payload, 'EndDate', 'endDate');
  const rawUsageLimit = pickField(payload, 'UsageLimit', 'usageLimit');
  const rawIsActive = pickField(payload, 'IsActive', 'isActive');

  if (!isUpdate || rawCode !== undefined) {
    data.Code = parseRequiredString(rawCode, 'Mã voucher', 50).toUpperCase();
  }
  if (!isUpdate || rawType !== undefined) {
    const discountType = parseRequiredString(rawType, 'Loại giảm giá', 20).toUpperCase();
    if (!VALID_DISCOUNT_TYPES.has(discountType)) {
      throw new AppError(400, 'Loại giảm giá phải là PERCENT hoặc FIXED');
    }
    data.DiscountType = discountType;
  }
  if (!isUpdate || rawValue !== undefined) {
    data.DiscountValue = parsePositiveInt(rawValue, 'Giá trị giảm');
  }
  if (rawMinOrder !== undefined) {
    data.MinOrderValue = parseNonNegativeInt(rawMinOrder, 'Giá trị đơn tối thiểu');
  }
  if (rawMaxDiscount !== undefined) {
    data.MaxDiscount =
      rawMaxDiscount === null || rawMaxDiscount === ''
        ? null
        : parseNonNegativeInt(rawMaxDiscount, 'Giảm tối đa');
  }
  if (!isUpdate || rawStartDate !== undefined) {
    data.StartDate = parseDateValue(rawStartDate, 'Ngày bắt đầu');
  }
  if (!isUpdate || rawEndDate !== undefined) {
    data.EndDate = parseDateValue(rawEndDate, 'Ngày kết thúc');
  }
  if (!isUpdate || rawUsageLimit !== undefined) {
    data.UsageLimit = parsePositiveInt(rawUsageLimit, 'Giới hạn lượt dùng');
  }
  if (rawIsActive !== undefined) {
    data.IsActive = parseBooleanValue(rawIsActive, 'Trạng thái hoạt động');
  }

  // Kiểm tra chéo giữa các trường (khi update sẽ kết hợp với giá trị hiện tại trong DB)
  const effectiveType = data.DiscountType ?? existing?.DiscountType;
  const effectiveValue = data.DiscountValue ?? existing?.DiscountValue;
  const effectiveStart = data.StartDate ?? existing?.StartDate;
  const effectiveEnd = data.EndDate ?? existing?.EndDate;

  if (effectiveType === 'PERCENT' && effectiveValue > 100) {
    throw new AppError(400, 'Giảm giá theo phần trăm (PERCENT) không được vượt quá 100');
  }
  if (effectiveStart && effectiveEnd && effectiveStart >= effectiveEnd) {
    throw new AppError(400, 'Ngày bắt đầu phải nhỏ hơn ngày kết thúc');
  }
  if (existing && data.UsageLimit !== undefined && data.UsageLimit < existing.UsedCount) {
    throw new AppError(
      400,
      `Giới hạn lượt dùng (${data.UsageLimit}) không thể nhỏ hơn số lượt đã sử dụng (${existing.UsedCount})`
    );
  }

  return data;
};

const CATALOG_CONFIG = {
  authors: {
    label: 'tác giả',
    uniqueMessage: 'Tên tác giả đã tồn tại',
    fkDeleteMessage: 'Không thể xóa tác giả vì đang có sách liên kết',
    orderBy: { Id: 'asc' },
    buildData: buildAuthorData,
  },
  publishers: {
    label: 'nhà xuất bản',
    uniqueMessage: 'Tên nhà xuất bản đã tồn tại',
    fkDeleteMessage: 'Không thể xóa nhà xuất bản vì đang có sách liên kết',
    orderBy: { Id: 'asc' },
    buildData: buildNamedEntityData('Tên nhà xuất bản', 150),
  },
  categories: {
    label: 'thể loại',
    uniqueMessage: 'Tên thể loại đã tồn tại',
    fkDeleteMessage: 'Không thể xóa thể loại vì đang có sách liên kết',
    orderBy: { Id: 'asc' },
    buildData: buildNamedEntityData('Tên thể loại', 100),
  },
  vouchers: {
    label: 'voucher',
    uniqueMessage: 'Mã voucher đã tồn tại',
    fkDeleteMessage: 'Không thể xóa voucher vì đã được sử dụng trong đơn hàng',
    orderBy: { Id: 'desc' },
    buildData: buildVoucherData,
  },
};

const getConfig = (model) => {
  const config = CATALOG_CONFIG[model];
  if (!config) {
    throw new AppError(500, `Model danh mục không hợp lệ: ${model}`);
  }
  return config;
};

const listCatalogItems = async (model) => {
  const config = getConfig(model);
  return prisma[model].findMany({ orderBy: config.orderBy });
};

const getCatalogItemById = async (model, rawId) => {
  const config = getConfig(model);
  const id = parsePositiveInt(rawId, 'Id');
  const item = await prisma[model].findUnique({ where: { Id: id } });
  if (!item) {
    throw new AppError(404, `Không tìm thấy ${config.label}`);
  }
  return item;
};

const createCatalogItem = async (model, payload) => {
  const config = getConfig(model);
  const data = config.buildData(payload, false);

  try {
    return await prisma[model].create({ data });
  } catch (error) {
    rethrowPrismaError(error, { unique: config.uniqueMessage });
  }
};

const updateCatalogItem = async (model, rawId, payload) => {
  const config = getConfig(model);
  const id = parsePositiveInt(rawId, 'Id');

  // Chỉ vouchers cần đọc bản ghi cũ để kiểm tra chéo StartDate/EndDate/DiscountType/UsedCount
  let existing = null;
  if (model === 'vouchers') {
    existing = await prisma.vouchers.findUnique({ where: { Id: id } });
    if (!existing) {
      throw new AppError(404, `Không tìm thấy ${config.label}`);
    }
  }

  const data = config.buildData(payload, true, existing);
  if (Object.keys(data).length === 0) {
    throw new AppError(400, 'Không có dữ liệu hợp lệ để cập nhật');
  }

  try {
    return await prisma[model].update({
      where: { Id: id },
      data,
    });
  } catch (error) {
    rethrowPrismaError(error, {
      unique: config.uniqueMessage,
      notFound: `Không tìm thấy ${config.label}`,
    });
  }
};

const deleteCatalogItem = async (model, rawId) => {
  const config = getConfig(model);
  const id = parsePositiveInt(rawId, 'Id');

  try {
    await prisma[model].delete({ where: { Id: id } });
    return { message: `Xóa ${config.label} thành công` };
  } catch (error) {
    rethrowPrismaError(error, {
      notFound: `Không tìm thấy ${config.label}`,
      fk: config.fkDeleteMessage,
      fkStatus: 409,
    });
  }
};

module.exports = {
  listCatalogItems,
  getCatalogItemById,
  createCatalogItem,
  updateCatalogItem,
  deleteCatalogItem,
};
