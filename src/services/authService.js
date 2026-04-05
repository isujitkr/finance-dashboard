const User = require('../models/User');
const AppError = require('../utils/AppError');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  createTokenPayload,
} = require('../utils/jwt');
const { ROLES, USER_STATUS } = require('../config/constants');

const ACCESS_COOKIE_OPTIONS = {
  httpOnly: true,                   
  secure: true,                  
  sameSite: 'strict',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

const REFRESH_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  maxAge: 30 * 24 * 60 * 60 * 1000, 
  path: '/api/auth',              
};

const attachTokenCookies = (res, accessToken, refreshToken) => {
  res.cookie('accessToken', accessToken, ACCESS_COOKIE_OPTIONS);
  res.cookie('refreshToken', refreshToken, REFRESH_COOKIE_OPTIONS);
};

const clearTokenCookies = (res) => {
  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/api/auth' });
};

class AuthService {
  async register(userData, creatorRole = null) {
    const { firstName, lastName, email, password, role } = userData;

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      throw new AppError('An account with this email address already exists.', 409);
    }

    // Only admins can assign specific roles during registration
    let assignedRole = ROLES.VIEWER;
    if (role && creatorRole === ROLES.ADMIN) {
      assignedRole = role;
    } else if (role && creatorRole !== ROLES.ADMIN) {
      throw new AppError('Only admins can assign specific roles.', 403);
    }

    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      role: assignedRole,
      status: USER_STATUS.ACTIVE,
    });

    return { user: user.toSafeObject() };
  }

  async login(email, password, res) {
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      throw new AppError('Invalid email or password.', 401);
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password.', 401);
    }

    if (user.status === USER_STATUS.INACTIVE) {
      throw new AppError('Your account has been deactivated. Please contact an administrator.', 401);
    }

    if (user.status === USER_STATUS.SUSPENDED) {
      throw new AppError('Your account has been suspended. Please contact an administrator.', 403);
    }

    await user.save({ validateBeforeSave: false });

    const payload = createTokenPayload(user);
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken({ id: user._id });

    attachTokenCookies(res, accessToken, refreshToken);

    return { user: user.toSafeObject() };
  }

  async refreshToken(req, res) {
    const token = req.cookies?.refreshToken;

    if (!token) {
      throw new AppError('No refresh token found. Please log in again.', 401);
    }

    const decoded = verifyRefreshToken(token);

    const user = await User.findById(decoded.id);
    if (!user || user.status !== USER_STATUS.ACTIVE) {
      throw new AppError('User not found or account is inactive.', 401);
    }

    const payload = createTokenPayload(user);
    const newAccessToken = generateAccessToken(payload);
    const newRefreshToken = generateRefreshToken({ id: user._id });

    attachTokenCookies(res, newAccessToken, newRefreshToken);

    return { user: user.toSafeObject() };
  }

  async logout(res) {
    clearTokenCookies(res);
    return { message: 'Logged out successfully.' };
  }

  async changePassword(userId, currentPassword, newPassword) {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new AppError('User not found.', 404);
    }

    const isValid = await user.comparePassword(currentPassword);
    if (!isValid) {
      throw new AppError('Current password is incorrect.', 401);
    }

    if (currentPassword === newPassword) {
      throw new AppError('New password must be different from the current password.', 400);
    }

    user.password = newPassword;
    await user.save();

    return { message: 'Password changed successfully.' };
  }

  async getProfile(userId) {
    const user = await User.findById(userId);
    if (!user) {
      throw new AppError('User not found.', 404);
    }
    return user.toSafeObject();
  }
}

module.exports = new AuthService();