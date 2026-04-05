const User = require('../models/User');
const { verifyAccessToken } = require('../utils/jwt');
const AppError = require('../utils/AppError');
const { USER_STATUS } = require('../config/constants');

const extractToken = (req) => {
  if (req.cookies?.accessToken) {
    return req.cookies.accessToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }

  return null;
};

const authenticate = async (req, res, next) => {
  try {
    const token = extractToken(req);

    if (!token) {
      return next(
        new AppError('Authentication required. Please log in.', 401)
      );
    }

    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.id).select('+password');

    if (!user) {
      return next(
        new AppError('The user associated with this token no longer exists.', 401)
      );
    }

    if (user.status === USER_STATUS.INACTIVE) {
      return next(
        new AppError('Your account has been deactivated. Please contact an administrator.', 401)
      );
    }

    if (user.status === USER_STATUS.SUSPENDED) {
      return next(
        new AppError('Your account has been suspended. Please contact an administrator.', 403)
      );
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);
    if (token) {
      const decoded = verifyAccessToken(token);
      const user = await User.findById(decoded.id);
      if (user && user.status === USER_STATUS.ACTIVE) {
        req.user = user;
      }
    }
    next();
  } catch {
    next();
  }
};

module.exports = { authenticate, optionalAuth };