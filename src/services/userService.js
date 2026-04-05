const User = require('../models/User');
const AppError = require('../utils/AppError');
const { ROLES, USER_STATUS } = require('../config/constants');
const { canModifyResource } = require('../middleware/authorize');

class UserService {

  async getAllUsers({ page = 1, limit = 20, role, status, search }) {
    const filter = {};

    if (role) filter.role = role;
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const skip = (page - 1) * limit;
    const total = await User.countDocuments(filter);

    const users = await User.find(filter)
      .select('-password -__v')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return { users, total, page, limit };
  }

  async getUserById(userId) {
    const user = await User.findById(userId).select('-password -__v');
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return user;
  }

  async createUser(userData, createdBy) {
    const { firstName, lastName, email, password, role, status } = userData;

    const normalizedEmail = email.toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('A user with this email already exists.', 409);
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: role || ROLES.VIEWER,
      status: status || USER_STATUS.ACTIVE,
      createdBy,
    });

    return user.toSafeObject();
  }

  async updateUser(userId, updates, requestingUser) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    const isAdmin = requestingUser.role === ROLES.ADMIN;

    const isAuthorized = canModifyResource(user.createdBy, requestingUser);

    if (!isAuthorized) {
      throw new AppError('You do not have permission to update this user.', 403);
    }

    if (!isAdmin) {
      // Remove sensitive fields non-admins cannot modify
      delete updates.role;
      delete updates.status;
    }

    // Prevent removing the last admin
    if (isAdmin && updates.role && user.role === ROLES.ADMIN) {
      const adminCount = await User.countDocuments({
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      });
      if (adminCount <= 1 && updates.role !== ROLES.ADMIN) {
        throw new AppError('Cannot change role: this is the last active admin account.', 400);
      }
    }

    const allowedFields = ['firstName', 'lastName', 'email', 'role', 'status'];
    allowedFields.forEach((field) => {
      if (updates[field] !== undefined) {
        user[field] = updates[field];
      }
    });

    await user.save();
    return user.toSafeObject();
  }

  async deleteUser(userId, requestingUserId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    // Prevent self-deletion
    if (userId.toString() === requestingUserId.toString()) {
      throw new AppError('You cannot delete your own account.', 400);
    }

    // Prevent deleting last admin
    if (user.role === ROLES.ADMIN) {
      const adminCount = await User.countDocuments({
        role: ROLES.ADMIN,
        status: USER_STATUS.ACTIVE,
      });
      if (adminCount <= 1) {
        throw new AppError('Cannot delete the last active admin account.', 400);
      }
    }

    await User.findByIdAndDelete(userId);
    return { message: 'User deleted successfully.' };
  }

  async updateUserStatus(userId, status, requestingUserId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    if (userId.toString() === requestingUserId.toString()) {
      throw new AppError('You cannot change your own account status.', 400);
    }

    user.status = status;
    await user.save();

    return user.toSafeObject();
  }

  async assignRole(userId, role, requestingUserId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    if (
      user.role === ROLES.ADMIN &&
      role !== ROLES.ADMIN &&
      userId.toString() === requestingUserId.toString()
    ) {
      throw new AppError('You cannot change your own role.', 400);
    }

    user.role = role;
    await user.save();

    return user.toSafeObject();
  }

  async getUserStats() {
    const stats = await User.aggregate([
      {
        $group: {
          _id: { role: '$role', status: '$status' },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: '$_id.role',
          total: { $sum: '$count' },
          statusBreakdown: {
            $push: {
              status: '$_id.status',
              count: '$count',
            },
          },
        },
      },
    ]);

    const totalUsers = await User.countDocuments();
    const activeUsers = await User.countDocuments({ status: USER_STATUS.ACTIVE });

    return {
      totalUsers,
      activeUsers,
      byRole: stats,
    };
  }
}

module.exports = new UserService();