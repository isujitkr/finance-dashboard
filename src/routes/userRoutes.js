const express = require('express');
const router = express.Router();

const {
  getAllUsers,
  getUserStats,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus,
  assignRole,
} = require('../controllers/userController');

const { authenticate } = require('../middleware/authenticate');
const { adminOnly, anyRole } = require('../middleware/authorize');
const { updateUserValidator, mongoIdValidator, registerValidator } = require('../validators/index');
const { body } = require('express-validator');
const { validate } = require('../validators/index');
const { ROLES, USER_STATUS } = require('../config/constants');

// All user routes require authentication
router.use(authenticate);

// ─── Admin Only Routes ────────────────────────────────────────────────────────

router.get('/stats', adminOnly, getUserStats);
router.get('/', adminOnly, getAllUsers);
router.post('/', adminOnly, registerValidator, createUser);

// ─── Admin or Self Routes ─────────────────────────────────────────────────────

router.get('/:id', mongoIdValidator('id'), anyRole, getUserById);

router.patch('/:id', mongoIdValidator('id'), updateUserValidator, anyRole, updateUser);

// ─── Admin Only - User Management ─────────────────────────────────────────────

router.delete('/:id', mongoIdValidator('id'), adminOnly, deleteUser);

router.patch(
  '/:id/status',
  mongoIdValidator('id'),
  adminOnly,
  [
    body('status')
      .notEmpty().withMessage('Status is required')
      .isIn(Object.values(USER_STATUS)).withMessage(`Status must be one of: ${Object.values(USER_STATUS).join(', ')}`),
    validate,
  ],
  updateUserStatus
);

router.patch(
  '/:id/role',
  mongoIdValidator('id'),
  adminOnly,
  [
    body('role')
      .notEmpty().withMessage('Role is required')
      .isIn(Object.values(ROLES)).withMessage(`Role must be one of: ${Object.values(ROLES).join(', ')}`),
    validate,
  ],
  assignRole
);

module.exports = router;