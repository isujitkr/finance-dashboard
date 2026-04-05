const authService = require('../services/authService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess, sendCreated } = require('../utils/apiResponse');
const { ROLE_PERMISSIONS } = require('../config/constants');

const register = catchAsync(async (req, res) => {
  const creatorRole = req.user ? req.user.role : null;
  
  const result = await authService.register(req.body, creatorRole);

  sendCreated(res, result, 'Account created successfully.');
});

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  const result = await authService.login(normalizedEmail, password, res);

  sendSuccess(res, result, 'Login successful.');
});

const refreshToken = catchAsync(async (req, res) => {
 
  const result = await authService.refreshToken(req, res);

  sendSuccess(res, result, 'Token refreshed successfully.');
});

const logout = catchAsync(async (req, res) => {
  await authService.logout(res);

  sendSuccess(res, null, 'Logged out successfully.');
});

const getMe = catchAsync(async (req, res) => {
  const user = await authService.getProfile(req.user._id);

  sendSuccess(res, {
    user,
    permissions: ROLE_PERMISSIONS[user.role] || [],
  }, 'Profile retrieved successfully.');
});

const changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const result = await authService.changePassword(req.user._id, currentPassword, newPassword);

  await authService.logout(res);

  sendSuccess(res, null, result.message + ' Please log in again with your new password.');
});

module.exports = { register, login, refreshToken, logout, getMe, changePassword };