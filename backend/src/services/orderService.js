const prisma = require('../config/prisma');
const { AppError } = require('../middlewares/errorHandler');
const {
  pickField,
  parsePositiveInt,
  parseRequiredString,
  parseOptionalString,
} = require('./validation');
const { sendOrderConfirmationEmail } = require('./emailService');

const SQL_INT_MAX = 2147483647;

// Bảng chuyển đổi trạng thái hợp lệ (State Machine - Tiêu chí 4)
const ALLOWED_TRANSITIONS = {
  PENDING: new Set(['SHIPPING', 'CANCELLED']),
  SHIPPING: new Set(['COMPLETED']),
  COMPLETED: new Set(),
  CANCELLED: new Set(),
};

const VALID_ORDER_STATUSES = new Set(Object.keys(ALLOWED_TRANSITIONS));

const ORDER_INCLUDE = {
  OrderItems: {
    include: {
      Books: {
        select: {
          Id: true,
          Title: true,
          ISBN: true,
          CoverUrl: true,
        },
      },
    },
  },
  Vouchers: {
    select: {
      Id: true,
      Code: true,
      DiscountType: true,
      DiscountValue: true,
    },
  },
  Users: {
    select: {
      Id: true,
      Email: true,
      FullName: true,
    },
  },
};

/**
 * Chuẩn hóa và gộp các sách trùng BookId trong giỏ hàng, sắp xếp BookId tăng dần để tránh deadlock khi khóa dòng.
 */
const normalizeOrderItems = (rawItems) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new AppError(400, 'Danh sách sản phẩm đặt hàng không được để trống');
  }

  const quantityByBook = new Map();

  for (const item of rawItems) {
    if (!item || typeof item !== 'object') {
      throw new AppError(400, 'Thông tin sản phẩm đặt hàng không hợp lệ');
    }
    const bookId = parsePositiveInt(pickField(item, 'BookId', 'bookId'), 'BookId');
    const quantity = parsePositiveInt(pickField(item, 'Quantity', 'quantity'), 'Số lượng');

    const prevQty = quantityByBook.get(bookId) || 0;
    const nextQty = prevQty + quantity;
    if (nextQty > SQL_INT_MAX) {
      throw new AppError(400, 'Số lượng đặt hàng vượt quá giới hạn cho phép');
    }
    quantityByBook.set(bookId, nextQty);
  }

  return Array.from(quantityByBook.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([bookId, quantity]) => ({ bookId, quantity }));
};

/**
 * Tính số tiền giảm giá dạng số nguyên VNĐ theo quy tắc PERCENT (có trần MaxDiscount) hoặc FIXED.
 */
const calculateVoucherDiscount = (voucher, subtotal) => {
  let discount = 0;
  if (voucher.DiscountType === 'PERCENT') {
    discount = Math.floor((subtotal * voucher.DiscountValue) / 100);
    if (voucher.MaxDiscount !== null && voucher.MaxDiscount !== undefined) {
      discount = Math.min(discount, voucher.MaxDiscount);
    }
  } else if (voucher.DiscountType === 'FIXED') {
    discount = voucher.DiscountValue;
  }

  return Math.max(0, Math.min(discount, subtotal));
};

/**
 * Kiểm tra toàn bộ điều kiện hợp lệ của Voucher và tính số tiền giảm giá (dùng chung cho preview và đặt hàng).
 */
const validateVoucherForSubtotal = async (dbClient, rawCode, subtotal) => {
  const code = parseRequiredString(rawCode, 'Mã voucher', 50).toUpperCase();
  const voucher = await dbClient.vouchers.findUnique({ where: { Code: code } });
  if (!voucher) {
    throw new AppError(400, 'Mã voucher không tồn tại');
  }
  if (!voucher.IsActive) {
    throw new AppError(400, 'Mã voucher hiện không còn hoạt động');
  }

  const now = new Date();
  if (now < voucher.StartDate) {
    throw new AppError(400, 'Mã voucher chưa đến thời gian áp dụng');
  }
  if (now > voucher.EndDate) {
    throw new AppError(400, 'Mã voucher đã hết hạn sử dụng');
  }
  if (subtotal < voucher.MinOrderValue) {
    throw new AppError(
      400,
      `Đơn hàng chưa đạt giá trị tối thiểu ${voucher.MinOrderValue} VNĐ để áp dụng voucher`
    );
  }
  if (voucher.UsedCount >= voucher.UsageLimit) {
    throw new AppError(400, 'Mã voucher đã hết lượt sử dụng');
  }

  const discountAmount = calculateVoucherDiscount(voucher, subtotal);
  return { voucher, discountAmount };
};

/**
 * Xem trước mức giảm giá khi áp dụng mã Voucher (dùng cho trang Checkout).
 */
const previewVoucher = async (payload) => {
  const rawCode = pickField(payload, 'VoucherCode', 'voucherCode') ?? pickField(payload, 'Code', 'code');
  const rawSubtotal = pickField(payload, 'Subtotal', 'subtotal');
  const subtotal = parsePositiveInt(rawSubtotal, 'Tạm tính');

  const { voucher, discountAmount } = await validateVoucherForSubtotal(prisma, rawCode, subtotal);
  return {
    valid: true,
    code: voucher.Code,
    discountType: voucher.DiscountType,
    discountValue: voucher.DiscountValue,
    maxDiscount: voucher.MaxDiscount,
    minOrderValue: voucher.MinOrderValue,
    subtotal,
    discountAmount,
    totalAmount: subtotal - discountAmount,
  };
};

/**
 * Đặt hàng mới trong một Prisma Transaction (Tiêu chí 2, 3, 4):
 * - Kiểm tra và trừ tồn kho nguyên tử (Stock >= qty) chống âm kho tuyệt đối.
 * - Kiểm tra điều kiện Voucher và trừ lượt dùng nguyên tử trong transaction.
 * - Gửi email xác nhận bất đồng bộ sau khi transaction commit thành công.
 */
const createOrder = async (userId, payload) => {
  const parsedUserId = parsePositiveInt(userId, 'userId');
  const receiverName = parseRequiredString(
    pickField(payload, 'ReceiverName', 'receiverName'),
    'Tên người nhận',
    150
  );
  const receiverPhone = parseRequiredString(
    pickField(payload, 'ReceiverPhone', 'receiverPhone'),
    'Số điện thoại người nhận',
    20
  );
  const shippingAddress = parseRequiredString(
    pickField(payload, 'ShippingAddress', 'shippingAddress'),
    'Địa chỉ giao hàng',
    500
  );
  const rawVoucherCode = parseOptionalString(
    pickField(payload, 'VoucherCode', 'voucherCode'),
    'Mã voucher',
    50
  );
  const voucherCode = rawVoucherCode ? rawVoucherCode.toUpperCase() : null;
  const items = normalizeOrderItems(pickField(payload, 'Items', 'items'));

  const createdOrder = await prisma.$transaction(async (tx) => {
    const bookIds = items.map((i) => i.bookId);
    const books = await tx.books.findMany({
      where: { Id: { in: bookIds } },
      select: { Id: true, Title: true, Price: true },
    });

    const bookMap = new Map(books.map((b) => [b.Id, b]));
    for (const item of items) {
      if (!bookMap.has(item.bookId)) {
        throw new AppError(404, `Không tìm thấy sách có Id=${item.bookId}`);
      }
    }

    let subtotal = 0;
    const orderItemsData = [];

    // Trừ tồn kho nguyên tử có điều kiện Stock >= qty để chống âm kho khi đặt hàng đồng thời
    for (const item of items) {
      const book = bookMap.get(item.bookId);
      const updated = await tx.books.updateMany({
        where: {
          Id: item.bookId,
          Stock: { gte: item.quantity },
        },
        data: {
          Stock: { decrement: item.quantity },
        },
      });

      if (updated.count === 0) {
        throw new AppError(400, `Sách "${book.Title}" không đủ số lượng tồn kho`);
      }

      const lineTotal = book.Price * item.quantity;
      subtotal += lineTotal;
      if (!Number.isSafeInteger(subtotal) || subtotal > SQL_INT_MAX) {
        throw new AppError(400, 'Tổng giá trị đơn hàng vượt quá giới hạn cho phép');
      }

      orderItemsData.push({
        BookId: item.bookId,
        Quantity: item.quantity,
        PriceAtPurchase: book.Price,
      });
    }

    let voucherId = null;
    let discountAmount = 0;

    if (voucherCode) {
      const { voucher, discountAmount: calculatedDiscount } = await validateVoucherForSubtotal(
        tx,
        voucherCode,
        subtotal
      );

      // Tăng UsedCount nguyên tử kèm điều kiện UsedCount < UsageLimit tránh race condition
      const voucherUpdated = await tx.$executeRaw`
        UPDATE Vouchers
        SET UsedCount = UsedCount + 1
        WHERE Id = ${voucher.Id}
          AND IsActive = 1
          AND UsedCount < UsageLimit
      `;

      if (voucherUpdated === 0) {
        throw new AppError(400, 'Mã voucher đã hết lượt sử dụng hoặc đã bị vô hiệu hóa');
      }

      voucherId = voucher.Id;
      discountAmount = calculatedDiscount;
    }

    const totalAmount = subtotal - discountAmount;

    return tx.orders.create({
      data: {
        UserId: parsedUserId,
        VoucherId: voucherId,
        Status: 'PENDING',
        Subtotal: subtotal,
        DiscountAmount: discountAmount,
        TotalAmount: totalAmount,
        ReceiverName: receiverName,
        ReceiverPhone: receiverPhone,
        ShippingAddress: shippingAddress,
        OrderItems: {
          create: orderItemsData,
        },
      },
      include: ORDER_INCLUDE,
    });
  });

  // Gửi email xác nhận bất đồng bộ (tách khỏi HTTP response)
  sendOrderConfirmationEmail(createdOrder).catch((err) => {
    console.warn(`[OrderService] Lỗi không mong đợi khi gửi email đơn #${createdOrder.Id}: ${err.message}`);
  });

  return createdOrder;
};

/**
 * Lấy danh sách đơn hàng có phân trang và lọc theo trạng thái (dùng chung cho Admin và Khách hàng).
 */
const listOrders = async ({ userId = null, status, page, limit } = {}) => {
  const pageNum = page !== undefined && page !== '' ? parsePositiveInt(page, 'page') : 1;
  const rawLimit = limit !== undefined && limit !== '' ? parsePositiveInt(limit, 'limit') : 10;
  const limitNum = Math.min(100, rawLimit);
  const skip = (pageNum - 1) * limitNum;

  const where = {};
  if (userId !== undefined && userId !== null && String(userId).trim() !== '') {
    where.UserId = parsePositiveInt(userId, 'userId');
  }
  if (status !== undefined && status !== null && String(status).trim() !== '') {
    const normalizedStatus = String(status).trim().toUpperCase();
    if (!VALID_ORDER_STATUSES.has(normalizedStatus)) {
      throw new AppError(400, 'Trạng thái đơn hàng không hợp lệ');
    }
    where.Status = normalizedStatus;
  }

  const [orders, total] = await Promise.all([
    prisma.orders.findMany({
      where,
      orderBy: [{ CreatedAt: 'desc' }, { Id: 'desc' }],
      skip,
      take: limitNum,
      include: ORDER_INCLUDE,
    }),
    prisma.orders.count({ where }),
  ]);

  return {
    orders,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  };
};

/**
 * Xem chi tiết 1 đơn hàng. Khách hàng chỉ được xem đơn của chính mình; Admin xem được tất cả.
 */
const getOrderById = async (rawOrderId, currentUser) => {
  const orderId = parsePositiveInt(rawOrderId, 'Id');
  const order = await prisma.orders.findUnique({
    where: { Id: orderId },
    include: ORDER_INCLUDE,
  });

  if (!order) {
    throw new AppError(404, 'Không tìm thấy đơn hàng');
  }

  if (currentUser.role !== 'ADMIN' && order.UserId !== currentUser.userId) {
    throw new AppError(403, 'Bạn không có quyền xem đơn hàng này');
  }

  return order;
};

/**
 * Hàm chuyển đổi trạng thái đơn hàng dùng chung (State Machine - Tiêu chí 4).
 * Nếu chuyển PENDING -> CANCELLED sẽ hoàn tồn kho và hoàn lượt voucher trong cùng Transaction.
 */
const transitionOrderStatus = async (rawOrderId, rawTargetStatus, { actorUser = null, customerCancelOnly = false } = {}) => {
  const orderId = parsePositiveInt(rawOrderId, 'Id');
  const targetStatus = parseRequiredString(rawTargetStatus, 'Trạng thái', 20).toUpperCase();

  if (!VALID_ORDER_STATUSES.has(targetStatus)) {
    throw new AppError(400, `Trạng thái "${targetStatus}" không hợp lệ`);
  }

  return prisma.$transaction(async (tx) => {
    const order = await tx.orders.findUnique({
      where: { Id: orderId },
      include: { OrderItems: true },
    });

    if (!order) {
      throw new AppError(404, 'Không tìm thấy đơn hàng');
    }

    if (customerCancelOnly && actorUser && actorUser.role !== 'ADMIN' && order.UserId !== actorUser.userId) {
      throw new AppError(403, 'Bạn không có quyền hủy đơn hàng của người khác');
    }

    const allowedNext = ALLOWED_TRANSITIONS[order.Status] || new Set();
    if (!allowedNext.has(targetStatus)) {
      throw new AppError(
        400,
        `Không thể chuyển trạng thái đơn hàng từ ${order.Status} sang ${targetStatus}`
      );
    }

    // Cập nhật trạng thái nguyên tử kèm điều kiện Status hiện tại để tránh hoàn kho 2 lần khi bấm hủy đồng thời
    const updated = await tx.orders.updateMany({
      where: {
        Id: orderId,
        Status: order.Status,
      },
      data: {
        Status: targetStatus,
        UpdatedAt: new Date(),
      },
    });

    if (updated.count === 0) {
      throw new AppError(400, 'Trạng thái đơn hàng vừa bị thay đổi bởi một thao tác khác');
    }

    // Nếu hủy đơn PENDING -> hoàn tồn kho và hoàn lượt dùng voucher (nếu có)
    if (order.Status === 'PENDING' && targetStatus === 'CANCELLED') {
      const sortedItems = [...order.OrderItems].sort((a, b) => a.BookId - b.BookId);
      for (const item of sortedItems) {
        await tx.books.update({
          where: { Id: item.BookId },
          data: { Stock: { increment: item.Quantity } },
        });
      }

      if (order.VoucherId) {
        await tx.$executeRaw`
          UPDATE Vouchers
          SET UsedCount = CASE WHEN UsedCount > 0 THEN UsedCount - 1 ELSE 0 END
          WHERE Id = ${order.VoucherId}
        `;
      }
    }

    return tx.orders.findUnique({
      where: { Id: orderId },
      include: ORDER_INCLUDE,
    });
  });
};

module.exports = {
  previewVoucher,
  createOrder,
  listOrders,
  getOrderById,
  transitionOrderStatus,
};
