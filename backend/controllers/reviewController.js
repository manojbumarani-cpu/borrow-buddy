const Review = require('../models/Review');
const { Product } = require('../models/Product');

/**
 * Recompute averageRating and reviewCount on a product.
 */
async function syncProductRating(productId) {
  const stats = await Review.aggregate([
    { $match: { product: productId } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const averageRating = stats.length ? Number(stats[0].avgRating.toFixed(1)) : 0;
  const reviewCount = stats.length ? stats[0].count : 0;

  await Product.findByIdAndUpdate(productId, { averageRating, reviewCount });
}

/**
 * Get all reviews for a product.
 * GET /api/reviews/product/:productId
 */
async function getProductReviews(req, res, next) {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('reviewer', 'name department avatarColor')
      .sort({ createdAt: -1 });
    res.json({ reviews });
  } catch (err) {
    next(err);
  }
}

/**
 * Create or update a review for a product.
 * POST /api/reviews/product/:productId
 */
async function upsertReview(req, res, next) {
  try {
    const { rating, comment } = req.body;
    const product = await Product.findById(req.params.productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    const isDemo =
  product.isDemo === true ||
  /^\[DEMO\]/i.test(product.title || '');

if (isDemo) {
  return res.status(400).json({
    message: 'Reviews are not allowed for demonstration products.',
  });
}

    if (product.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot review your own listing.' });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: 'Rating must be between 1 and 5.' });
    }

    const review = await Review.findOneAndUpdate(
      { product: product._id, reviewer: req.user._id },
      { rating: numericRating, comment },
     {
  returnDocument: 'after',
  upsert: true,
  runValidators: true,
  setDefaultsOnInsert: true
}
    ).populate('reviewer', 'name department avatarColor');

    await syncProductRating(product._id);
    const updatedProduct = await Product.findById(product._id).select('averageRating reviewCount');

    res.status(201).json({
      review,
      averageRating: updatedProduct.averageRating,
      reviewCount: updatedProduct.reviewCount,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Delete a review (author or admin).
 * DELETE /api/reviews/:id
 */
async function deleteReview(req, res, next) {
  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    const isAuthor = review.reviewer.toString() === req.user._id.toString();
    if (!isAuthor && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own review.' });
    }

    const productId = review.product;
    await review.deleteOne();
    await syncProductRating(productId);

    res.json({ message: 'Review deleted.' });
  } catch (err) {
    next(err);
  }
}

module.exports = { getProductReviews, upsertReview, deleteReview, syncProductRating };
