const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes Giai đoạn 2
const authRoutes = require('./routes/authRoutes');
const bookRoutes = require('./routes/bookRoutes');
const genericRoutes = require('./routes/genericRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const { authMiddleware } = require('./middlewares/auth');
const { previewVoucher } = require('./controllers/orderController');
const { notFoundHandler, errorHandler } = require('./middlewares/errorHandler');

app.use('/api/auth', authRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/authors', genericRoutes('authors'));
app.use('/api/publishers', genericRoutes('publishers'));
app.use('/api/categories', genericRoutes('categories'));
app.post('/api/vouchers/preview', authMiddleware, previewVoucher);
app.use('/api/vouchers', genericRoutes('vouchers', { protectRead: true }));
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/upload', uploadRoutes);

app.get('/', (req, res) => {
  res.send('HiHiBookstore API is running...');
});

// Middleware xử lý 404 và lỗi tập trung
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
