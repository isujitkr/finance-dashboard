const AppError = require('../utils/AppError');
const { ROLE_PERMISSIONS, ROLES } = require('../config/constants');

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Required role(s): ${allowedRoles.join(', ')}. Your role: ${req.user.role}`,
          403
        )
      );
    }

    next();
  };
};

const requirePermission = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }

    const userPermissions = ROLE_PERMISSIONS[req.user.role] || [];

    const hasAllPermissions = requiredPermissions.every((perm) =>
      userPermissions.includes(perm)
    );

    if (!hasAllPermissions) {
      const missing = requiredPermissions.filter((p) => !userPermissions.includes(p));
      return next(
        new AppError(
          `Access denied. You do not have the required permissions: ${missing.join(', ')}`,
          403
        )
      );
    }

    next();
  };
};

const adminOnly = authorize(ROLES.ADMIN);

const anyRole = authorize(ROLES.VIEWER, ROLES.ANALYST, ROLES.ADMIN);

const canModifyResource = (resourceCreatorId, currentUser) => {
  return (
    currentUser.role === ROLES.ADMIN ||
    resourceCreatorId.toString() === currentUser._id.toString()
  );
};

module.exports = {
  authorize,
  requirePermission,
  adminOnly,
  anyRole,
  canModifyResource,
};