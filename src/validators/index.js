const { validationResult, body, param, query } = require('express-validator');
const { RECORD_TYPES, ROLES, USER_STATUS } = require('../config/constants');

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: 'Validation failed',
      errors: errors.array().map((e) => ({
        field: e.path,
        message: e.msg,
        value: e.value,
      })),
    });
  }
  next();
};

const registerValidator = [
  body('firstName')
    .trim()
    .notEmpty().withMessage('First name is required')
    .isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters')
    .matches(/^[a-zA-Z\s'-]+$/).withMessage('First name can only contain letters, spaces, hyphens, and apostrophes'),

  body('lastName')
    .trim()
    .notEmpty().withMessage('Last name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters')
    .matches(/^[a-zA-Z\s'-]+$/).withMessage('Last name can only contain letters, spaces, hyphens, and apostrophes'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required')
    .isLength({ min: 5 }).withMessage('Password must be at least 5 characters'),
   

  body('role')
    .optional()
    .isIn(Object.values(ROLES)).withMessage(`Role must be one of: ${Object.values(ROLES).join(', ')}`),

  validate,
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required')
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required'),

  validate,
];

const changePasswordValidator = [
  body('currentPassword')
    .notEmpty().withMessage('Current password is required'),

  body('newPassword')
    .notEmpty().withMessage('New password is required')
    .isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/).withMessage(
      'New password must contain at least one uppercase letter, one lowercase letter, and one number'
    ),

  validate,
];

const updateUserValidator = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('First name must be 2-50 characters'),

  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Last name must be 2-50 characters'),

  body('email')
    .optional()
    .trim()
    .isEmail().withMessage('Please provide a valid email address')
    .normalizeEmail(),

  body('role')
    .optional()
    .isIn(Object.values(ROLES)).withMessage(`Role must be one of: ${Object.values(ROLES).join(', ')}`),

  body('status')
    .optional()
    .isIn(Object.values(USER_STATUS)).withMessage(`Status must be one of: ${Object.values(USER_STATUS).join(', ')}`),

  validate,
];

const createRecordValidator = [
  body('amount')
    .notEmpty().withMessage('Amount is required')
    .isFloat({ min: 0.01 }).withMessage('Amount must be a positive number greater than 0'),

  body('type')
    .notEmpty().withMessage('Record type is required')
    .isIn(Object.values(RECORD_TYPES)).withMessage(`Type must be one of: ${Object.values(RECORD_TYPES).join(', ')}`),

  body('category')
    .notEmpty().withMessage('Category is required')
    .isString().withMessage('Category must be a string'),

  body('date')
    .notEmpty().withMessage('Date is required')
    .isISO8601().withMessage('Date must be a valid ISO 8601 date (e.g., 2024-01-15)'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),

  body('currency')
    .optional()
    .isLength({ min: 3, max: 3 }).withMessage('Currency must be a 3-character code (e.g., USD)'),

  body('isRecurring')
    .optional()
    .isBoolean().withMessage('isRecurring must be a boolean'),

  body('recurringFrequency')
    .optional()
    .isIn(['daily', 'weekly', 'monthly', 'yearly']).withMessage('Invalid recurring frequency'),

  validate,
];

const updateRecordValidator = [
  body('amount')
    .optional()
    .isFloat({ min: 0.01 }).withMessage('Amount must be a positive number greater than 0'),

  body('type')
    .optional()
    .isIn(Object.values(RECORD_TYPES)).withMessage(`Type must be one of: ${Object.values(RECORD_TYPES).join(', ')}`),

  body('category')
    .optional()
    .isString().withMessage('Category must be a string'),

  body('date')
    .optional()
    .isISO8601().withMessage('Date must be a valid ISO 8601 date'),

  body('description')
    .optional()
    .trim()
    .isLength({ max: 500 }).withMessage('Description cannot exceed 500 characters'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 1000 }).withMessage('Notes cannot exceed 1000 characters'),

  validate,
];

const mongoIdValidator = (paramName = 'id') => [
  param(paramName)
    .isMongoId().withMessage(`Invalid ${paramName} format`),
  validate,
];

const recordQueryValidator = [
  query('type')
    .optional()
    .isIn(Object.values(RECORD_TYPES)).withMessage('Invalid type filter'),

  query('startDate')
    .optional()
    .isISO8601().withMessage('startDate must be a valid date'),

  query('endDate')
    .optional()
    .isISO8601().withMessage('endDate must be a valid date'),

  query('page')
    .optional()
    .isInt({ min: 1 }).withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 }).withMessage('Limit must be between 1 and 100'),

  query('minAmount')
    .optional()
    .isFloat({ min: 0 }).withMessage('minAmount must be a non-negative number'),

  query('maxAmount')
    .optional()
    .isFloat({ min: 0 }).withMessage('maxAmount must be a non-negative number'),

  validate,
];

module.exports = {
  validate,
  registerValidator,
  loginValidator,
  changePasswordValidator,
  updateUserValidator,
  createRecordValidator,
  updateRecordValidator,
  mongoIdValidator,
  recordQueryValidator,
};