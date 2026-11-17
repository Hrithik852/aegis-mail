const EmailThread = require('../models/EmailThread.model');
const EmailMessage = require('../models/EmailMessage.model');
const ConnectedAccount = require('../models/ConnectedAccount.model');
const ApiError = require('../utils/ApiError');
const { analyzeThread } = require('./ai-triage.service');

/**
 * Calculates real-time dashboard KPI metrics and aggregates upcoming meetings
 */
const getDashboardMetrics = async ({ workspaceId, accountId }) => {
  const filter = { workspaceId, status: 'ACTIVE' };
  if (accountId) {
    filter.accountId = accountId;
  }

  const [
    total,
    unread,
    important,
    actionRequired,
    waitingForResponse,
    assistantToReply,
    clientToReply,
    needsReview,
    noReplyNeeded,
    threadsWithEvents,
  ] = await Promise.all([
    EmailThread.countDocuments(filter),
    EmailThread.countDocuments({ ...filter, isUnread: true }),
    EmailThread.countDocuments({ ...filter, isImportant: true }),
    EmailThread.countDocuments({ ...filter, segments: 'ACTION_REQUIRED' }),
    EmailThread.countDocuments({ ...filter, segments: 'WAITING_FOR_RESPONSE' }),
    EmailThread.countDocuments({ ...filter, replyResponsibility: 'ASSISTANT_TO_REPLY' }),
    EmailThread.countDocuments({ ...filter, replyResponsibility: 'CLIENT_TO_REPLY' }),
    EmailThread.countDocuments({ ...filter, replyResponsibility: 'NEEDS_REVIEW' }),
    EmailThread.countDocuments({ ...filter, replyResponsibility: 'NO_REPLY_NEEDED' }),
    EmailThread.find({
      ...filter,
      'aiTriage.extractedEvents.0': { $exists: true },
    })
      .select('subject aiTriage.extractedEvents')
      .lean(),
  ]);

  // Aggregate and sort upcoming meetings
  const upcomingMeetings = [];
  const now = new Date();
  for (const t of threadsWithEvents) {
    if (t.aiTriage?.extractedEvents) {
      for (const ev of t.aiTriage.extractedEvents) {
        if (new Date(ev.startTime) >= new Date(now.getTime() - 24 * 3600000)) {
          upcomingMeetings.push({
            threadId: t._id,
            threadSubject: t.subject,
            title: ev.title,
            startTime: ev.startTime,
            endTime: ev.endTime,
            locationOrLink: ev.locationOrLink,
            confidence: ev.confidence,
          });
        }
      }
    }
  }

  upcomingMeetings.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

  return {
    total,
    unread,
    important,
    actionRequired,
    waitingForResponse,
    assistantToReply,
    clientToReply,
    needsReview,
    noReplyNeeded,
    upcomingMeetings: upcomingMeetings.slice(0, 5),
  };
};

/**
 * Filtered, paginated thread listing
 */
const listThreads = async ({
  workspaceId,
  accountId,
  responsibility,
  segment,
  isUnread,
  isImportant,
  search,
  status = 'ACTIVE',
  page = 1,
  limit = 20,
}) => {
  const query = { workspaceId };

  if (status) {
    query.status = status;
  }
  if (accountId) {
    query.accountId = accountId;
  }
  if (responsibility) {
    query.replyResponsibility = responsibility;
  }
  if (segment) {
    query.segments = segment;
  }
  if (typeof isUnread === 'boolean') {
    query.isUnread = isUnread;
  }
  if (typeof isImportant === 'boolean') {
    query.isImportant = isImportant;
  }

  if (search && search.trim()) {
    const s = search.trim();
    query.$or = [
      { subject: { $regex: s, $options: 'i' } },
      { snippet: { $regex: s, $options: 'i' } },
      { 'aiTriage.summary': { $regex: s, $options: 'i' } },
      { 'participants.name': { $regex: s, $options: 'i' } },
      { 'participants.email': { $regex: s, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [total, threads] = await Promise.all([
    EmailThread.countDocuments(query),
    EmailThread.find(query)
      .sort({ lastMessageAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
  ]);

  return {
    threads,
    pagination: {
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum) || 1,
      limit: limitNum,
    },
  };
};

/**
 * Get thread detail including full message timeline
 */
const getThreadById = async ({ workspaceId, threadId, userRole }) => {
  const thread = await EmailThread.findOne({ _id: threadId, workspaceId });
  if (!thread) {
    throw new ApiError(404, 'THREAD_NOT_FOUND', 'Email thread not found');
  }

  // If Client is viewing, check that thread is either CLIENT_TO_REPLY or previously handled by client
  if (userRole === 'CLIENT' && thread.replyResponsibility !== 'CLIENT_TO_REPLY' && thread.clientResolution?.actionState === 'PENDING') {
    // We allow preview but with notice
  }

  const messages = await EmailMessage.find({ threadId: thread._id, workspaceId })
    .sort({ receivedAt: 1 })
    .lean();

  return {
    thread,
    messages,
    activeDraft: null,
  };
};

/**
 * Manually override thread classification
 */
const updateClassification = async ({ workspaceId, threadId, replyResponsibility, segments, reasonNote }) => {
  const thread = await EmailThread.findOne({ _id: threadId, workspaceId });
  if (!thread) {
    throw new ApiError(404, 'THREAD_NOT_FOUND', 'Email thread not found');
  }

  thread.replyResponsibility = replyResponsibility;
  thread.classificationSource = 'MANUAL_ASSISTANT';

  if (Array.isArray(segments) && segments.length > 0) {
    thread.segments = segments;
  }

  if (reasonNote) {
    thread.aiTriage.reasoning = `Manual Assistant Override: ${reasonNote}`;
  }

  await thread.save();
  return thread;
};

/**
 * Update thread flags (isUnread, isImportant, status)
 */
const updateStatus = async ({ workspaceId, threadId, isUnread, isImportant, status }) => {
  const thread = await EmailThread.findOne({ _id: threadId, workspaceId });
  if (!thread) {
    throw new ApiError(404, 'THREAD_NOT_FOUND', 'Email thread not found');
  }

  if (typeof isUnread === 'boolean') {
    thread.isUnread = isUnread;
  }
  if (typeof isImportant === 'boolean') {
    thread.isImportant = isImportant;
  }
  if (status) {
    thread.status = status;
  }

  await thread.save();
  return thread;
};

/**
 * Re-run AI triage on a specific thread
 */
const reanalyzeThread = async ({ workspaceId, threadId, forceOverride = false }) => {
  const thread = await EmailThread.findOne({ _id: threadId, workspaceId });
  if (!thread) {
    throw new ApiError(404, 'THREAD_NOT_FOUND', 'Email thread not found');
  }

  const account = await ConnectedAccount.findById(thread.accountId).lean();
  const messages = await EmailMessage.find({ threadId: thread._id }).sort({ receivedAt: 1 }).lean();

  const triageResult = await analyzeThread({
    clientName: account?.clientName || 'Client',
    subject: thread.subject,
    messages,
    priorClassification: forceOverride
      ? null
      : {
          responsibility: thread.replyResponsibility,
          source: thread.classificationSource,
        },
  });

  thread.replyResponsibility = triageResult.replyResponsibility;
  thread.classificationSource = 'AI';
  thread.segments = triageResult.segments;
  thread.aiTriage = triageResult;
  await thread.save();

  return {
    thread,
    aiTriage: thread.aiTriage,
    replyResponsibility: thread.replyResponsibility,
  };
};

module.exports = {
  getDashboardMetrics,
  listThreads,
  getThreadById,
  updateClassification,
  updateStatus,
  reanalyzeThread,
};
