const User = require('../models/User');
const { Product } = require('../models/Product');
const { Rental } = require('../models/Rental');
const Review = require('../models/Review');

/**
 * Get high-level platform analytics for the admin dashboard.
 * GET /api/admin/stats
 */
async function getAdminStats(_req, res, next) {
  try {
    const [totalUsers, totalProducts, totalRentals, totalReviews, statusBreakdown, categoryBreakdown] =
      await Promise.all([
        User.countDocuments(),
        Product.countDocuments(),
        Rental.countDocuments(),
        Review.countDocuments(),
        Rental.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
        Product.aggregate([{ $group: { _id: '$category', count: { $sum: 1 } } }, { $sort: { count: -1 } }]),
      ]);

    const rentalsByStatus = {};
    for (const item of statusBreakdown) {
      rentalsByStatus[item._id] = item.count;
    }

    res.json({
      stats: {
        totalUsers,
        totalProducts,
        totalRentals,
        totalReviews,
        rentalsByStatus,
        categoryBreakdown,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * List all users for admin moderation.
 * GET /api/admin/users
 */
async function getAllUsers(_req, res, next) {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ users: users.map((u) => u.toSafeObject()) });
  } catch (err) {
    next(err);
  }
}

/**
 * Update a user's active status or role.
 * PATCH /api/admin/users/:id
 */
async function updateUserByAdmin(req, res, next) {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
      return res.status(400).json({ message: 'You cannot suspend your own admin account.' });
    }

    if (typeof req.body.isActive === 'boolean') {
      user.isActive = req.body.isActive;
    }
    if (req.body.role && ['user', 'admin'].includes(req.body.role)) {
      user.role = req.body.role;
    }

    await user.save();
    res.json({ user: user.toSafeObject() });
  } catch (err) {
    next(err);
  }
}

/**
 * List all products (including unapproved/hidden) for admin review.
 * GET /api/admin/products
 */
async function getAllProductsAdmin(_req, res, next) {
  try {
    const products = await Product.find()
      .populate('owner', 'name email department')
      .sort({ createdAt: -1 });
    res.json({ products });
  } catch (err) {
    next(err);
  }
}

/**
 * Moderate product approval or availability.
 * PATCH /api/admin/products/:id/moderate
 */

async function moderateProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: 'Product not found.',
      });
    }

    const isDemo =
      product.isDemo === true ||
      /^\[DEMO\]/i.test(product.title || '');

    // Prevent admins from enabling demo rentals
    if (isDemo && req.body.isAvailable === true) {
      return res.status(400).json({
        message: 'Demo products cannot be made available for rental.',
      });
    }

    if (typeof req.body.isApproved === 'boolean') {
      product.isApproved = req.body.isApproved;
    }

    if (isDemo) {
      product.isAvailable = false;
    } else if (typeof req.body.isAvailable === 'boolean') {
      product.isAvailable = req.body.isAvailable;
    }

    await product.save();

    const populated = await product.populate(
      'owner',
      'name email department'
    );

    res.json({ product: populated });
  } catch (err) {
    next(err);
  }
}


/**
 * List all rentals across campus.
 * GET /api/admin/rentals
 */
async function getAllRentalsAdmin(_req, res, next) {
  try {
    const rentals = await Rental.find()
      .populate('product', 'title category dailyRate')
      .populate('renter', 'name email studentId')
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });
    res.json({ rentals });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAdminStats,
  getAllUsers,
  updateUserByAdmin,
  getAllProductsAdmin,
  moderateProduct,
  getAllRentalsAdmin,
};
