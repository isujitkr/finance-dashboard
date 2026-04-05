const userService = require('../services/userService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess, sendCreated, sendPaginated } = require('../utils/apiResponse');

const getAllUsers = catchAsync(async (req, res) => {
  const { page, limit, role, status, search } = req.query;

  const result = await userService.getAllUsers({
    page: parseInt(page) || 1,
    limit: Math.min(parseInt(limit) || 20, 100),
    role,
    status,
    search,
  });

  sendPaginated(res, result.users, {
    total: result.total,
    page: result.page,
    limit: result.limit,
  }, 'Users retrieved successfully.');
});

const getUserStats = catchAsync(async (req, res) => {
  const stats = await userService.getUserStats();
  sendSuccess(res, stats, 'User statistics retrieved successfully.');
});

const getUserById = catchAsync(async (req, res) => {
  const { id } = req.params;
  const requestingUser = req.user;

  // Non-admins can only view their own profile
  const { ROLES } = require('../config/constants');
  if (requestingUser.role !== ROLES.ADMIN && requestingUser._id.toString() !== id) {
    return res.status(403).json({
      success: false,
      message: 'You can only view your own profile.',
    });
  }

  const user = await userService.getUserById(id);
  sendSuccess(res, user, 'User retrieved successfully.');
});

const createUser = catchAsync(async (req, res) => {
  const user = await userService.createUser(req.body, req.user._id);
  sendCreated(res, user, 'User created successfully.');
});

const updateUser = catchAsync(async (req, res) => {
  const { id } = req.params;
  const user = await userService.updateUser(id, req.body, req.user);
  sendSuccess(res, user, 'User updated successfully.');
});

const deleteUser = catchAsync(async (req, res) => {
  const { id } = req.params;
  const result = await userService.deleteUser(id, req.user._id);
  sendSuccess(res, null, result.message);
});

const updateUserStatus = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!status) {
    return res.status(400).json({ success: false, message: 'Status is required.' });
  }

  const user = await userService.updateUserStatus(id, status, req.user._id);
  sendSuccess(res, user, `User status updated to "${status}" successfully.`);
});

const assignRole = catchAsync(async (req, res) => {
  const { id } = req.params;
  const { role } = req.body;

  if (!role) {
    return res.status(400).json({ success: false, message: 'Role is required.' });
  }

  const user = await userService.assignRole(id, role, req.user._id);
  sendSuccess(res, user, `Role updated to "${role}" successfully.`);
});

module.exports = {
  getAllUsers,
  getUserStats,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  updateUserStatus,
  assignRole,
};