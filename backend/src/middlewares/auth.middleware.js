const jwt = require('jsonwebtoken');
const env = require('../config/env.config');
const ApiError = require('../utils/ApiError');
const User = require('../models/User.model');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is missing');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub).lean();

    if (!user) {
      throw new ApiError(401, 'USER_NOT_FOUND', 'User belonging to this token no longer exists');
    }

    // Support instant role-switching in prototype via token claim
    req.user = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: decoded.activeRole || user.role,
      workspaceId: user.workspaceId,
      preferences: user.preferences,
    };
    next();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(401, 'INVALID_TOKEN', 'Invalid or expired authentication token');
  }
});

module.exports = { authenticate, protect: authenticate };
