const express = require('express');
const router = express.Router();
const { getReviewsByBook, createReview } = require('../controllers/reviewController');
const { authMiddleware } = require('../middlewares/auth');

router.get('/book/:bookId', getReviewsByBook);
router.post('/', authMiddleware, createReview);

module.exports = router;
