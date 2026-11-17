const mongoose = require('mongoose');
const EmailThread = require('../models/EmailThread.model');
const EmailMessage = require('../models/EmailMessage.model');
const { analyzeThread } = require('./ai-triage.service');

const SAMPLE_THREADS = [
  {
    externalThreadId: 'seed-thread-001',
    subject: 'Series B Term Sheet Revisions — Board Seat Clause',
    snippet: 'Sarah Chen: "Alex, we need your direct sign-off on the revised board observer clause before Thursday."',
    participants: [
      { name: 'Sarah Chen', email: 'sarah.chen@sequoia-sim.com', roleInThread: 'SENDER' },
      { name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', roleInThread: 'RECIPIENT' },
      { name: 'Elena Rostova', email: 'elena.pa@apexventures.io', roleInThread: 'CC' },
    ],
    messages: [
      {
        sender: { name: 'Sarah Chen', email: 'sarah.chen@sequoia-sim.com' },
        recipients: [{ name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', type: 'TO' }],
        bodyPlain:
          'Alex,\n\nFollowing our partners meeting yesterday, we updated Section 4.2 regarding the series B board composition. As lead investor, we require your explicit agreement to maintain 2 founder seats and 1 independent observer.\n\nPlease review and reply with your approval so counsel can distribute the final signature packet before Thursday noon.\n\nBest,\nSarah Chen\nGeneral Partner, Sequoia Capital',
        receivedAt: new Date(Date.now() - 3600000 * 3),
      },
      {
        sender: { name: 'Sarah Chen', email: 'sarah.chen@sequoia-sim.com' },
        recipients: [{ name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', type: 'TO' }],
        bodyPlain:
          'Alex — following up on this. We have our internal deadline approaching tomorrow at 12 PM PST. Can you confirm the founder seat count?',
        receivedAt: new Date(Date.now() - 3600000 * 1),
      },
    ],
    expectedResponsibility: 'CLIENT_TO_REPLY',
    expectedSegments: ['ACTION_REQUIRED', 'IMPORTANT'],
    whyClientNeeded: 'Requires CEO governance authority and legal term sheet sign-off.',
    confidenceScore: 0.95,
    summary: 'Lead investor Sarah Chen requests CEO Alex Rivera approval on Series B board observer clause by Thursday.',
    isImportant: true,
    isUnread: true,
  },
  {
    externalThreadId: 'seed-thread-002',
    subject: 'Rescheduling Q4 Advisory Sync with Marcus Vance',
    snippet: 'Marcus Vance: "Elena, I have a conflict on Tuesday at 2 PM. Can we move to Wednesday afternoon?"',
    participants: [
      { name: 'Marcus Vance', email: 'marcus.vance@vanceadvisory.com', roleInThread: 'SENDER' },
      { name: 'Elena Rostova', email: 'elena.pa@apexventures.io', roleInThread: 'RECIPIENT' },
      { name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', roleInThread: 'CC' },
    ],
    messages: [
      {
        sender: { name: 'Elena Rostova', email: 'elena.pa@apexventures.io' },
        recipients: [{ name: 'Marcus Vance', email: 'marcus.vance@vanceadvisory.com', type: 'TO' }],
        bodyPlain: 'Hi Marcus,\n\nReaching out on behalf of Alex to lock in our Q4 strategic advisory session. Does Tuesday at 2 PM PST work on your calendar?\n\nBest,\nElena',
        receivedAt: new Date(Date.now() - 3600000 * 24),
      },
      {
        sender: { name: 'Marcus Vance', email: 'marcus.vance@vanceadvisory.com' },
        recipients: [{ name: 'Elena Rostova', email: 'elena.pa@apexventures.io', type: 'TO' }],
        bodyPlain:
          'Hi Elena,\n\nA conflict came up with an overseas board meeting on Tuesday. Could we do Wednesday between 2:00 PM and 4:30 PM instead? 45 minutes should be plenty.\n\nThanks,\nMarcus',
        receivedAt: new Date(Date.now() - 3600000 * 2),
      },
    ],
    expectedResponsibility: 'ASSISTANT_TO_REPLY',
    expectedSegments: ['MEETINGS_APPOINTMENTS', 'ACTION_REQUIRED'],
    whyClientNeeded: null,
    confidenceScore: 0.92,
    summary: 'Marcus Vance requested moving the Q4 advisory call from Tuesday to Wednesday afternoon.',
    isImportant: false,
    isUnread: true,
    extractedEvents: [
      {
        title: 'Q4 Advisory Sync with Marcus Vance',
        startTime: new Date(Date.now() + 3600000 * 48),
        endTime: new Date(Date.now() + 3600000 * 49),
        locationOrLink: 'https://meet.google.com/q4-advisory-vance',
        confidence: 0.9,
      },
    ],
  },
  {
    externalThreadId: 'seed-thread-003',
    subject: 'Stripe Billing: Invoice #INV-2026-8841 Paid',
    snippet: 'Stripe: "Your payment of $1,420.00 for the Apex Ventures monthly cloud subscription has processed."',
    participants: [
      { name: 'Stripe Notifications', email: 'invoices@stripe.com', roleInThread: 'SENDER' },
      { name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', roleInThread: 'RECIPIENT' },
    ],
    messages: [
      {
        sender: { name: 'Stripe Notifications', email: 'invoices@stripe.com' },
        recipients: [{ name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', type: 'TO' }],
        bodyPlain:
          'Invoice #INV-2026-8841\nAmount Paid: $1,420.00 USD\nPayment Method: Visa ending in 4242\nStatus: Paid successfully\n\nNo further action is required on your account. Thank you for your business.',
        receivedAt: new Date(Date.now() - 3600000 * 8),
      },
    ],
    expectedResponsibility: 'NO_REPLY_NEEDED',
    expectedSegments: ['GENERAL'],
    whyClientNeeded: null,
    confidenceScore: 0.98,
    summary: 'Automated receipt confirming $1,420 payment for cloud infrastructure.',
    isImportant: false,
    isUnread: false,
  },
  {
    externalThreadId: 'seed-thread-004',
    subject: 'Confidential: Potential Talent Introduction for VP AI Role',
    snippet: 'David K.: "Alex, not sure if you remember me from Stanford, but I have a candidate who might be interested..."',
    participants: [
      { name: 'David Kim', email: 'david.kim.stealth@gmail.com', roleInThread: 'SENDER' },
      { name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', roleInThread: 'RECIPIENT' },
    ],
    messages: [
      {
        sender: { name: 'David Kim', email: 'david.kim.stealth@gmail.com' },
        recipients: [{ name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', type: 'TO' }],
        bodyPlain:
          'Hey Alex,\n\nReaching out out of the blue. An exceptional research scientist from DeepMind is considering a transition to an early-stage venture. Not sure if you are currently hiring or if Elena screens your inbox, but let me know if an intro makes sense.\n\nBest,\nDavid',
        receivedAt: new Date(Date.now() - 3600000 * 12),
      },
    ],
    expectedResponsibility: 'NEEDS_REVIEW',
    expectedSegments: ['GENERAL'],
    whyClientNeeded: 'Informal personal reach-out; Assistant should review whether Alex wants this intro.',
    confidenceScore: 0.62,
    summary: 'Informal personal inquiry from David Kim regarding a potential VP AI recruit.',
    isImportant: false,
    isUnread: true,
  },
  {
    externalThreadId: 'seed-thread-005',
    subject: 'Annual General Meeting (AGM) Notice & Formal Proxy Voting Form',
    snippet: 'Legal Council: "Notice of 2026 Annual General Meeting. Proxy votes must be cast by Friday 5 PM."',
    participants: [
      { name: 'Apex Legal & Compliance', email: 'legal@apexventures.io', roleInThread: 'SENDER' },
      { name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', roleInThread: 'RECIPIENT' },
      { name: 'Elena Rostova', email: 'elena.pa@apexventures.io', roleInThread: 'CC' },
    ],
    messages: [
      {
        sender: { name: 'Apex Legal & Compliance', email: 'legal@apexventures.io' },
        recipients: [{ name: 'Alex Rivera', email: 'alex.rivera@apexventures.io', type: 'TO' }],
        bodyPlain:
          'Dear Shareholders,\n\nPlease find attached the formal notice for the upcoming Annual General Meeting scheduled for next Friday at 10:00 AM EST.\n\nAll voting members must review the resolutions and submit their signed proxy ballots no later than this Friday at 5:00 PM EST.\n\nSincerely,\nCorporate Governance Office',
        receivedAt: new Date(Date.now() - 3600000 * 18),
      },
    ],
    expectedResponsibility: 'CLIENT_TO_REPLY',
    expectedSegments: ['ACTION_REQUIRED', 'MEETINGS_APPOINTMENTS', 'IMPORTANT'],
    whyClientNeeded: 'Formal shareholder proxy vote requires Alex Rivera personal signature.',
    confidenceScore: 0.93,
    summary: 'AGM Notice and proxy voting ballot requiring shareholder vote before Friday 5 PM.',
    isImportant: true,
    isUnread: true,
    extractedEvents: [
      {
        title: 'Annual General Meeting (AGM)',
        startTime: new Date(Date.now() + 3600000 * 96),
        endTime: new Date(Date.now() + 3600000 * 98),
        locationOrLink: 'Apex HQ Boardroom & Zoom',
        confidence: 0.95,
      },
    ],
  },
  {
    externalThreadId: 'seed-thread-006',
    subject: 'Executive Offsite Dinner Venue Proposals — Napa Valley',
    snippet: 'Napa Events Co: "Elena, here are the 3 private dining proposals with pricing for 14 guests."',
    participants: [
      { name: 'Chloe Martin (Napa Events)', email: 'chloe@napa-bespoke.com', roleInThread: 'SENDER' },
      { name: 'Elena Rostova', email: 'elena.pa@apexventures.io', roleInThread: 'RECIPIENT' },
    ],
    messages: [
      {
        sender: { name: 'Elena Rostova', email: 'elena.pa@apexventures.io' },
        recipients: [{ name: 'Chloe Martin (Napa Events)', email: 'chloe@napa-bespoke.com', type: 'TO' }],
        bodyPlain: 'Hi Chloe,\n\nLooking for a private dining space in Napa for our executive team (14 guests) on the 24th. Wine pairing required. What options do you have?\n\nElena',
        receivedAt: new Date(Date.now() - 3600000 * 30),
      },
      {
        sender: { name: 'Chloe Martin (Napa Events)', email: 'chloe@napa-bespoke.com' },
        recipients: [{ name: 'Elena Rostova', email: 'elena.pa@apexventures.io', type: 'TO' }],
        bodyPlain:
          'Hi Elena,\n\nI have secured holds on 3 private rooms:\n1. The French Laundry Courtyard ($8,500 min)\n2. Meadowood Estate Cellar ($6,200 min)\n3. Press Private Cellar ($5,000 min)\n\nPlease let me know your preferred choice by tomorrow so I can finalize the contract hold.\n\nWarmly,\nChloe',
        receivedAt: new Date(Date.now() - 3600000 * 5),
      },
    ],
    expectedResponsibility: 'ASSISTANT_TO_REPLY',
    expectedSegments: ['ACTION_REQUIRED'],
    whyClientNeeded: null,
    confidenceScore: 0.94,
    summary: 'Napa Events sent 3 venue proposals for the executive offsite dinner, awaiting PA room selection.',
    isImportant: false,
    isUnread: true,
  },
];

/**
 * Seed realistic email threads into a workspace
 */
const seedWorkspaceInbox = async ({ workspaceId, accountId, clientName }) => {
  // Clear any existing threads for this account to guarantee clean state
  await EmailMessage.deleteMany({ workspaceId });
  await EmailThread.deleteMany({ workspaceId });

  const createdThreads = [];

  for (const item of SAMPLE_THREADS) {
    const thread = await EmailThread.create({
      workspaceId,
      accountId,
      externalThreadId: item.externalThreadId,
      subject: item.subject,
      snippet: item.snippet,
      participants: item.participants,
      lastMessageAt: item.messages[item.messages.length - 1].receivedAt,
      messageCount: item.messages.length,
      isUnread: item.isUnread,
      isImportant: item.isImportant,
      status: 'ACTIVE',
      replyResponsibility: item.expectedResponsibility,
      classificationSource: 'AI',
      segments: item.expectedSegments,
      aiTriage: {
        confidenceScore: item.confidenceScore,
        summary: item.summary,
        keyPoints: [item.summary, `Assigned to: ${item.expectedResponsibility}`],
        whyClientNeeded: item.whyClientNeeded,
        reasoning: `Categorized automatically based on thread content and participant roles.`,
        extractedEvents: item.extractedEvents || [],
        lastAnalyzedAt: new Date(),
      },
    });

    for (const msg of item.messages) {
      await EmailMessage.create({
        threadId: thread._id,
        workspaceId,
        sender: msg.sender,
        recipients: msg.recipients,
        bodyPlain: msg.bodyPlain,
        isFromClientOrAssistant: msg.sender.email.includes('apexventures.io'),
        sentByRole: msg.sender.email.includes('elena')
          ? 'ASSISTANT'
          : msg.sender.email.includes('alex')
          ? 'CLIENT'
          : 'EXTERNAL',
        receivedAt: msg.receivedAt,
      });
    }

    createdThreads.push(thread);
  }

  return createdThreads;
};

module.exports = {
  SAMPLE_THREADS,
  seedWorkspaceInbox,
};
