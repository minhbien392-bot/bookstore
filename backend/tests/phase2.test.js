const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const bcrypt = require('bcryptjs');
const prisma = require('../src/config/prisma');

const TEST_PORT = 5098;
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
  for (let i = 0; i < 30; i++) {
    try {
      const res = await fetch(`${BASE_URL}/`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Test server did not start in time');
};

describe('HiHiBookstore Phase 2 API', () => {
  const suffix = Date.now();
  const shortSuffix = String(suffix).slice(-8);
  const cleanup = {
    emails: [],
    books: [],
    authors: [],
    publishers: [],
    categories: [],
    vouchers: [],
  };

  let serverProc;
  let custToken;
  let adminToken;
  let authorId;
  let publisherId;
  let categoryId;
  let bookId;

  before(async () => {
    serverProc = spawn('node', ['src/server.js'], {
      cwd: path.resolve(__dirname, '..'),
      env: { ...process.env, PORT: String(TEST_PORT) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    await waitForServer();

    const adminEmail = `test_admin_${suffix}@example.com`;
    cleanup.emails.push(adminEmail);
    await prisma.users.create({
      data: {
        Email: adminEmail,
        PasswordHash: await bcrypt.hash('admin12345', 10),
        FullName: 'Phase2 Test Admin',
        Role: 'ADMIN',
      },
    });
    const loginAdmin = await request('/api/auth/login', {
      method: 'POST',
      body: { email: adminEmail, password: 'admin12345' },
    });
    assert.equal(loginAdmin.status, 200);
    adminToken = loginAdmin.data.token;
  });

  after(async () => {
    if (serverProc) serverProc.kill();
    if (cleanup.books.length) await prisma.books.deleteMany({ where: { Id: { in: cleanup.books } } });
    if (cleanup.authors.length) await prisma.authors.deleteMany({ where: { Id: { in: cleanup.authors } } });
    if (cleanup.publishers.length) await prisma.publishers.deleteMany({ where: { Id: { in: cleanup.publishers } } });
    if (cleanup.categories.length) await prisma.categories.deleteMany({ where: { Id: { in: cleanup.categories } } });
    if (cleanup.vouchers.length) await prisma.vouchers.deleteMany({ where: { Id: { in: cleanup.vouchers } } });
    if (cleanup.emails.length) await prisma.users.deleteMany({ where: { Email: { in: cleanup.emails } } });
    await prisma.$disconnect();
  });

  it('registers, logs in, and returns /api/auth/me without PasswordHash', async () => {
    const email = `test_cust_${suffix}@example.com`;
    cleanup.emails.push(email);

    const reg = await request('/api/auth/register', {
      method: 'POST',
      body: { email, password: 'secret123', fullName: 'Customer Test' },
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.data.user.role, 'CUSTOMER');

    const dup = await request('/api/auth/register', {
      method: 'POST',
      body: { email, password: 'secret123', fullName: 'Customer Test' },
    });
    assert.equal(dup.status, 400);

    const login = await request('/api/auth/login', {
      method: 'POST',
      body: { email, password: 'secret123' },
    });
    assert.equal(login.status, 200);
    custToken = login.data.token;

    const noToken = await request('/api/auth/me');
    assert.equal(noToken.status, 401);

    const me = await request('/api/auth/me', { token: custToken });
    assert.equal(me.status, 200);
    assert.equal(me.data.email, email);
    assert.equal(me.data.PasswordHash, undefined);
  });

  it('blocks guest and CUSTOMER from /api/vouchers reads and admin writes', async () => {
    const guestVouchers = await request('/api/vouchers');
    assert.equal(guestVouchers.status, 401);

    const custVouchers = await request('/api/vouchers', { token: custToken });
    assert.equal(custVouchers.status, 403);

    const custCreateAuthor = await request('/api/authors', {
      method: 'POST',
      token: custToken,
      body: { Name: `Blocked_${suffix}` },
    });
    assert.equal(custCreateAuthor.status, 403);

    const adminVouchers = await request('/api/vouchers', { token: adminToken });
    assert.equal(adminVouchers.status, 200);
    assert.ok(Array.isArray(adminVouchers.data));
  });

  it('rejects booleans, whitespace strings, and 32-bit INT overflows with 400', async () => {
    const boolId = await request('/api/books/true');
    assert.equal(boolId.status, 400);

    const overflowId = await request('/api/books/99999999999');
    assert.equal(overflowId.status, 400);

    const blankRating = await request('/api/books?minRating=%20%20%20');
    assert.equal(blankRating.status, 400);

    const boolPrice = await request('/api/books', {
      method: 'POST',
      token: adminToken,
      body: {
        Title: 'Bad Price Book',
        ISBN: `BAD-${shortSuffix}`,
        PublishYear: 2024,
        Price: false,
        AuthorId: 1,
        PublisherId: 1,
        CategoryId: 1,
      },
    });
    assert.equal(boolPrice.status, 400);

    const blankPrice = await request('/api/books', {
      method: 'POST',
      token: adminToken,
      body: {
        Title: 'Blank Price Book',
        ISBN: `BAD2-${shortSuffix}`,
        PublishYear: 2024,
        Price: '   ',
        AuthorId: 1,
        PublisherId: 1,
        CategoryId: 1,
      },
    });
    assert.equal(blankPrice.status, 400);
  });

  it('supports isolated catalog CRUD and voucher cross-field validation', async () => {
    const author = await request('/api/authors', {
      method: 'POST',
      token: adminToken,
      body: { name: `Author_${suffix}`, bio: 'Bio' },
    });
    assert.equal(author.status, 201);
    authorId = author.data.Id;
    cleanup.authors.push(authorId);

    const updAuthor = await request(`/api/authors/${authorId}`, {
      method: 'PUT',
      token: adminToken,
      body: { Name: `Author_Updated_${suffix}` },
    });
    assert.equal(updAuthor.status, 200);
    assert.equal(updAuthor.data.Name, `Author_Updated_${suffix}`);

    const pub = await request('/api/publishers', {
      method: 'POST',
      token: adminToken,
      body: { Name: `Publisher_${suffix}` },
    });
    assert.equal(pub.status, 201);
    publisherId = pub.data.Id;
    cleanup.publishers.push(publisherId);

    const cat = await request('/api/categories', {
      method: 'POST',
      token: adminToken,
      body: { Name: `Category_${suffix}` },
    });
    assert.equal(cat.status, 201);
    categoryId = cat.data.Id;
    cleanup.categories.push(categoryId);

    const badVoucher = await request('/api/vouchers', {
      method: 'POST',
      token: adminToken,
      body: {
        Code: `BAD${shortSuffix}`,
        DiscountType: 'PERCENT',
        DiscountValue: 120,
        StartDate: '2026-01-01T00:00:00Z',
        EndDate: '2026-12-31T23:59:59Z',
        UsageLimit: 10,
      },
    });
    assert.equal(badVoucher.status, 400);

    const voucher = await request('/api/vouchers', {
      method: 'POST',
      token: adminToken,
      body: {
        Code: `V${shortSuffix}`,
        DiscountType: 'PERCENT',
        DiscountValue: 15,
        StartDate: '2026-01-01T00:00:00Z',
        EndDate: '2026-12-31T23:59:59Z',
        UsageLimit: 25,
      },
    });
    assert.equal(voucher.status, 201);
    cleanup.vouchers.push(voucher.data.Id);

    // Ensure GET /api/publishers returns the publisher, not an author
    const getPub = await request(`/api/publishers/${publisherId}`);
    assert.equal(getPub.status, 200);
    assert.equal(getPub.data.Name, `Publisher_${suffix}`);
    assert.equal(getPub.data.Bio, undefined);
  });

  it('handles book CRUD, duplicate ISBN 409, FK errors, and multi-criteria filtering', async () => {
    const isbn = `ISBN-${shortSuffix}`;
    const created = await request('/api/books', {
      method: 'POST',
      token: adminToken,
      body: {
        title: `Test Book ${suffix}`,
        isbn,
        publishYear: 2025,
        price: 150000,
        stock: 8,
        authorId,
        publisherId,
        categoryId,
      },
    });
    assert.equal(created.status, 201);
    bookId = created.data.Id;
    cleanup.books.push(bookId);

    const dupIsbn = await request('/api/books', {
      method: 'POST',
      token: adminToken,
      body: {
        Title: 'Duplicate ISBN',
        ISBN: isbn,
        PublishYear: 2025,
        Price: 100000,
        AuthorId: authorId,
        PublisherId: publisherId,
        CategoryId: categoryId,
      },
    });
    assert.equal(dupIsbn.status, 409);

    const filtered = await request(
      `/api/books?search=${encodeURIComponent(isbn)}&authorId=${authorId}&categoryId=${categoryId}&publisherId=${publisherId}&minPrice=100000&maxPrice=200000&minRating=0&sortBy=price_asc&page=1&limit=10`
    );
    assert.equal(filtered.status, 200);
    assert.equal(filtered.data.total, 1);
    assert.equal(filtered.data.books[0].Id, bookId);

    const fkBlockAuthor = await request(`/api/authors/${authorId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(fkBlockAuthor.status, 409);

    const delBook = await request(`/api/books/${bookId}`, {
      method: 'DELETE',
      token: adminToken,
    });
    assert.equal(delBook.status, 200);
    cleanup.books = cleanup.books.filter((id) => id !== bookId);
  });
});
