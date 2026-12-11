const { Product, PRODUCT_CATEGORIES, PRODUCT_CONDITIONS } = require('../models/Product');
const Review = require('../models/Review');
const cloudinary = require('../config/cloudinary');
function isDemoProduct(product) {
  return product.isDemo === true ||
    /^\[DEMO\]/i.test(product.title || '');
}

const SORT_MAP = {
  newest: { createdAt: -1 },
  rating: { averageRating: -1, reviewCount: -1 },
  price_asc: { dailyRate: 1, createdAt: -1 },
  price_desc: { dailyRate: -1, createdAt: -1 },
  popular: { rentalCount: -1, averageRating: -1 },
};

/**
 * Build a clean image path from either an uploaded file or request body.
 */
async function resolveImageUrl(req) {
  if (req.file) {
    if (req.file.buffer) {
      const result = await new Promise((resolve, reject) => {
        const stream = cloudinary.uploader.upload_stream(
          {
            folder: 'borrowbuddy/products',
            resource_type: 'image',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp', 'gif'],
          },
          (error, result) => {
            if (error) return reject(error);
            resolve(result);
          }
        );

        stream.end(req.file.buffer);
      });

      return result.secure_url;
    }

    return `/uploads/${req.file.filename}`;
  }

  if (typeof req.body.imageUrl === 'string' && req.body.imageUrl.trim()) {
    return req.body.imageUrl.trim();
  }

  return undefined;
}

/**
 * List marketplace products with search, filters, and sorting.
 * GET /api/products
 */
async function getProducts(req, res, next) {
  try {
    const {
      q,
      category,
      condition,
      maxPrice,
      freeOnly,
      availableOnly,
      sort = 'newest',
      page = 1,
      limit = 24,
    } = req.query;

    const filter = { isApproved: true };
    if (sort === 'popular' || availableOnly === 'true') {
  filter.isDemo = { $ne: true };
  filter.title = { $not: /^\[DEMO\]/i };
}

    if (q && q.trim()) {
      const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { campusLocation: regex }];
    }
    if (category && category !== 'All') {
      filter.category = category;
    }
    if (condition && condition !== 'All') {
      filter.condition = condition;
    }
    if (freeOnly === 'true') {
      filter.dailyRate = 0;
    } else if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
      filter.dailyRate = { $lte: Number(maxPrice) };
    }
    if (availableOnly === 'true') {
      filter.isAvailable = true;
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 24));
    const sortQuery = SORT_MAP[sort] || SORT_MAP.newest;

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('owner', 'name department campusLocation avatarColor')
        .sort(sortQuery)
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
      categories: PRODUCT_CATEGORIES,
      conditions: PRODUCT_CONDITIONS,
    });
  } catch (err) {
    next(err);
  }
}

/**
 * Get products listed by the authenticated user.
 * GET /api/products/my/listings
 */
async function getMyListings(req, res, next) {
  try {
    const products = await Product.find({ owner: req.user._id }).sort({ createdAt: -1 });
    res.json({ products });
  } catch (err) {
    next(err);
  }
}

/**
 * Get single product details along with recent reviews.
 * GET /api/products/:id
 */
async function getProductById(req, res, next) {
  try {
    const product = await Product.findById(req.params.id).populate(
      'owner',
      'name email department campusLocation phone studentId avatarColor'
    );
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const reviews = await Review.find({ product: product._id })
      .populate('reviewer', 'name department avatarColor')
      .sort({ createdAt: -1 });

    res.json({ product, reviews });
  } catch (err) {
    next(err);
  }
}

/**
 * Create a new product listing (with optional uploaded image).
 * POST /api/products
 */
async function createProduct(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      condition,
      dailyRate,
      depositAmount,
      campusLocation,
      isAvailable,
    } = req.body;

   const imageUrl = (await resolveImageUrl(req)) || '';
   if (/^\[DEMO\]/i.test(String(title || '').trim())) {
  return res.status(400).json({
    message: 'The [DEMO] prefix is reserved for demonstration products.',
  });
}

    const product = await Product.create({
      title,
      description,
      category,
      condition: condition || 'Good',
      dailyRate: Number(dailyRate) || 0,
      depositAmount: Number(depositAmount) || 0,
      campusLocation: campusLocation || req.user.campusLocation || 'Main Campus',
      imageUrl,
      owner: req.user._id,
      isAvailable: isAvailable === undefined ? true : isAvailable === 'true' || isAvailable === true,
    });

    const populated = await product.populate('owner', 'name department campusLocation avatarColor');
    res.status(201).json({ product: populated });
  } catch (err) {
    next(err);
  }
}

/**
 * Update a product listing (owner or admin only).
 * PUT /api/products/:id
 */
async function updateProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const isOwner = product.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only edit your own listings.' });
    }

    const editableFields = ['title', 'description', 'category', 'condition', 'campusLocation'];
    if (
  !isDemoProduct(product) &&
  req.body.title !== undefined &&
  /^\[DEMO\]/i.test(String(req.body.title).trim())
) {
  return res.status(400).json({
    message: 'The [DEMO] prefix is reserved for demonstration products.',
  });
}
    if (isDemoProduct(product)) {
  if (
    req.body.isAvailable === true ||
    req.body.isAvailable === 'true'
  ) {
    return res.status(400).json({
      message: 'Demo products cannot be made available for rental.',
    });
  }

  if (
    req.body.title !== undefined &&
    req.body.title !== product.title
  ) {
    return res.status(400).json({
      message: 'Demo product titles cannot be changed.',
    });
  }

  product.isAvailable = false;
}
    for (const field of editableFields) {
      if (req.body[field] !== undefined) {
        product[field] = req.body[field];
      }
    }

    if (req.body.dailyRate !== undefined) {
      product.dailyRate = Math.max(0, Number(req.body.dailyRate) || 0);
    }
    if (req.body.depositAmount !== undefined) {
      product.depositAmount = Math.max(0, Number(req.body.depositAmount) || 0);
    }
    if (req.body.isAvailable !== undefined) {
      product.isAvailable = req.body.isAvailable === true || req.body.isAvailable === 'true';
    }

    const newImage = await resolveImageUrl(req);
    if (newImage !== undefined) {
      product.imageUrl = newImage;
    }

    await product.save();
    const populated = await product.populate('owner', 'name department campusLocation avatarColor');
    res.json({ product: populated });
  } catch (err) {
    next(err);
  }
}

/**
 * Delete a product listing (owner or admin only).
 * DELETE /api/products/:id
 */
async function deleteProduct(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }

    const isOwner = product.owner.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You can only delete your own listings.' });
    }

    await Review.deleteMany({ product: product._id });
    await product.deleteOne();
    res.json({ message: 'Product deleted successfully.' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getProducts,
  getMyListings,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
