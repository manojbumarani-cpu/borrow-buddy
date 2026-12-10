const mongoose = require('mongoose');

const RENTAL_STATUSES = [
  'pending',
  'approved',
  'active',
  'returned',
  'rejected',
  'cancelled',
];

const rentalSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    renter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Start date is required'],
    },
    endDate: {
      type: Date,
      required: [true, 'End date is required'],
    },
    totalDays: {
      type: Number,
      required: true,
      min: 1,
    },
    estimatedTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    pickupLocation: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      enum: RENTAL_STATUSES,
      default: 'pending',
    },
    rejectionReason: {
      type: String,
      trim: true,
      default: '',
    },
    returnConditionNotes: {
      type: String,
      trim: true,
      default: '',
    },
    approvedAt: Date,
    pickedUpAt: Date,
    returnedAt: Date,
  },
  { timestamps: true }
);

rentalSchema.index({ product: 1, status: 1, startDate: 1, endDate: 1 });

module.exports = {
  Rental: mongoose.model('Rental', rentalSchema),
  RENTAL_STATUSES,
};
