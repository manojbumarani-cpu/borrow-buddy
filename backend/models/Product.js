const mongoose = require('mongoose');

const PRODUCT_CATEGORIES = [
  'Electronics',
  'Books & Notes',
  'Lab & Engineering',
  'Sports & Fitness',
  'Musical Instruments',
  'Photography',
  'Dorm & Daily Needs',
  'Other',
];

const PRODUCT_CONDITIONS = ['Like New', 'Good', 'Fair'];

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Product title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [1500, 'Description cannot exceed 1500 characters'],
    },
    category: {
      type: String,
      enum: PRODUCT_CATEGORIES,
      required: [true, 'Category is required'],
    },
    condition: {
      type: String,
      enum: PRODUCT_CONDITIONS,
      default: 'Good',
    },
    dailyRate: {
      type: Number,
      required: [true, 'Daily rate is required (use 0 for free sharing)'],
      min: [0, 'Daily rate cannot be negative'],
      default: 0,
    },
    depositAmount: {
      type: Number,
      min: [0, 'Deposit amount cannot be negative'],
      default: 0,
    },
    campusLocation: {
      type: String,
      required: [true, 'Pickup campus location is required'],
      trim: true,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isDemo: {
  type: Boolean,
  default: false,
  immutable: true,
},
isAvailable: {
  type: Boolean,
  default: true,
},
    isApproved: {
      type: Boolean,
      default: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    rentalCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

productSchema.index({ title: 'text', description: 'text', campusLocation: 'text' });

module.exports = {
  Product: mongoose.model('Product', productSchema),
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
};
