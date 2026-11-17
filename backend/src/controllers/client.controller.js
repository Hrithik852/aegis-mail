const EmailThread = require('../models/EmailThread.model');
const EmailMessage = require('../models/EmailMessage.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

// @desc    Get client-specific threads (strictly CLIENT_TO_REPLY) + PA handled stats
// @route   GET /api/v1/client/threads
// @access  Private (CLIENT / ASSISTANT)
exports.getClientThreads = asyncHandler(async (req, res) => {
  const { workspaceId } = req.user;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const clientQuery = {
    workspaceId,
    $or: [
      { replyResponsibility: 'CLIENT_TO_REPLY' },
      { 'aiTriage.responsibility': 'CLIENT_TO_REPLY' }
    ],
    status: { $nin: ['RESOLVED', 'COMPLETED', 'ARCHIVED'] }
  };

  const [threads, needInputCount, handledByPACount] = await Promise.all([
    EmailThread.find(clientQuery)
      .sort({ lastMessageAt: -1, updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    EmailThread.countDocuments(clientQuery),
    EmailThread.countDocuments({
      workspaceId,
      $or: [
        { replyResponsibility: { $in: ['ASSISTANT_TO_REPLY', 'NO_REPLY_NEEDED'] } },
        { 'aiTriage.responsibility': { $in: ['ASSISTANT_TO_REPLY', 'NO_REPLY_NEEDED'] } },
        { status: { $in: ['RESOLVED', 'COMPLETED'] } }
      ]
    })
  ]);

  res.status(200).json({
    success: true,
    count: threads.length,
    total: needInputCount,
    stats: {
      needInputCount,
      handledByPACount
    },
    pagination: { page, pages: Math.ceil(needInputCount / limit) || 1 },
    data: threads
  });
});

// @desc    Client action on thread (MARK_HANDLED or DELEGATE_TO_ASSISTANT)
// @route   PATCH /api/v1/client/threads/:id/action
// @access  Private (CLIENT / ASSISTANT)
exports.handleClientAction = asyncHandler(async (req, res) => {
  const { action, clientNote } = req.body;
  const thread = await EmailThread.findOne({
    _id: req.params.id,
    workspaceId: req.user.workspaceId
  });

  if (!thread) {
    throw new ApiError(404, 'Thread not found');
  }

  if (action === 'MARK_HANDLED') {
    thread.status = 'RESOLVED';
    thread.replyResponsibility = 'NO_REPLY_NEEDED';
    thread.clientResolution = {
      action: 'MARK_HANDLED',
      actionState: 'MARKED_HANDLED_BY_CLIENT',
      resolvedAt: new Date(),
      updatedAt: new Date(),
      note: clientNote || 'Marked handled by Executive',
      clientNote: clientNote || 'Marked handled by Executive'
    };
    if (thread.aiTriage) {
      thread.aiTriage.responsibility = 'NO_REPLY_NEEDED';
    }
  } else if (action === 'DELEGATE_TO_ASSISTANT') {
    thread.replyResponsibility = 'ASSISTANT_TO_REPLY';
    if (thread.aiTriage) {
      thread.aiTriage.responsibility = 'ASSISTANT_TO_REPLY';
    }
    thread.status = 'ACTIVE';
    thread.clientResolution = {
      action: 'DELEGATE_TO_ASSISTANT',
      actionState: 'DELEGATED_TO_ASSISTANT',
      delegatedAt: new Date(),
      updatedAt: new Date(),
      note: clientNote || 'Handed back to PA for execution.',
      clientNote: clientNote || 'Handed back to PA for execution.'
    };

    // Persist the delegation note in EmailMessage collection so it appears in the timeline
    if (clientNote && clientNote.trim()) {
      await EmailMessage.create({
        threadId: thread._id,
        workspaceId: req.user.workspaceId,
        sender: {
          name: req.user.name || 'Executive Client',
          email: req.user.email || 'client@workspace.local'
        },
        senderName: req.user.name || 'Executive Client',
        senderEmail: req.user.email || 'client@workspace.local',
        bodyPlain: `[Executive Delegation Note]: ${clientNote.trim()}`,
        body: `[Executive Delegation Note]: ${clientNote.trim()}`,
        sentByRole: 'CLIENT',
        isFromClientOrAssistant: true,
        sentAt: new Date(),
        receivedAt: new Date()
      });
      thread.lastMessageAt = new Date();
    }
  } else {
    throw new ApiError(400, 'Invalid action. Use MARK_HANDLED or DELEGATE_TO_ASSISTANT');
  }

  await thread.save();

  res.status(200).json({
    success: true,
    message: `Action ${action} applied`,
    data: thread
  });
});
