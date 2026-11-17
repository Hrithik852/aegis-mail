const asyncHandler = require('../utils/asyncHandler');
const threadService = require('../services/thread.service');

const getThreads = asyncHandler(async (req, res) => {
  const { responsibility, segment, isUnread, isImportant, search, page, limit, status, accountId } =
    req.query;

  const result = await threadService.listThreads({
    workspaceId: req.user.workspaceId,
    accountId,
    responsibility,
    segment,
    isUnread: isUnread === 'true' ? true : isUnread === 'false' ? false : undefined,
    isImportant: isImportant === 'true' ? true : isImportant === 'false' ? false : undefined,
    search,
    status,
    page,
    limit,
  });

  res.status(200).json({
    success: true,
    data: result.threads,
    meta: result.pagination,
  });
});

const getThread = asyncHandler(async (req, res) => {
  const result = await threadService.getThreadById({
    workspaceId: req.user.workspaceId,
    threadId: req.params.id,
    userRole: req.user.role,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

const classifyThread = asyncHandler(async (req, res) => {
  const { replyResponsibility, segments, reasonNote } = req.body;

  const updatedThread = await threadService.updateClassification({
    workspaceId: req.user.workspaceId,
    threadId: req.params.id,
    replyResponsibility,
    segments,
    reasonNote,
  });

  res.status(200).json({
    success: true,
    data: updatedThread,
  });
});

const updateThreadStatus = asyncHandler(async (req, res) => {
  const { isUnread, isImportant, status } = req.body;

  const updatedThread = await threadService.updateStatus({
    workspaceId: req.user.workspaceId,
    threadId: req.params.id,
    isUnread,
    isImportant,
    status,
  });

  res.status(200).json({
    success: true,
    data: updatedThread,
  });
});

const reanalyze = asyncHandler(async (req, res) => {
  const { forceOverride } = req.body || {};

  const result = await threadService.reanalyzeThread({
    workspaceId: req.user.workspaceId,
    threadId: req.params.id,
    forceOverride,
  });

  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = {
  getThreads,
  getThread,
  classifyThread,
  updateThreadStatus,
  reanalyze,
};
