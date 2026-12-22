const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');

const TEST_PORT = Number(process.env.TEST_PORT || 5000);
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

const request = async (urlPath, { method = 'GET', token, body } = {}) => {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(`${BASE_URL}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { status: res.status, data };
};

const waitForServer = async () => {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`${BASE_URL}/`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Test server on port ${TEST_PORT} did not start in time`);
};

describe('HiHiBookstore Phase 3 API (Orders, Stock, Vouchers, Reviews, Email)', () => {
  const suffix = Date.now();
  const shortSuffix = String(suffix).slice(-8);

  const cleanup = {
    orderIds: [],
    reviewIds: [],
    bookIds: [],
    authorIds: [],
    publisherIds: [],
    categoryIds: [],
    voucherIds: [],
    emails: [],
  };

  let serverProc;
  let adminToken;
  let cust1Token;
  let cust2Token;
  let cust1Id;
  let cust2Id;
  let authorId;
  let publisherId;
  let categoryId;
  let book1Id;
  let book2Id;

  let activePercentVoucherCode;
  let expiredVoucherCode;
  let minOrderVoucherCode;
  let limitedVoucherCode;
  let limitedVoucherId;
  let inactiveVoucherCode;

  before(async () => {
    serverProc = spawn('node', ['src/server.js'], {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, PORT: String(TEST_PORT), SMTP_HOST: '' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    await waitForServer();

    // Create Admin + 2 Customers
    const adminEmail = `p3_admin_${suffix}@example.com`;
    const cust1Email = `p3_cust1_${suffix}@example.com`;
    const cust2Email = `p3_cust2_${suffix}@example.com`;
    cleanup.emails.push(adminEmail, cust1Email, cust2Email);

    await prisma.users.create({
      data: {
        Email: adminEmail,
        PasswordHash: await bcrypt.hash('admin12345', 10),
        FullName: 'Phase3 Admin',
        Role: 'ADMIN',
      },
    });
    const cust1 = await prisma.users.create({
      data: {
        Email: cust1Email,
        PasswordHash: await bcrypt.hash('cust12345', 10),
        FullName: 'Phase3 Customer 1',
        Role: 'CUSTOMER',
      },
    });
    cust1Id = cust1.Id;
    const cust2 = await prisma.users.create({
      data: {
        Email: cust2Email,
        PasswordHash: await bcrypt.hash('cust12345', 10),
        FullName: 'Phase3 Customer 2',
        Role: 'CUSTOMER',
      },
    });
    cust2Id = cust2.Id;

    const loginAdmin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: 'admin12345' },
    });
    adminToken = loginAdmin.data.token;

    const loginCust1 = await request('/api/auth/login', {
      method: 'POST',
      body: { email: cust1Email, password: 'cust12345' },
    });
    cust1Token = loginCust1.data.token;

    const loginCust2 = await request('/api/auth/login', {
      method: 'POST',
      body: { email: cust2Email, password: 'cust12345' },
    });
    cust2Token = loginCust2.data.token;

    // Seed Catalog & Books
    const author = await prisma.authors.create({ data: { Name: `P3_Author_${suffix}` } });
    authorId = author.Id;
    cleanup.authorIds.push(authorId);

    const pub = await prisma.publishers.create({ data: { Name: `P3_Pub_${suffix}` } });
    publisherId = pub.Id;
    cleanup.publisherIds.push(publisherId);

    const cat = await prisma.categories.create({ data: { Name: `P3_Cat_${suffix}` } });
    categoryId = cat.Id;
    cleanup.categoryIds.push(categoryId);

    const b1 = await prisma.books.create({
      data: {
        Title: `P3 Book One ${shortSuffix}`,
        ISBN: `P3B1-${shortSuffix}`,
        PublishYear: 2025,
        Price: 100000,
        Stock: 10,
        AuthorId: authorId,
        PublisherId: publisherId,
        CategoryId: categoryId,
      },
    });
    book1Id = b1.Id;
    cleanup.bookIds.push(book1Id);

    const b2 = await prisma.books.create({
      data: {
        Title: `P3 Book Two ${shortSuffix}`,
        ISBN: `P3B2-${shortSuffix}`,
        PublishYear: 2025,
        Price: 50000,
        Stock: 5,
        AuthorId: authorId,
        PublisherId: publisherId,
        CategoryId: categoryId,
      },
    });
    book2Id = b2.Id;
    cleanup.bookIds.push(book2Id);

    // Seed Vouchers (valid, expired, high min order, usage limit = 1, inactive)
    const now = Date.now();
    const past = new Date(now - 86400000 * 10);
    const future = new Date(now + 86400000 * 10);
    const expiredEnd = new Date(now - 86400000);

    activePercentVoucherCode = `P3OK${shortSuffix}`;
    const v1 = await prisma.vouchers.create({
      data: {
        Code: activePercentVoucherCode,
        DiscountType: 'PERCENT',
        DiscountValue: 20,
        MinOrderValue: 100000,
        MaxDiscount: 30000,
        StartDate: past,
        EndDate: future,
        UsageLimit: 10,
        IsActive: true,
      },
    });
    cleanup.voucherIds.push(v1.Id);

    expiredVoucherCode = `P3EXP${shortSuffix}`;
    const v2 = await prisma.vouchers.create({
      data: {
        Code: expiredVoucherCode,
        DiscountType: 'FIXED',
        DiscountValue: 20000,
        MinOrderValue: 0,
        StartDate: past,
        EndDate: expiredEnd,
        UsageLimit: 10,
        IsActive: true,
      },
    });
    cleanup.voucherIds.push(v2.Id);

    minOrderVoucherCode = `P3MIN${shortSuffix}`;
    const v3 = await prisma.vouchers.create({
      data: {
        Code: minOrderVoucherCode,
        DiscountType: 'FIXED',
        DiscountValue: 20000,
        MinOrderValue: 500000,
        StartDate: past,
        EndDate: future,
        UsageLimit: 10,
        IsActive: true,
      },
    });
    cleanup.voucherIds.push(v3.Id);

    limitedVoucherCode = `P3LIM${shortSuffix}`;
    const v4 = await prisma.vouchers.create({
      data: {
        Code: limitedVoucherCode,
        DiscountType: 'FIXED',
        DiscountValue: 10000,
        MinOrderValue: 0,
        StartDate: past,
        EndDate: future,
        UsageLimit: 1,
        IsActive: true,
      },
    });
    limitedVoucherId = v4.Id;
    cleanup.voucherIds.push(v4.Id);

    inactiveVoucherCode = `P3OFF${shortSuffix}`;
    const v5 = await prisma.vouchers.create({
      data: {
        Code: inactiveVoucherCode,
        DiscountType: 'FIXED',
        DiscountValue: 10000,
        MinOrderValue: 0,
        StartDate: past,
        EndDate: future,
        UsageLimit: 10,
        IsActive: false,
      },
    });
    cleanup.voucherIds.push(v5.Id);
  });

  after(async () => {
    if (serverProc) serverProc.kill();
    if (cleanup.reviewIds.length) {
      await prisma.reviews.deleteMany({ where: { Id: { in: cleanup.reviewIds } } });
    }
    if (cleanup.orderIds.length) {
      await prisma.orders.deleteMany({ where: { Id: { in: cleanup.orderIds } } });
    }
    if (cleanup.bookIds.length) {
      await prisma.books.deleteMany({ where: { Id: { in: cleanup.bookIds } } });
    }
    if (cleanup.authorIds.length) {
      await prisma.authors.deleteMany({ where: { Id: { in: cleanup.authorIds } } });
    }
    if (cleanup.publisherIds.length) {
      await prisma.publishers.deleteMany({ where: { Id: { in: cleanup.publisherIds } } });
    }
    if (cleanup.categoryIds.length) {
      await prisma.categories.deleteMany({ where: { Id: { in: cleanup.categoryIds } } });
    }
    if (cleanup.voucherIds.length) {
      await prisma.vouchers.deleteMany({ where: { Id: { in: cleanup.voucherIds } } });
    }
    if (cleanup.emails.length) {
      await prisma.users.deleteMany({ where: { Email: { in: cleanup.emails } } });
    }
    await prisma.$disconnect();
  });

  it('enforces auth & admin authorization on orders and reviews', async () => {
    const guestOrder = await request('/api/orders', {
      method: 'POST',
      body: {
        receiverName: 'Guest',
        receiverPhone: '0900000000',
        shippingAddress: 'HCM',
        items: [{ bookId: book1Id, quantity: 1 }],
      },
    });
    assert.equal(guestOrder.status, 401);

    const custAllOrders = await request('/api/orders', { token: cust1Token });
    assert.equal(custAllOrders.status, 403);

    const guestReview = await request('/api/reviews', {
      method: 'POST',
      body: { bookId: book1Id, rating: 5, comment: 'Nice' },
    });
    assert.equal(guestReview.status, 401);
  });

  it('creates valid order with voucher, deducts stock, and rejects over-stock without negative inventory', async () => {
    const guestVouchersPreview = await request('/api/vouchers/preview', {
      method: 'POST',
      body: { voucherCode: activePercentVoucherCode, subtotal: 200000 },
    });
    assert.equal(guestVouchersPreview.status, 401);

    const previewOk = await request('/api/vouchers/preview', {
      method: 'POST',
      token: cust1Token,
      body: { voucherCode: activePercentVoucherCode, subtotal: 200000 },
    });
    assert.equal(previewOk.status, 200);
    assert.equal(previewOk.data.discountAmount, 30000);
    assert.equal(previewOk.data.totalAmount, 170000);

    // 2 x 100,000 = 200,000; 20% = 40,000 capped at MaxDiscount 30,000 -> Total 170,000
    const orderRes = await request('/api/orders', {
      method: 'POST',
      token: cust1Token,
      body: {
        ReceiverName: 'Nguyen Van A',
        ReceiverPhone: '0901234567',
        ShippingAddress: '123 Le Loi, Q1, HCM',
        VoucherCode: activePercentVoucherCode,
        Items: [
          { BookId: book1Id, Quantity: 1 },
          { BookId: book1Id, Quantity: 1 }, // duplicate BookId should merge to 2
        ],
      },
    });
    assert.equal(orderRes.status, 201);
    cleanup.orderIds.push(orderRes.data.Id);
    assert.equal(orderRes.data.Status, 'PENDING');
    assert.equal(orderRes.data.Subtotal, 200000);
    assert.equal(orderRes.data.DiscountAmount, 30000);
    assert.equal(orderRes.data.TotalAmount, 170000);

    const book1After = await prisma.books.findUnique({ where: { Id: book1Id } });
    assert.equal(book1After.Stock, 8);

    // Over-stock attempt (remaining 8, request 9) -> 400 and stock unchanged
    const overStock = await request('/api/orders', {
      method: 'POST',
      token: cust1Token,
      body: {
        receiverName: 'Over Stock',
        receiverPhone: '0901234567',
        shippingAddress: 'HCM',
        items: [{ bookId: book1Id, quantity: 9 }],
      },
    });
    assert.equal(overStock.status, 400);

    const book1Check = await prisma.books.findUnique({ where: { Id: book1Id } });
    assert.equal(book1Check.Stock, 8);
  });

  it('rejects expired, inactive, under-minimum, and exhausted vouchers without altering stock', async () => {
    for (const code of [expiredVoucherCode, inactiveVoucherCode, minOrderVoucherCode, 'NONEXISTENT']) {
      const res = await request('/api/orders', {
        method: 'POST',
        token: cust1Token,
        body: {
          receiverName: 'Voucher Fail',
          receiverPhone: '0901234567',
          shippingAddress: 'HCM',
          voucherCode: code,
          items: [{ bookId: book1Id, quantity: 1 }],
        },
      });
      assert.equal(res.status, 400, `Expected 400 for voucher ${code}`);
    }

    // Stock of book1 must still be 8 (all failed transactions rolled back)
    const book1Check = await prisma.books.findUnique({ where: { Id: book1Id } });
    assert.equal(book1Check.Stock, 8);

    // Exhaust limitedVoucherCode (UsageLimit = 1)
    const okOrder = await request('/api/orders', {
      method: 'POST',
      token: cust1Token,
      body: {
        receiverName: 'Use Limit 1',
        receiverPhone: '0901234567',
        shippingAddress: 'HCM',
        voucherCode: limitedVoucherCode,
        items: [{ bookId: book1Id, quantity: 1 }],
      },
    });
    assert.equal(okOrder.status, 201);
    cleanup.orderIds.push(okOrder.data.Id);

    const exhaustedRes = await request('/api/orders', {
      method: 'POST',
      token: cust2Token,
      body: {
        receiverName: 'Use Limit 2',
        receiverPhone: '0901234567',
        shippingAddress: 'HCM',
        voucherCode: limitedVoucherCode,
        items: [{ bookId: book1Id, quantity: 1 }],
      },
    });
    assert.equal(exhaustedRes.status, 400);

    // Cancel okOrder -> restores book1 stock (7 -> 8) and voucher UsedCount (1 -> 0)
    const cancelRes = await request(`/api/orders/${okOrder.data.Id}/cancel`, {
      method: 'PATCH',
      token: cust1Token,
    });
    assert.equal(cancelRes.status, 200);
    assert.equal(cancelRes.data.Status, 'CANCELLED');

    const book1Restored = await prisma.books.findUnique({ where: { Id: book1Id } });
    assert.equal(book1Restored.Stock, 8);

    const voucherRestored = await prisma.vouchers.findUnique({ where: { Id: limitedVoucherId } });
    assert.equal(voucherRestored.UsedCount, 0);
  });

  it('prevents race conditions on concurrent stock & voucher checkout', async () => {
    // book2 has Stock = 5; two concurrent requests each ask for 3 -> only 1 can succeed, final Stock = 2
    const makeConcurrentOrder = (token, name) =>
      request('/api/orders', {
        method: 'POST',
        token,
        body: {
          receiverName: name,
          receiverPhone: '0909999999',
          shippingAddress: 'HCM',
          voucherCode: limitedVoucherCode, // UsageLimit = 1
          items: [{ bookId: book2Id, quantity: 3 }],
        },
      });

    const [r1, r2] = await Promise.all([
      makeConcurrentOrder(cust1Token, 'Race 1'),
      makeConcurrentOrder(cust2Token, 'Race 2'),
    ]);

    for (const r of [r1, r2]) {
      if (r.status === 201) cleanup.orderIds.push(r.data.Id);
    }

    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 400]);

    const book2After = await prisma.books.findUnique({ where: { Id: book2Id } });
    assert.equal(book2After.Stock, 2);

    const voucherAfter = await prisma.vouchers.findUnique({ where: { Id: limitedVoucherId } });
    assert.equal(voucherAfter.UsedCount, 1);
  });

  it('enforces strict order state machine and owner-only customer permissions', async () => {
    const orderRes = await request('/api/orders', {
      method: 'POST',
      token: cust1Token,
      body: {
        receiverName: 'State Machine User',
        receiverPhone: '0901111111',
        shippingAddress: 'Da Nang',
        items: [{ bookId: book1Id, quantity: 2 }],
      },
    });
    assert.equal(orderRes.status, 201);
    const orderId = orderRes.data.Id;
    cleanup.orderIds.push(orderId);

    // cust2 cannot view or cancel cust1's order
    const cust2View = await request(`/api/orders/${orderId}`, { token: cust2Token });
    assert.equal(cust2View.status, 403);

    const cust2Cancel = await request(`/api/orders/${orderId}/cancel`, {
      method: 'PATCH',
      token: cust2Token,
    });
    assert.equal(cust2Cancel.status, 403);

    // cust1 cannot update status directly (admin only)
    const custUpdateStatus = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      token: cust1Token,
      body: { status: 'SHIPPING' },
    });
    assert.equal(custUpdateStatus.status, 403);

    // Invalid jump: PENDING -> COMPLETED must fail (400)
    const jumpComplete = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'COMPLETED' },
    });
    assert.equal(jumpComplete.status, 400);

    // Review before COMPLETED must return 403 for cust2 (never bought) and cust1 (order still PENDING)
    const unverifiedCust2 = await request('/api/reviews', {
      method: 'POST',
      token: cust2Token,
      body: { bookId: book1Id, rating: 5, comment: 'Never bought' },
    });
    assert.equal(unverifiedCust2.status, 403);

    const pendingReviewCust1 = await request('/api/reviews', {
      method: 'POST',
      token: cust1Token,
      body: { bookId: book1Id, rating: 5, comment: 'Still pending' },
    });
    assert.equal(pendingReviewCust1.status, 403);

    // Valid transition: PENDING -> SHIPPING
    const toShipping = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'SHIPPING' },
    });
    assert.equal(toShipping.status, 200);
    assert.equal(toShipping.data.Status, 'SHIPPING');

    // Cannot cancel once SHIPPING
    const cancelShipping = await request(`/api/orders/${orderId}/cancel`, {
      method: 'PATCH',
      token: cust1Token,
    });
    assert.equal(cancelShipping.status, 400);

    // Valid transition: SHIPPING -> COMPLETED
    const toCompleted = await request(`/api/orders/${orderId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'COMPLETED' },
    });
    assert.equal(toCompleted.status, 200);
    assert.equal(toCompleted.data.Status, 'COMPLETED');

    // Now cust1 can review book1 -> AvgRating & ReviewCount update accurately
    const rev1 = await request('/api/reviews', {
      method: 'POST',
      token: cust1Token,
      body: { bookId: book1Id, rating: 5, comment: 'Sách rất hay!' },
    });
    assert.equal(rev1.status, 201);
    cleanup.reviewIds.push(rev1.data.review.Id);
    assert.equal(rev1.data.avgRating, 5);
    assert.equal(rev1.data.reviewCount, 1);

    // Duplicate review by same user -> 409
    const dupRev = await request('/api/reviews', {
      method: 'POST',
      token: cust1Token,
      body: { bookId: book1Id, rating: 4, comment: 'Duplicate' },
    });
    assert.equal(dupRev.status, 409);

    // Invalid ratings (0, 6, 4.5) -> 400
    for (const badRating of [0, 6, 4.5]) {
      const badRev = await request('/api/reviews', {
        method: 'POST',
        token: cust2Token,
        body: { bookId: book1Id, rating: badRating },
      });
      assert.equal(badRev.status, 400);
    }

    // cust2 buys book1, admin completes it, cust2 rates 4 -> AvgRating becomes (5 + 4)/2 = 4.5, ReviewCount = 2
    const cust2Order = await request('/api/orders', {
      method: 'POST',
      token: cust2Token,
      body: {
        receiverName: 'Cust 2 Buyer',
        receiverPhone: '0902222222',
        shippingAddress: 'Ha Noi',
        items: [{ bookId: book1Id, quantity: 1 }],
      },
    });
    assert.equal(cust2Order.status, 201);
    cleanup.orderIds.push(cust2Order.data.Id);

    const c2Ship = await request(`/api/orders/${cust2Order.data.Id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'SHIPPING' },
    });
    assert.equal(c2Ship.status, 200);
    const c2Done = await request(`/api/orders/${cust2Order.data.Id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'COMPLETED' },
    });
    assert.equal(c2Done.status, 200);

    const rev2 = await request('/api/reviews', {
      method: 'POST',
      token: cust2Token,
      body: { bookId: book1Id, rating: 4, comment: 'Khá ổn' },
    });
    assert.equal(rev2.status, 201);
    cleanup.reviewIds.push(rev2.data.review.Id);
    assert.equal(rev2.data.avgRating, 4.5);
    assert.equal(rev2.data.reviewCount, 2);

    // Admin cancelling a PENDING order via /status also restores stock
    const stockBeforeAdminCancel = (await prisma.books.findUnique({ where: { Id: book1Id } })).Stock;
    const cancelTargetOrder = await request('/api/orders', {
      method: 'POST',
      token: cust2Token,
      body: {
        receiverName: 'Admin Cancel Target',
        receiverPhone: '0903333333',
        shippingAddress: 'Hue',
        items: [{ bookId: book1Id, quantity: 2 }],
      },
    });
    assert.equal(cancelTargetOrder.status, 201);
    cleanup.orderIds.push(cancelTargetOrder.data.Id);

    const adminCancelRes = await request(`/api/orders/${cancelTargetOrder.data.Id}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { status: 'CANCELLED' },
    });
    assert.equal(adminCancelRes.status, 200);
    assert.equal(adminCancelRes.data.Status, 'CANCELLED');
    const stockAfterAdminCancel = (await prisma.books.findUnique({ where: { Id: book1Id } })).Stock;
    assert.equal(stockAfterAdminCancel, stockBeforeAdminCancel);

    // Verify customer & admin listing endpoints
    const myOrders = await request('/api/orders/my-orders?status=COMPLETED', { token: cust1Token });
    assert.equal(myOrders.status, 200);
    assert.ok(myOrders.data.orders.some((o) => o.Id === orderId));

    const allOrders = await request(`/api/orders?userId=${cust1Id}`, { token: adminToken });
    assert.equal(allOrders.status, 200);
    assert.ok(allOrders.data.orders.some((o) => o.Id === orderId));

    const bookReviews = await request(`/api/reviews/book/${book1Id}`);
    assert.equal(bookReviews.status, 200);
    assert.equal(bookReviews.data.reviewCount, 2);
    assert.equal(bookReviews.data.avgRating, 4.5);
  });
});
