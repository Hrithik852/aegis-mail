const ApiError = require('../utils/ApiError');

const requireRole = (allowedRoles = []) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(
        403,
        'FORBIDDEN_ROLE',
        `Access denied. Required role: ${allowedRoles.join(' or ')}, active role: ${req.user.role}`
      )
    );
  }

  next();
};

module.exports = { requireRole };
