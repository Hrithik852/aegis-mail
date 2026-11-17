const EmailThread = require('../models/EmailThread.model');
const EmailMessage = require('../models/EmailMessage.model');
const ConnectedAccount = require('../models/ConnectedAccount.model');
const { getGenAI, MODEL_NAME } = require('../config/llm.config');
const { analyzeEmailThread, fallbackRuleBasedTriage } = require('./ai-triage.service');

/**
 * Generate a context-aware email reply draft
 */
exports.generateReplyDraft = async ({
  thread,
  messages = [],
  tone = 'CONCISE_EXECUTIVE',
  customInstructions = '',
  user
}) => {
  const clientDelegationNote =
    thread.clientResolution?.note || thread.clientResolution?.clientNote || '';
  const latestIncoming =
    [...messages].reverse().find((m) => m.sentByRole === 'EXTERNAL') ||
    messages[messages.length - 1];

  const recentHistory = messages
    .slice(-5)
    .map(
      (m) =>
        `[${m.sentByRole || 'EXTERNAL'}] ${
          m.senderName || m.sender?.name || 'User'
        }: ${m.body || m.bodyPlain || ''}`
    )
    .join('\n---\n');

  const promptText = `You are an elite Executive Assistant drafting an email reply on behalf of your executive team.
Thread Subject: ${thread.subject}
AI Triage Summary: ${thread.aiTriage?.summary || ''}
Executive Delegation Instructions: ${clientDelegationNote || 'None'}
Requested Tone: ${tone}
Additional Instructions: ${customInstructions || 'None'}

Recent Conversation History:
${recentHistory}

Write ONLY the body of the email reply (no subject line, no markdown code fences). Sign off professionally as ${
    user?.name || 'Executive Office'
  }.`;

  const genai = getGenAI();
  if (genai) {
    try {
      const response = await genai.models.generateContent({
        model: process.env.GEMINI_MODEL || MODEL_NAME || 'gemini-2.5-flash',
        contents: promptText
      });
      const text = response?.text?.trim();
      if (text) {
        return {
          draft: text,
          tone,
          usedDelegationNote: Boolean(clientDelegationNote),
          source: 'GEMINI'
        };
      }
    } catch (err) {
      console.warn('Gemini draft generation fallback triggered:', err.message);
    }
  }

  // Deterministic high-quality fallback draft
  const recipientFirst = (
    latestIncoming?.senderName ||
    latestIncoming?.sender?.name ||
    thread.participants?.[0]?.name ||
    'there'
  ).split(' ')[0];

  let coreBody = `Thank you for reaching out regarding "${thread.subject}". We have reviewed the details on our end.`;
  if (clientDelegationNote) {
    coreBody = `Following up on "${thread.subject}" — ${clientDelegationNote}`;
  } else if (customInstructions) {
    coreBody = `Regarding "${thread.subject}": ${customInstructions}`;
  } else if (tone === 'FIRM_DECLINE') {
    coreBody = `Thank you for sharing the opportunity regarding "${thread.subject}". Unfortunately, our current strategic roadmap and bandwidth do not allow us to participate at this time.`;
  } else if (tone === 'SCHEDULE_CONFIRM') {
    coreBody = `Thank you for coordinating on "${thread.subject}". The proposed time works on our executive calendar, and we look forward to speaking then.`;
  } else if (tone === 'WARM_DIPLOMATIC') {
    coreBody = `Thank you warmly for reaching out regarding "${thread.subject}". We greatly appreciate the partnership and look forward to collaborating closely on this.`;
  } else if (thread.aiTriage?.extractedEvent?.title || thread.aiTriage?.extractedEvents?.[0]?.title) {
    const evTitle =
      thread.aiTriage?.extractedEvent?.title || thread.aiTriage?.extractedEvents?.[0]?.title;
    coreBody = `Thank you for the invitation to "${evTitle}". We are confirming the calendar slot and will send over final logistics shortly.`;
  }

  const fallbackDraft = `Hi ${recipientFirst},\n\n${coreBody}\n\nPlease let me know if you need anything else in the meantime.\n\nBest regards,\n${
    user?.name || 'Executive Office'
  }`;

  return {
    draft: fallbackDraft,
    tone,
    usedDelegationNote: Boolean(clientDelegationNote),
    source: 'FALLBACK'
  };
};

/**
 * Answer natural language questions across the user's inbox threads
 */
exports.answerInboxQuestion = async ({ workspaceId, question }) => {
  const threads = await EmailThread.find({ workspaceId })
    .sort({ lastMessageAt: -1, updatedAt: -1 })
    .limit(25)
    .lean();

  const contextBlock = threads
    .map(
      (t, idx) =>
        `[${idx + 1}] ID:${t._id} | Subject: "${t.subject}" | Responsibility: ${
          t.replyResponsibility || t.aiTriage?.responsibility
        } | Segments: ${(t.segments || t.aiTriage?.segments || []).join(', ')} | Summary: ${
          t.aiTriage?.summary || t.snippet || ''
        } | Event: ${t.aiTriage?.extractedEvent?.title || t.aiTriage?.extractedEvents?.[0]?.title || 'None'}`
    )
    .join('\n');

  const genai = getGenAI();
  if (genai && threads.length > 0) {
    try {
      const response = await genai.models.generateContent({
        model: process.env.GEMINI_MODEL || MODEL_NAME || 'gemini-2.5-flash',
        contents: `You are an intelligent Executive Inbox Copilot. Answer the user's question concisely based ONLY on the inbox threads below. Cite relevant thread subjects in your answer.\n\nInbox Threads:\n${contextBlock}\n\nQuestion: ${question}`
      });

      const answerText = response?.text?.trim();
      if (answerText) {
        const referencedThreads = threads
          .filter((t) =>
            answerText.toLowerCase().includes((t.subject || '').toLowerCase().slice(0, 12))
          )
          .slice(0, 4)
          .map((t) => ({
            _id: t._id,
            subject: t.subject,
            responsibility: t.replyResponsibility || t.aiTriage?.responsibility
          }));

        return {
          answer: answerText,
          referencedThreads,
          source: 'GEMINI'
        };
      }
    } catch (err) {
      console.warn('Gemini Q&A fallback triggered:', err.message);
    }
  }

  // Deterministic smart search fallback
  const qLower = (question || '').toLowerCase();
  const clientThreads = threads.filter(
    (t) =>
      t.replyResponsibility === 'CLIENT_TO_REPLY' ||
      t.aiTriage?.responsibility === 'CLIENT_TO_REPLY'
  );
  const paThreads = threads.filter(
    (t) =>
      t.replyResponsibility === 'ASSISTANT_TO_REPLY' ||
      t.aiTriage?.responsibility === 'ASSISTANT_TO_REPLY'
  );
  const meetingThreads = threads.filter(
    (t) =>
      t.aiTriage?.extractedEvent?.title ||
      t.aiTriage?.extractedEvents?.[0]?.title ||
      (t.segments || []).includes('MEETINGS_APPOINTMENTS') ||
      (t.aiTriage?.segments || []).includes('Meetings')
  );

  let answer = '';
  let matched = [];

  if (qLower.includes('client') || qLower.includes('executive') || qLower.includes('urgent')) {
    matched = clientThreads;
    answer =
      clientThreads.length > 0
        ? `There are ${clientThreads.length} thread(s) requiring direct Executive/Client input:\n` +
          clientThreads
            .map(
              (t) =>
                `• ${t.subject} — ${
                  t.aiTriage?.whyClientNeeded || t.aiTriage?.summary || 'Needs executive decision'
                }`
            )
            .join('\n')
        : 'There are currently 0 threads waiting on the Executive.';
  } else if (
    qLower.includes('meeting') ||
    qLower.includes('calendar') ||
    qLower.includes('schedule')
  ) {
    matched = meetingThreads;
    answer =
      meetingThreads.length > 0
        ? `Found ${meetingThreads.length} meeting-related thread(s):\n` +
          meetingThreads
            .map(
              (t) =>
                `• ${t.subject} (${
                  t.aiTriage?.extractedEvent?.title ||
                  t.aiTriage?.extractedEvents?.[0]?.title ||
                  'Scheduling discussion'
                })`
            )
            .join('\n')
        : 'No upcoming meetings were found in the current inbox.';
  } else {
    matched = threads.slice(0, 4);
    answer = `Inbox Summary: ${threads.length} total threads (${clientThreads.length} Client to Reply, ${paThreads.length} PA to Reply, ${meetingThreads.length} Meetings). Top active items include: ${matched
      .map((t) => `"${t.subject}"`)
      .join(', ')}.`;
  }

  return {
    answer,
    referencedThreads: matched.slice(0, 4).map((t) => ({
      _id: t._id,
      subject: t.subject,
      responsibility: t.replyResponsibility || t.aiTriage?.responsibility
    })),
    source: 'FALLBACK'
  };
};

/**
 * Simulate an incoming email and run live AI triage on it
 */
exports.simulateIncomingEmail = async ({
  workspaceId,
  senderName,
  senderEmail,
  subject,
  body
}) => {
  const now = new Date();

  // Look up existing connected account if available
  const account = await ConnectedAccount.findOne({ workspaceId }).lean();

  let triageResult = null;

  try {
    if (typeof analyzeEmailThread === 'function') {
      triageResult = await analyzeEmailThread({
        clientName: account?.clientName || 'Executive',
        subject,
        messages: [
          {
            sender: { name: senderName, email: senderEmail },
            senderName,
            senderEmail,
            bodyPlain: body,
            body,
            sentByRole: 'EXTERNAL',
            receivedAt: now
          }
        ]
      });
    }
  } catch (err) {
    console.warn('Triage fallback used during simulation:', err.message);
  }

  if (!triageResult) {
    triageResult = fallbackRuleBasedTriage({
      subject,
      messages: [{ bodyPlain: body }]
    });
  }

  const responsibility =
    triageResult.replyResponsibility ||
    triageResult.responsibility ||
    'ASSISTANT_TO_REPLY';

  const confidence =
    triageResult.confidenceScore !== undefined
      ? triageResult.confidenceScore
      : triageResult.confidence !== undefined
      ? triageResult.confidence
      : 0.9;

  const segments =
    triageResult.segments && triageResult.segments.length > 0
      ? triageResult.segments
      : ['ACTION_REQUIRED'];

  const extractedEvents = triageResult.extractedEvents || [];
  const extractedEvent =
    triageResult.extractedEvent || (extractedEvents.length > 0 ? extractedEvents[0] : null);

  const formattedTriage = {
    responsibility,
    replyResponsibility: responsibility,
    confidenceScore: confidence,
    confidence,
    summary: triageResult.summary || body.slice(0, 140),
    keyPoints: triageResult.keyPoints || [triageResult.summary || subject],
    whyClientNeeded: triageResult.whyClientNeeded || null,
    reasoning: triageResult.reasoning || 'Triaged via AI pipeline.',
    segments,
    extractedEvents,
    extractedEvent,
    lastAnalyzedAt: now
  };

  const newThread = await EmailThread.create({
    workspaceId,
    accountId: account?._id,
    subject,
    snippet: body.slice(0, 160),
    participants: [
      {
        name: senderName,
        email: senderEmail,
        roleInThread: 'SENDER',
        role: 'EXTERNAL'
      }
    ],
    status: 'ACTIVE',
    isUnread: true,
    isImportant: responsibility === 'CLIENT_TO_REPLY',
    isStarred: responsibility === 'CLIENT_TO_REPLY',
    replyResponsibility: responsibility,
    segments,
    lastMessageAt: now,
    aiTriage: formattedTriage
  });

  await EmailMessage.create({
    threadId: newThread._id,
    workspaceId,
    sender: { name: senderName, email: senderEmail },
    senderName,
    senderEmail,
    sentByRole: 'EXTERNAL',
    bodyPlain: body,
    body,
    receivedAt: now,
    sentAt: now
  });

  return newThread;
};
