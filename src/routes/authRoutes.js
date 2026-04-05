const express = require('express');
const router = express.Router();
const {
  register,
  login,
  refreshToken,
  changePassword,
  getMe,
  logout,
} = require('../controllers/authController');

const { authenticate, optionalAuth } = require('../middleware/authenticate');

const {
  registerValidator,
  loginValidator,
  changePasswordValidator,
} = require('../validators');

// ─── Public Routes ────────────────────────────────────────────────────────────

router.post('/register', optionalAuth, registerValidator, register);
router.post('/login', loginValidator, login);
router.post('/refresh-token', refreshToken);

// ─── Protected Routes ─────────────────────────────────────────────────────────

router.get('/me', authenticate, getMe);
router.post('/change-password', authenticate, changePasswordValidator, changePassword);
router.post('/logout', authenticate, logout);

module.exports = router;