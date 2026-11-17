const asyncHandler = require('../utils/asyncHandler');
const accountService = require('../services/account.service');

const getAccounts = asyncHandler(async (req, res) => {
  const accounts = await accountService.listAccounts(req.user.workspaceId);
  res.status(200).json({
    success: true,
    data: accounts,
  });
});

const connectAccount = asyncHandler(async (req, res) => {
  const result = await accountService.connectAccount({
    workspaceId: req.user.workspaceId,
    userId: req.user._id,
    ...req.validated.body,
  });
  res.status(201).json({
    success: true,
    data: result,
  });
});

const triggerSync = asyncHandler(async (req, res) => {
  const result = await accountService.syncAccount({
    workspaceId: req.user.workspaceId,
    accountId: req.validated.params.id,
    simulateNewIncoming: req.validated.body?.simulateNewIncoming,
  });
  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = {
  getAccounts,
  connectAccount,
  triggerSync,
};
