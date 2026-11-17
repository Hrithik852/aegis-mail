const asyncHandler = require('../utils/asyncHandler');
const threadService = require('../services/thread.service');

const getMetrics = asyncHandler(async (req, res) => {
  const metrics = await threadService.getDashboardMetrics({
    workspaceId: req.user.workspaceId,
    accountId: req.query.accountId,
  });

  res.status(200).json({
    success: true,
    data: metrics,
  });
});

module.exports = {
  getMetrics,
};
