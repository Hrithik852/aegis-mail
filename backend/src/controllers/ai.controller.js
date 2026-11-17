const EmailThread = require('../models/EmailThread.model');
const EmailMessage = require('../models/EmailMessage.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  generateReplyDraft,
  answerInboxQuestion,
  simulateIncomingEmail
} = require('../services/ai-assistant.service');

// @desc    Generate an AI reply draft for a specific thread
// @route   POST /api/v1/threads/:id/draft-reply
// @access  Private
exports.draftThreadReply = asyncHandler(async (req, res) => {
  const { tone, customInstructions } = req.body;
  const thread = await EmailThread.findOne({
    _id: req.params.id,
    workspaceId: req.user.workspaceId
  }).lean();

  if (!thread) {
    throw new ApiError(404, 'Thread not found');
  }

  const messages = await EmailMessage.find({ threadId: thread._id })
    .sort({ sentAt: 1, receivedAt: 1, createdAt: 1 })
    .lean();

  const result = await generateReplyDraft({
    thread,
    messages,
    tone: tone || 'CONCISE_EXECUTIVE',
    customInstructions: customInstructions || '',
    user: req.user
  });

  res.status(200).json({
    success: true,
    data: result
  });
});

// @desc    Send a reply on a thread and mark it handled/waiting
// @route   POST /api/v1/threads/:id/reply
// @access  Private
exports.sendThreadReply = asyncHandler(async (req, res) => {
  const { body, markResolved = true } = req.body;
  if (!body || !body.trim()) {
    throw new ApiError(400, 'Reply body cannot be empty');
  }

  const thread = await EmailThread.findOne({
    _id: req.params.id,
    workspaceId: req.user.workspaceId
  });

  if (!thread) {
    throw new ApiError(404, 'Thread not found');
  }

  const role = req.user.activeRole || req.user.role || 'ASSISTANT';
  const message = await EmailMessage.create({
    threadId: thread._id,
    workspaceId: req.user.workspaceId,
    sender: {
      name: req.user.name || (role === 'CLIENT' ? 'Executive Client' : 'Executive Assistant'),
      email: req.user.email || (role === 'CLIENT' ? 'client@workspace.local' : 'assistant@workspace.local')
    },
    senderName: req.user.name || (role === 'CLIENT' ? 'Executive Client' : 'Executive Assistant'),
    senderEmail: req.user.email || (role === 'CLIENT' ? 'client@workspace.local' : 'assistant@workspace.local'),
    sentByRole: role,
    isFromClientOrAssistant: true,
    bodyPlain: body.trim(),
    body: body.trim(),
    sentAt: new Date(),
    receivedAt: new Date()
  });

  thread.lastMessageAt = new Date();
  thread.isUnread = false;

  if (markResolved) {
    thread.status = 'RESOLVED';
    thread.replyResponsibility = 'NO_REPLY_NEEDED';
    if (thread.aiTriage) {
      thread.aiTriage.responsibility = 'NO_REPLY_NEEDED';
    }
  }

  await thread.save();

  res.status(201).json({
    success: true,
    message: 'Reply sent successfully',
    data: {
      thread,
      sentMessage: message
    }
  });
});

// @desc    Natural language Q&A across inbox
// @route   POST /api/v1/ai/ask
// @access  Private
exports.askInboxCopilot = asyncHandler(async (req, res) => {
  const { question } = req.body;
  if (!question || !question.trim()) {
    throw new ApiError(400, 'Please provide a question');
  }

  const result = await answerInboxQuestion({
    workspaceId: req.user.workspaceId,
    question: question.trim()
  });

  res.status(200).json({
    success: true,
    data: result
  });
});

// @desc    Simulate a new incoming email and run live AI triage
// @route   POST /api/v1/ai/simulate-email
// @access  Private
exports.simulateEmail = asyncHandler(async (req, res) => {
  const { senderName, senderEmail, subject, body } = req.body;
  if (!subject || !body) {
    throw new ApiError(400, 'Subject and body are required to simulate an email');
  }

  const newThread = await simulateIncomingEmail({
    workspaceId: req.user.workspaceId,
    senderName: senderName || 'Sequoia Partner',
    senderEmail: senderEmail || 'partner@sequoiacap.com',
    subject,
    body
  });

  res.status(201).json({
    success: true,
    message: 'Simulated email triaged and added to inbox',
    data: newThread
  });
});
