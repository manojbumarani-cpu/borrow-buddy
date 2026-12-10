const express = require('express');
const {
  getProductReviews,
  upsertReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/product/:productId', getProductReviews);
router.post('/product/:productId', protect, upsertReview);
router.delete('/:id', protect, deleteReview);

module.exports = router;
