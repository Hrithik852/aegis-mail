const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.validated.body);
  res.status(201).json({
    success: true,
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.validated.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const switchRole = asyncHandler(async (req, res) => {
  const { targetRole } = req.validated.body;
  const result = await authService.switchUserRole(req.user, targetRole);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

module.exports = {
  register,
  login,
  switchRole,
  getMe,
};
