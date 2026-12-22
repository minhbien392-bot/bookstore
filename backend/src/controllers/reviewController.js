const prisma = require('../config/prisma');
const { AppError, rethrowPrismaError } = require('../middlewares/errorHandler');
const {
  pickField,
  parsePositiveInt,
  parseOptionalString,
} = require('../services/validation');

/**
 * Lấy danh sách đánh giá của một cuốn sách (công khai).
 */
const getReviewsByBook = async (req, res) => {
  const bookId = parsePositiveInt(req.params.bookId, 'BookId');

  const book = await prisma.books.findUnique({
    where: { Id: bookId },
    select: { Id: true, AvgRating: true, ReviewCount: true },
  });
  if (!book) {
    throw new AppError(404, 'Không tìm thấy sách');
  }

  const reviews = await prisma.reviews.findMany({
    where: { BookId: bookId },
    include: {
      Users: {
        select: {
          Id: true,
          FullName: true,
        },
      },
    },
    orderBy: [{ CreatedAt: 'desc' }, { Id: 'desc' }],
  });

  return res.json({
    reviews,
    avgRating: Number(book.AvgRating),
    reviewCount: book.ReviewCount,
  });
};

/**
 * Tạo đánh giá có kiểm chứng (Verified Review - Tiêu chí 3):
 * - Chỉ cho phép nếu user đã có ít nhất 1 đơn hàng COMPLETED chứa BookId đó (403 nếu chưa).
 * - Lưu đánh giá và cập nhật AvgRating, ReviewCount của sách trong cùng Prisma Transaction.
 */
const createReview = async (req, res) => {
  const userId = parsePositiveInt(req.user.userId, 'userId');
  const bookId = parsePositiveInt(pickField(req.body, 'BookId', 'bookId'), 'BookId');
  const rating = parsePositiveInt(pickField(req.body, 'Rating', 'rating'), 'Điểm đánh giá');

  if (rating < 1 || rating > 5) {
    throw new AppError(400, 'Điểm đánh giá phải là số nguyên từ 1 đến 5');
  }

  const comment = parseOptionalString(pickField(req.body, 'Comment', 'comment'), 'Nhận xét');

  const result = await prisma.$transaction(async (tx) => {
    const book = await tx.books.findUnique({
      where: { Id: bookId },
      select: { Id: true },
    });
    if (!book) {
      throw new AppError(404, 'Không tìm thấy sách');
    }

    // Kiểm chứng người dùng đã mua và nhận hàng thành công (COMPLETED) cuốn sách này
    const verifiedOrder = await tx.orders.findFirst({
      where: {
        UserId: userId,
        Status: 'COMPLETED',
        OrderItems: {
          some: { BookId: bookId },
        },
      },
      select: { Id: true },
    });

    if (!verifiedOrder) {
      throw new AppError(
        403,
        'Bạn chỉ có thể đánh giá sách sau khi có đơn hàng đã hoàn tất (COMPLETED) chứa cuốn sách này'
      );
    }

    let createdReview;
    try {
      createdReview = await tx.reviews.create({
        data: {
          UserId: userId,
          BookId: bookId,
          Rating: rating,
          Comment: comment ?? null,
        },
        include: {
          Users: {
            select: {
              Id: true,
              FullName: true,
            },
          },
        },
      });
    } catch (error) {
      rethrowPrismaError(error, {
        unique: 'Bạn đã đánh giá cuốn sách này rồi',
      });
    }

    // Dùng _sum và _count để tính trung bình chính xác tuyệt đối, tránh làm tròn INT trong SQL Server
    const stats = await tx.reviews.aggregate({
      where: { BookId: bookId },
      _sum: { Rating: true },
      _count: { Id: true },
    });

    const reviewCount = stats._count.Id;
    const avgRating =
      reviewCount > 0 ? Number(((stats._sum.Rating || 0) / reviewCount).toFixed(2)) : 0;

    await tx.books.update({
      where: { Id: bookId },
      data: {
        AvgRating: avgRating,
        ReviewCount: reviewCount,
      },
    });

    return {
      review: createdReview,
      avgRating,
      reviewCount,
    };
  });

  return res.status(201).json(result);
};

module.exports = {
  getReviewsByBook,
  createReview,
};
