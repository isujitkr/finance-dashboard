const mongoose = require('mongoose');
const { RECORD_TYPES, ALL_CATEGORIES } = require('../config/constants');

const financialRecordSchema = new mongoose.Schema(
  {
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      validate: {
        validator: (v) => Number.isFinite(v) && v > 0,
        message: 'Amount must be a positive finite number',
      },
    },
    type: {
      type: String,
      required: [true, 'Record type is required'],
      enum: {
        values: Object.values(RECORD_TYPES),
        message: `Type must be one of: ${Object.values(RECORD_TYPES).join(', ')}`,
      },
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ALL_CATEGORIES,
        message: `Category must be one of: ${ALL_CATEGORIES.join(', ')}`,
      },
    },
    date: {
      type: Date,
      required: [true, 'Date is required'],
      validate: {
        validator: (v) => v instanceof Date && !isNaN(v),
        message: 'Please provide a valid date',
      },
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    isRecurring: {
      type: Boolean,
      default: false,
    },
    recurringFrequency: {
      type: String,
      enum: ['daily', 'weekly', 'monthly', 'yearly', null],
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Creator reference is required'],
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      select: false,
    },
    deletedAt: {
      type: Date,
      default: null,
      select: false,
    },
    deletedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);
financialRecordSchema.pre('save', function () {
  const { CATEGORIES } = require('../config/constants');
  const validCategories =
    this.type === 'income' ? CATEGORIES.INCOME : CATEGORIES.EXPENSE;

  if (!validCategories.includes(this.category)) {
    const error = new Error(
      `Category "${this.category}" is not valid for type "${this.type}". ` +
      `Valid categories for ${this.type}: ${validCategories.join(', ')}`
    );
    error.name = 'ValidationError';
    throw error;
  }
});

const FinancialRecord = mongoose.model('FinancialRecord', financialRecordSchema);

module.exports = FinancialRecord;