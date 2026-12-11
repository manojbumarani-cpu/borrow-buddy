
const { Rental } = require('../models/Rental');
const { Product } = require('../models/Product');

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Identify demonstration products.
 */
function isDemoProduct(product) {
  return (
    product.isDemo === true ||
    /^\[DEMO\]/i.test(product.title || '')
  );
}

/**
 * Calculate inclusive rental days.
 */
function calculateTotalDays(start, end) {
  const startUTC = Date.UTC(
    start.getUTCFullYear(),
    start.getUTCMonth(),
    start.getUTCDate()
  );

  const endUTC = Date.UTC(
    end.getUTCFullYear(),
    end.getUTCMonth(),
    end.getUTCDate()
  );

  return Math.floor((endUTC - startUTC) / MS_PER_DAY) + 1;
}

const VALID_TRANSITIONS = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['active', 'cancelled', 'rejected'],
  active: ['returned'],
  returned: [],
  rejected: [],
  cancelled: [],
};

/**
 * Create a new campus rental booking request.
 * POST /api/rentals
 */
async function createRental(req, res, next) {
  try {
    const {
      productId,
      startDate,
      endDate,
      pickupLocation,
      notes,
    } = req.body;

    if (!productId || !startDate || !endDate) {
      return res.status(400).json({
        message: 'Product, start date, and end date are required.',
      });
    }

    const product = await Product.findById(productId);

    if (!product || !product.isApproved) {
      return res.status(404).json({
        message: 'Product not found or unavailable.',
      });
    }

    // Prevent demo product rentals
    if (isDemoProduct(product)) {
      return res.status(400).json({
        message: 'This is a demonstration product and cannot be rented.',
      });
    }

    if (!product.isAvailable) {
      return res.status(400).json({
        message: 'This item is currently marked unavailable by its owner.',
      });
    }

    if (product.owner.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: 'You cannot book your own listing.',
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime())
    ) {
      return res.status(400).json({
        message: 'Invalid start or end date.',
      });
    }

    if (end < start) {
      return res.status(400).json({
        message: 'End date must be on or after the start date.',
      });
    }

    // Prevent overlapping approved or active rentals
    const conflict = await Rental.findOne({
      product: product._id,
      status: { $in: ['approved', 'active'] },
      startDate: { $lte: end },
      endDate: { $gte: start },
    });

    if (conflict) {
      return res.status(409).json({
        message:
          'This item is already reserved for some or all of the selected dates.',
      });
    }

    const totalDays = calculateTotalDays(start, end);

    const estimatedTotal = Number(
      (totalDays * product.dailyRate).toFixed(2)
    );

    const rental = await Rental.create({
      product: product._id,
      renter: req.user._id,
      owner: product.owner,
      startDate: start,
      endDate: end,
      totalDays,
      estimatedTotal,
      pickupLocation: pickupLocation || product.campusLocation,
      notes: notes || '',
      status: 'pending',
    });

    const populated = await Rental.findById(rental._id)
      .populate(
        'product',
        'title imageUrl dailyRate campusLocation category'
      )
      .populate(
        'owner',
        'name email phone campusLocation department'
      )
      .populate(
        'renter',
        'name email phone campusLocation department'
      );

    res.status(201).json({ rental: populated });
  } catch (err) {
    next(err);
  }
}

/**
 * Get rentals requested by the logged-in borrower.
 * GET /api/rentals/my-bookings
 */
async function getMyBookings(req, res, next) {
  try {
    const rentals = await Rental.find({
      renter: req.user._id,
    })
      .populate(
        'product',
        'title imageUrl dailyRate campusLocation category'
      )
      .populate(
        'owner',
        'name email phone campusLocation department'
      )
      .sort({ createdAt: -1 });

    res.json({ rentals });
  } catch (err) {
    next(err);
  }
}

/**
 * Get incoming rental requests for the logged-in owner.
 * GET /api/rentals/owner-requests
 */
async function getOwnerRequests(req, res, next) {
  try {
    const rentals = await Rental.find({
      owner: req.user._id,
    })
      .populate(
        'product',
        'title imageUrl dailyRate campusLocation category isAvailable'
      )
      .populate(
        'renter',
        'name email phone studentId campusLocation department'
      )
      .sort({ createdAt: -1 });

    res.json({ rentals });
  } catch (err) {
    next(err);
  }
}

/**
 * Update rental lifecycle status.
 * PATCH /api/rentals/:id/status
 */
async function updateRentalStatus(req, res, next) {
  try {
    const {
      status,
      rejectionReason,
      returnConditionNotes,
    } = req.body;

    const rental = await Rental.findById(req.params.id);

    if (!rental) {
      return res.status(404).json({
        message: 'Rental booking not found.',
      });
    }

    const userId = req.user._id.toString();
    const isOwner = rental.owner.toString() === userId;
    const isRenter = rental.renter.toString() === userId;
    const isAdmin = req.user.role === 'admin';

    // Authorization check
    if (!isOwner && !isRenter && !isAdmin) {
      return res.status(403).json({
        message: 'Not authorized to update this rental.',
      });
    }

    // Validate rental status transition
    const allowedNext = VALID_TRANSITIONS[rental.status] || [];

    if (!allowedNext.includes(status)) {
      return res.status(400).json({
        message: `Cannot transition rental from "${rental.status}" to "${status}".`,
      });
    }

    // Role checks per action
    if (status === 'cancelled') {
      if (!isRenter && !isAdmin) {
        return res.status(403).json({
          message: 'Only the borrower can cancel this request.',
        });
      }
    } else if (
      ['approved', 'rejected', 'active', 'returned'].includes(status)
    ) {
      if (!isOwner && !isAdmin) {
        return res.status(403).json({
          message: 'Only the item owner or admin can perform this action.',
        });
      }
    }

    // Protect demo products during rental status updates
    if (['approved', 'active', 'returned'].includes(status)) {
      const product = await Product.findById(rental.product);

      if (!product) {
        return res.status(404).json({
          message: 'Product not found.',
        });
      }

      if (isDemoProduct(product)) {
        return res.status(400).json({
          message:
            'Demo products cannot participate in rental transactions.',
        });
      }
    }

    // Handle rental approval
    if (status === 'approved') {
      const conflict = await Rental.findOne({
        _id: { $ne: rental._id },
        product: rental.product,
        status: { $in: ['approved', 'active'] },
        startDate: { $lte: rental.endDate },
        endDate: { $gte: rental.startDate },
      });

      if (conflict) {
        return res.status(409).json({
          message:
            'Another approved or active booking overlaps these dates.',
        });
      }

      rental.approvedAt = new Date();

    // Handle rental rejection
    } else if (status === 'rejected') {
      rental.rejectionReason =
        rejectionReason || 'Declined by owner';

    // Handle product pickup
    } else if (status === 'active') {
      rental.pickedUpAt = new Date();

      await Product.findByIdAndUpdate(rental.product, {
        isAvailable: false,
      });

    // Handle product return
    } else if (status === 'returned') {
      rental.returnedAt = new Date();

      rental.returnConditionNotes =
        returnConditionNotes || 'Returned in good condition';

      await Product.findByIdAndUpdate(rental.product, {
        isAvailable: true,
        $inc: { rentalCount: 1 },
      });
    }

    rental.status = status;

    await rental.save();

    const updated = await Rental.findById(rental._id)
      .populate(
        'product',
        'title imageUrl dailyRate campusLocation category isAvailable'
      )
      .populate(
        'owner',
        'name email phone campusLocation department'
      )
      .populate(
        'renter',
        'name email phone studentId campusLocation department'
      );

    res.json({ rental: updated });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  createRental,
  getMyBookings,
  getOwnerRequests,
  updateRentalStatus,
};
