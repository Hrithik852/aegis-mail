const ConnectedAccount = require('../models/ConnectedAccount.model');
const EmailThread = require('../models/EmailThread.model');
const EmailMessage = require('../models/EmailMessage.model');
const ApiError = require('../utils/ApiError');
const { seedWorkspaceInbox } = require('./seed.service');
const { analyzeThread } = require('./ai-triage.service');

const listAccounts = async (workspaceId) => {
  return ConnectedAccount.find({ workspaceId }).sort({ createdAt: -1 }).lean();
};

const connectAccount = async ({ workspaceId, userId, provider, emailAddress, clientName, useSampleData = true }) => {
  const existing = await ConnectedAccount.findOne({ workspaceId, emailAddress });
  if (existing) {
    throw new ApiError(409, 'ACCOUNT_ALREADY_CONNECTED', `${emailAddress} is already connected to this workspace`);
  }

  const account = await ConnectedAccount.create({
    workspaceId,
    connectedByUserId: userId,
    clientName,
    emailAddress,
    provider,
    isSimulated: Boolean(useSampleData),
    syncStatus: {
      state: 'CONNECTED',
      lastSyncedAt: new Date(),
      errorMessage: null,
    },
  });

  let seededCount = 0;
  if (useSampleData) {
    try {
      const seeded = await seedWorkspaceInbox({
        workspaceId,
        accountId: account._id,
        clientName: account.clientName,
      });
      seededCount = seeded.length;
    } catch (err) {
      console.warn('⚠️ Seeding on account connection failed:', err.message);
    }
  }

  return {
    account,
    initialSyncSummary: {
      totalThreads: seededCount || (useSampleData ? 6 : 0),
      classified: seededCount || (useSampleData ? 6 : 0),
      status: 'CONNECTED',
    },
  };
};

const syncAccount = async ({ workspaceId, accountId, simulateNewIncoming = false }) => {
  const account = await ConnectedAccount.findOne({ _id: accountId, workspaceId });
  if (!account) {
    throw new ApiError(404, 'ACCOUNT_NOT_FOUND', 'Connected email account not found');
  }

  account.syncStatus.state = 'CONNECTED';
  account.syncStatus.lastSyncedAt = new Date();
  account.syncStatus.errorMessage = null;
  await account.save();

  let updatedThread = null;

  if (simulateNewIncoming) {
    // Pick the most recent thread or create a new incoming message to simulate dynamic triage
    const existingThread = await EmailThread.findOne({ workspaceId, accountId }).sort({ lastMessageAt: -1 });

    if (existingThread) {
      const newMsg = await EmailMessage.create({
        threadId: existingThread._id,
        workspaceId,
        sender: {
          name: 'Sarah Chen (Sequoia Capital)',
          email: 'sarah.chen@sequoia-sim.com',
        },
        recipients: [{ name: account.clientName, email: account.emailAddress, type: 'TO' }],
        bodyPlain: `Alex — urgent update. We just reviewed the legal terms with general counsel. We need your final approval by 5 PM today.\n\nTimestamp: ${new Date().toLocaleTimeString()}`,
        isFromClientOrAssistant: false,
        sentByRole: 'EXTERNAL',
        receivedAt: new Date(),
      });

      existingThread.messageCount += 1;
      existingThread.lastMessageAt = new Date();
      existingThread.snippet = `Sarah Chen: "Urgent update... final approval by 5 PM today."`;
      existingThread.isUnread = true;

      // Re-run AI Triage on the updated thread
      const messages = await EmailMessage.find({ threadId: existingThread._id }).sort({ receivedAt: 1 }).lean();
      const triageResult = await analyzeThread({
        clientName: account.clientName,
        subject: existingThread.subject,
        messages,
        priorClassification: {
          responsibility: existingThread.replyResponsibility,
          source: existingThread.classificationSource,
        },
      });

      existingThread.replyResponsibility = triageResult.replyResponsibility;
      existingThread.segments = triageResult.segments;
      existingThread.aiTriage = triageResult;
      await existingThread.save();
      updatedThread = existingThread;
    }
  }

  return {
    account,
    syncedCount: simulateNewIncoming ? 1 : 0,
    simulatedNewMessage: simulateNewIncoming,
    updatedThread,
  };
};

module.exports = {
  listAccounts,
  connectAccount,
  syncAccount,
};
