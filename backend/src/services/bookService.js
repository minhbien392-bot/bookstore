const prisma = require('../config/prisma');
const { AppError, rethrowPrismaError } = require('../middlewares/errorHandler');
const {
  pickField,
  parsePositiveInt,
  parseNonNegativeInt,
  parseNumberInRange,
  parseRequiredString,
  parseOptionalString,
} = require('./validation');

const BOOK_RELATIONS = {
  Authors: true,
  Categories: true,
  Publishers: true,
};

const hasQueryValue = (val) => val !== undefined && val !== null && val !== '';

/**
 * Chuẩn hóa và kiểm tra dữ liệu đầu vào khi tạo hoặc cập nhật sách.
 */
const buildBookData = (payload, isUpdate) => {
  const data = {};
  const maxYear = new Date().getFullYear() + 1;

  const rawTitle = pickField(payload, 'Title', 'title');
  const rawIsbn = pickField(payload, 'ISBN', 'isbn');
  const rawPublishYear = pickField(payload, 'PublishYear', 'publishYear');
  const rawPrice = pickField(payload, 'Price', 'price');
  const rawStock = pickField(payload, 'Stock', 'stock');
  const rawDescription = pickField(payload, 'Description', 'description');
  const rawCoverUrl = pickField(payload, 'CoverUrl', 'coverUrl');
  const rawAuthorId = pickField(payload, 'AuthorId', 'authorId');
  const rawPublisherId = pickField(payload, 'PublisherId', 'publisherId');
  const rawCategoryId = pickField(payload, 'CategoryId', 'categoryId');

  if (!isUpdate || rawTitle !== undefined) {
    data.Title = parseRequiredString(rawTitle, 'Tên sách', 255);
  }
  if (!isUpdate || rawIsbn !== undefined) {
    data.ISBN = parseRequiredString(rawIsbn, 'Mã ISBN', 20);
  }
  if (!isUpdate || rawPublishYear !== undefined) {
    const year = parsePositiveInt(rawPublishYear, 'Năm xuất bản');
    if (year < 1000 || year > maxYear) {
      throw new AppError(400, `Năm xuất bản phải từ 1000 đến ${maxYear}`);
    }
    data.PublishYear = year;
  }
  if (!isUpdate || rawPrice !== undefined) {
    data.Price = parseNonNegativeInt(rawPrice, 'Giá bán');
  }
  if (rawStock !== undefined) {
    data.Stock = parseNonNegativeInt(rawStock, 'Số lượng tồn kho');
  }
  if (rawDescription !== undefined) {
    data.Description = parseOptionalString(rawDescription, 'Mô tả');
  }
  if (rawCoverUrl !== undefined) {
    data.CoverUrl = parseOptionalString(rawCoverUrl, 'Ảnh bìa', 500);
  }
  if (!isUpdate || rawAuthorId !== undefined) {
    data.AuthorId = parsePositiveInt(rawAuthorId, 'Tác giả (AuthorId)');
  }
  if (!isUpdate || rawPublisherId !== undefined) {
    data.PublisherId = parsePositiveInt(rawPublisherId, 'Nhà xuất bản (PublisherId)');
  }
  if (!isUpdate || rawCategoryId !== undefined) {
    data.CategoryId = parsePositiveInt(rawCategoryId, 'Thể loại (CategoryId)');
  }

  return data;
};

/**
 * Tìm kiếm và lọc sách đa tiêu chí (Tiêu chí 1).
 */
const listBooks = async (query) => {
  const {
    search,
    keyword,
    q,
    title,
    isbn,
    authorId,
    categoryId,
    publisherId,
    minPrice,
    maxPrice,
    minRating,
    sortBy,
    page,
    limit,
  } = query;

  const pageNum = hasQueryValue(page) ? parsePositiveInt(page, 'page') : 1;
  const rawLimit = hasQueryValue(limit) ? parsePositiveInt(limit, 'limit') : 10;
  const limitNum = Math.min(100, rawLimit);
  const skip = (pageNum - 1) * limitNum;

  const where = {};

  // Hỗ trợ tìm kiếm từ khóa chung trên cả Title và ISBN (SQL Server contains mặc định không phân biệt hoa/thường)
  const searchTerm = [search, keyword, q].find((v) => typeof v === 'string' && v.trim().length > 0);
  if (searchTerm) {
    const trimmedKeyword = searchTerm.trim();
    where.OR = [
      { Title: { contains: trimmedKeyword } },
      { ISBN: { contains: trimmedKeyword } },
    ];
  }

  if (typeof title === 'string' && title.trim().length > 0) {
    where.Title = { contains: title.trim() };
  }
  if (typeof isbn === 'string' && isbn.trim().length > 0) {
    where.ISBN = isbn.trim();
  }
  if (hasQueryValue(authorId)) {
    where.AuthorId = parsePositiveInt(authorId, 'authorId');
  }
  if (hasQueryValue(categoryId)) {
    where.CategoryId = parsePositiveInt(categoryId, 'categoryId');
  }
  if (hasQueryValue(publisherId)) {
    where.PublisherId = parsePositiveInt(publisherId, 'publisherId');
  }

  if (hasQueryValue(minPrice) || hasQueryValue(maxPrice)) {
    where.Price = {};
    if (hasQueryValue(minPrice)) {
      where.Price.gte = parseNonNegativeInt(minPrice, 'minPrice');
    }
    if (hasQueryValue(maxPrice)) {
      where.Price.lte = parseNonNegativeInt(maxPrice, 'maxPrice');
    }
    if (where.Price.gte !== undefined && where.Price.lte !== undefined && where.Price.gte > where.Price.lte) {
      throw new AppError(400, 'minPrice không được lớn hơn maxPrice');
    }
  }

  if (hasQueryValue(minRating)) {
    where.AvgRating = { gte: parseNumberInRange(minRating, 'minRating', 0, 5) };
  }

  let orderBy;
  switch (sortBy) {
    case 'price_asc':
      orderBy = [{ Price: 'asc' }, { Id: 'asc' }];
      break;
    case 'price_desc':
      orderBy = [{ Price: 'desc' }, { Id: 'desc' }];
      break;
    case 'rating_desc':
      orderBy = [{ AvgRating: 'desc' }, { Id: 'desc' }];
      break;
    case 'newest':
    default:
      orderBy = [{ CreatedAt: 'desc' }, { Id: 'desc' }];
      break;
  }

  const [books, total] = await Promise.all([
    prisma.books.findMany({
      where,
      orderBy,
      skip,
      take: limitNum,
      include: BOOK_RELATIONS,
    }),
    prisma.books.count({ where }),
  ]);

  return {
    books,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  };
};

const getBookDetail = async (rawId) => {
  const id = parsePositiveInt(rawId, 'Id');
  const book = await prisma.books.findUnique({
    where: { Id: id },
    include: {
      ...BOOK_RELATIONS,
      Reviews: {
        include: {
          Users: { select: { FullName: true } },
        },
        orderBy: { CreatedAt: 'desc' },
      },
    },
  });

  if (!book) {
    throw new AppError(404, 'Không tìm thấy sách');
  }
  return book;
};

const BOOK_ERROR_MESSAGES = {
  unique: 'Mã ISBN đã tồn tại trong hệ thống',
  notFound: 'Không tìm thấy sách',
  fk: 'Tác giả, nhà xuất bản hoặc thể loại không tồn tại',
};

const createBook = async (payload) => {
  const data = buildBookData(payload, false);

  try {
    return await prisma.books.create({
      data,
      include: BOOK_RELATIONS,
    });
  } catch (error) {
    // Bắt lỗi trùng ISBN (unique constraint trên cột Books.ISBN)
    rethrowPrismaError(error, BOOK_ERROR_MESSAGES);
  }
};

const updateBook = async (rawId, payload) => {
  const id = parsePositiveInt(rawId, 'Id');
  const data = buildBookData(payload, true);

  if (Object.keys(data).length === 0) {
    throw new AppError(400, 'Không có dữ liệu hợp lệ để cập nhật');
  }

  try {
    return await prisma.books.update({
      where: { Id: id },
      data,
      include: BOOK_RELATIONS,
    });
  } catch (error) {
    rethrowPrismaError(error, BOOK_ERROR_MESSAGES);
  }
};

const deleteBook = async (rawId) => {
  const id = parsePositiveInt(rawId, 'Id');

  try {
    await prisma.books.delete({ where: { Id: id } });
    return { message: 'Xóa sách thành công' };
  } catch (error) {
    rethrowPrismaError(error, {
      notFound: 'Không tìm thấy sách',
      fk: 'Không thể xóa sách vì đã tồn tại trong đơn hàng',
      fkStatus: 409,
    });
  }
};

module.exports = {
  listBooks,
  getBookDetail,
  createBook,
  updateBook,
  deleteBook,
};
