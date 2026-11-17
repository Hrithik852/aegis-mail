# Phase 3D: AI Reply Drafting, Natural Language Inbox Q&A & Live Email Simulator

**Status:** Final Implementation Phase  
**Prerequisites:** Phase 3A, Phase 3B, and Phase 3C (100% Complete)  
**Scope:**
1. **Backend AI Assistant Services & Endpoints:**
   - `POST /api/v1/threads/:id/draft-reply` — Context-aware Gemini reply generation (incorporating executive delegation notes and tone controls).
   - `POST /api/v1/threads/:id/reply` — Sends the assistant/client reply, appends an `EmailMessage` to the thread timeline, and updates thread status/responsibility.
   - `POST /api/v1/ai/ask` — Natural language Q&A over the workspace inbox with cited source threads.
   - `POST /api/v1/threads/simulate` — Injects a custom or preset incoming email directly through the live Gemini AI Triage Engine for real-time demos.
2. **Frontend Interactive Components:**
   - `frontend/src/components/assistant/AIReplyComposer.jsx` — Tone-selectable AI draft generator and reply editor inside `ThreadInspector`.
   - `frontend/src/components/assistant/AskAIDrawer.jsx` — Slide-over command center copilot to ask questions across all emails and meetings.
   - `frontend/src/components/layout/SimulateEmailModal.jsx` — Interactive modal to trigger live incoming emails and watch Gemini classify them in real time.

---

## 1. Backend Implementation

### 1.1 `backend/src/services/ai-assistant.service.js`

Handles both **AI Reply Drafting** (incorporating thread history, executive delegation notes, and tone preferences) and **Natural Language Inbox Q&A** (with deterministic fallback if `GEMINI_API_KEY` is offline or rate-limited).

```javascript
const EmailThread = require('../models/EmailThread.model');
const EmailMessage = require('../models/EmailMessage.model');
const { analyzeEmailThread } = require('./ai-triage.service');

let genaiClient = null;
try {
  const { GoogleGenAI } = require('@google/genai');
  if (process.env.GEMINI_API_KEY) {
    genaiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }
} catch (err) {
  // Fallback mode if SDK or key is not configured
}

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
  const clientDelegationNote = thread.clientResolution?.note || '';
  const latestIncoming =
    [...messages].reverse().find((m) => m.sentByRole === 'EXTERNAL') ||
    messages[messages.length - 1];

  const promptText = `You are an elite Executive Assistant drafting an email reply on behalf of your executive team.
Thread Subject: ${thread.subject}
AI Triage Summary: ${thread.aiTriage?.summary || ''}
Executive Delegation Instructions: ${clientDelegationNote || 'None'}
Requested Tone: ${tone}
Additional Instructions: ${customInstructions || 'None'}

Recent Conversation History:
${messages
  .slice(-5)
  .map((m) => `[${m.sentByRole}] ${m.senderName}: ${m.body}`)
  .join('\n---\n')}

Write ONLY the body of the email reply (no subject line, no markdown code fences). Sign off professionally as ${
    user?.name || 'Executive Office'
  }.`;

  if (genaiClient) {
    try {
      const response = await genaiClient.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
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
    thread.participants?.[0]?.name ||
    'there'
  ).split(' ')[0];

  let coreBody = `Thank you for reaching out regarding "${thread.subject}". We have reviewed the details on our end.`;
  if (clientDelegationNote) {
    coreBody = `Following up on "${thread.subject}" — ${clientDelegationNote}`;
  } else if (customInstructions) {
    coreBody = `Regarding "${thread.subject}": ${customInstructions}`;
  } else if (thread.aiTriage?.extractedEvent?.title) {
    coreBody = `Thank you for the invitation to "${thread.aiTriage.extractedEvent.title}". We are confirming the calendar slot and will send over final logistics shortly.`;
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
          t.aiTriage?.responsibility
        } | Segments: ${(t.aiTriage?.segments || []).join(', ')} | Summary: ${
          t.aiTriage?.summary || t.snippet || ''
        } | Event: ${t.aiTriage?.extractedEvent?.title || 'None'}`
    )
    .join('\n');

  if (genaiClient && threads.length > 0) {
    try {
      const response = await genaiClient.models.generateContent({
        model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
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
            responsibility: t.aiTriage?.responsibility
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
    (t) => t.aiTriage?.responsibility === 'CLIENT_TO_REPLY'
  );
  const paThreads = threads.filter(
    (t) => t.aiTriage?.responsibility === 'ASSISTANT_TO_REPLY'
  );
  const meetingThreads = threads.filter(
    (t) =>
      t.aiTriage?.extractedEvent?.title ||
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
  } else if (qLower.includes('meeting') || qLower.includes('calendar') || qLower.includes('schedule')) {
    matched = meetingThreads;
    answer =
      meetingThreads.length > 0
        ? `Found ${meetingThreads.length} meeting-related thread(s):\n` +
          meetingThreads
            .map(
              (t) =>
                `• ${t.subject} (${
                  t.aiTriage?.extractedEvent?.title || 'Scheduling discussion'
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
      responsibility: t.aiTriage?.responsibility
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
  let triageResult = {
    responsibility: 'ASSISTANT_TO_REPLY',
    confidence: 0.88,
    summary: body.slice(0, 140),
    reasoning: 'Routine incoming message triaged automatically.',
    whyClientNeeded: null,
    segments: ['Action Required'],
    extractedEvent: null
  };

  if (typeof analyzeEmailThread === 'function') {
    try {
      const analyzed = await analyzeEmailThread({
        subject,
        messages: [{ senderName, senderEmail, body, sentByRole: 'EXTERNAL', sentAt: now }]
      });
      if (analyzed) triageResult = analyzed;
    } catch (err) {
      console.warn('Triage fallback used during simulation:', err.message);
    }
  }

  const newThread = await EmailThread.create({
    workspaceId,
    subject,
    snippet: body.slice(0, 160),
    participants: [{ name: senderName, email: senderEmail, role: 'EXTERNAL' }],
    status: 'OPEN',
    isUnread: true,
    isStarred: triageResult.responsibility === 'CLIENT_TO_REPLY',
    lastMessageAt: now,
    aiTriage: triageResult
  });

  await EmailMessage.create({
    threadId: newThread._id,
    workspaceId,
    senderName,
    senderEmail,
    sentByRole: 'EXTERNAL',
    body,
    sentAt: now
  });

  return newThread;
};
```

---

### 1.2 `backend/src/controllers/ai.controller.js`

Exposes controllers for generating reply drafts, sending replies, asking natural language inbox questions, and simulating incoming emails.

```javascript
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
    .sort({ sentAt: 1, createdAt: 1 })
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

  const message = await EmailMessage.create({
    threadId: thread._id,
    workspaceId: req.user.workspaceId,
    senderName: req.user.name || 'Executive Assistant',
    senderEmail: req.user.email || 'assistant@workspace.local',
    sentByRole: req.user.activeRole || req.user.role || 'ASSISTANT',
    body: body.trim(),
    sentAt: new Date()
  });

  thread.lastMessageAt = new Date();
  thread.isUnread = false;

  if (markResolved) {
    thread.status = 'RESOLVED';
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
    senderName: senderName || ' Sequoia Partner',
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
```

---

### 1.3 `backend/src/routes/ai.routes.js` & Route Wiring

Create `backend/src/routes/ai.routes.js`:

```javascript
const express = require('express');
const router = express.Router();
const {
  askInboxCopilot,
  simulateEmail,
  draftThreadReply,
  sendThreadReply
} = require('../controllers/ai.controller');
const { protect } = require('../middlewares/auth.middleware');

router.use(protect);

// Copilot Q&A & Live Email Simulator
router.post('/ask', askInboxCopilot);
router.post('/simulate-email', simulateEmail);

// Thread Reply Drafting & Sending aliases
router.post('/threads/:id/draft-reply', draftThreadReply);
router.post('/threads/:id/reply', sendThreadReply);

exports.router = router;
```

Also add these two routes inside your existing **`backend/src/routes/thread.routes.js`** (right below `reanalyze`):

```javascript
const { draftThreadReply, sendThreadReply } = require('../controllers/ai.controller');

router.post('/:id/draft-reply', draftThreadReply);
router.post('/:id/reply', sendThreadReply);
```

And mount `/api/v1/ai` inside **`backend/src/app.js`**:

```javascript
app.use('/api/v1/ai', require('./routes/ai.routes').router);
```

---

## 2. Frontend Implementation

### 2.1 `frontend/src/components/assistant/AIReplyComposer.jsx`

Provides a 1-click Gemini Draft generator with tone selection (`Concise Executive`, `Warm & Diplomatic`, `Firm Decline`), automatic detection of Client Delegation notes, and a `Send & Resolve` button.

```jsx
import React, { useState } from 'react';
import { Sparkles, Send, CheckCircle2, RotateCcw } from 'lucide-react';
import { apiRequest } from '../../services/api.client';

const TONE_OPTIONS = [
  { id: 'CONCISE_EXECUTIVE', label: 'Concise Executive' },
  { id: 'WARM_DIPLOMATIC', label: 'Warm & Diplomatic' },
  { id: 'FIRM_DECLINE', label: 'Polite Decline' },
  { id: 'SCHEDULE_CONFIRM', label: 'Confirm Scheduling' }
];

export default function AIReplyComposer({ thread, onReplySent }) {
  const [body, setBody] = useState('');
  const [tone, setTone] = useState('CONCISE_EXECUTIVE');
  const [customInstructions, setCustomInstructions] = useState('');
  const [isDrafting, setIsDrafting] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [markResolved, setMarkResolved] = useState(true);
  const [error, setError] = useState(null);

  const delegationNote = thread?.clientResolution?.note;

  const handleGenerateDraft = async () => {
    if (!thread?._id) return;
    setIsDrafting(true);
    setError(null);
    try {
      const res = await apiRequest(`/threads/${thread._id}/draft-reply`, {
        method: 'POST',
        body: JSON.stringify({ tone, customInstructions })
      });
      const payload = res.data || res;
      setBody(payload.draft || '');
    } catch (err) {
      setError(err.message || 'Failed to generate AI draft.');
    } finally {
      setIsDrafting(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!body.trim() || !thread?._id) return;
    setIsSending(true);
    setError(null);
    try {
      const res = await apiRequest(`/threads/${thread._id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ body, markResolved })
      });
      setBody('');
      setCustomInstructions('');
      if (onReplySent) {
        onReplySent(res.data || res);
      }
    } catch (err) {
      setError(err.message || 'Failed to send reply.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="mt-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-violet-500" />
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
            AI Reply Composer
          </h3>
        </div>

        {/* Tone Selector Pills */}
        <div className="flex flex-wrap items-center gap-1">
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTone(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                tone === opt.id
                  ? 'bg-violet-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Client Delegation Guidance Banner if present */}
      {delegationNote && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-violet-500/10 border border-violet-500/20 text-xs text-violet-700 dark:text-violet-300">
          <strong>Using Executive Guidance:</strong> "{delegationNote}"
        </div>
      )}

      {/* Optional Prompt Instruction Input + Generate Button */}
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <input
          type="text"
          value={customInstructions}
          onChange={(e) => setCustomInstructions(e.target.value)}
          placeholder="Optional: Add specific guidance (e.g., 'Offer Tuesday at 3pm EST')..."
          className="flex-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />
        <button
          type="button"
          onClick={handleGenerateDraft}
          disabled={isDrafting}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition disabled:opacity-50 cursor-pointer shrink-0"
        >
          {isDrafting ? (
            <>
              <RotateCcw className="w-3.5 h-3.5 animate-spin" />
              <span>Drafting...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-3.5 h-3.5" />
              <span>{body ? 'Regenerate Draft' : 'Generate AI Draft'}</span>
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
          {error}
        </div>
      )}

      <form onSubmit={handleSendReply} className="space-y-3">
        <textarea
          rows={5}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Click 'Generate AI Draft' above or write your reply directly..."
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer">
            <input
              type="checkbox"
              checked={markResolved}
              onChange={(e) => setMarkResolved(e.target.checked)}
              className="rounded border-slate-300 text-violet-600 focus:ring-violet-500"
            />
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              Mark thread as Resolved on send
            </span>
          </label>

          <button
            type="submit"
            disabled={isSending || !body.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isSending ? 'Sending...' : 'Send Reply'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
```

---

### 2.2 `frontend/src/components/assistant/AskAIDrawer.jsx`

A slide-over Inbox Copilot drawer where the Assistant or Executive can ask natural language questions across all emails and click cited threads.

```jsx
import React, { useState } from 'react';
import { Sparkles, X, Send, ArrowUpRight } from 'lucide-react';
import { apiRequest } from '../../services/api.client';

const SAMPLE_QUESTIONS = [
  'Which emails urgently need the Client to reply today?',
  'Summarize all upcoming meetings and dinner invites.',
  'Are there any pending term sheet or board voting deadlines?'
];

export default function AskAIDrawer({ isOpen, onClose, onSelectThread }) {
  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAsk = async (queryText) => {
    const q = (queryText ?? question).trim();
    if (!q || loading) return;

    setQuestion('');
    setHistory((prev) => [...prev, { role: 'user', text: q }]);
    setLoading(true);

    try {
      const res = await apiRequest('/ai/ask', {
        method: 'POST',
        body: JSON.stringify({ question: q })
      });
      const payload = res.data || res;
      setHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: payload.answer,
          referencedThreads: payload.referencedThreads || []
        }
      ]);
    } catch (err) {
      setHistory((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err.message || 'Unable to query inbox right now.',
          referencedThreads: []
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-md bg-white dark:bg-slate-950 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-violet-600/10 flex items-center justify-center text-violet-600 dark:text-violet-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ask Inbox Copilot
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Natural language Q&A across all triaged threads
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Chat Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {history.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Try asking:
              </p>
              {SAMPLE_QUESTIONS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => handleAsk(sample)}
                  className="w-full text-left text-xs p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-violet-500/50 bg-slate-50/60 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 transition cursor-pointer"
                >
                  "{sample}"
                </button>
              ))}
            </div>
          )}

          {history.map((item, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${
                item.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-line ${
                  item.role === 'user'
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-800'
                }`}
              >
                {item.text}
              </div>

              {item.referencedThreads?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {item.referencedThreads.map((t) => (
                    <button
                      key={t._id}
                      type="button"
                      onClick={() => {
                        if (onSelectThread) onSelectThread(t._id);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-500/10 border border-violet-500/20 text-[11px] font-medium text-violet-700 dark:text-violet-300 hover:bg-violet-500/20 cursor-pointer"
                    >
                      <span className="truncate max-w-[180px]">{t.subject}</span>
                      <ArrowUpRight className="w-3 h-3 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="text-xs text-slate-400 animate-pulse">
              Analyzing workspace threads...
            </div>
          )}
        </div>

        {/* Input Footer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAsk();
          }}
          className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your inbox..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-violet-500"
          />
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="p-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
```

---

### 2.3 `frontend/src/components/layout/SimulateEmailModal.jsx`

Allows you (or a hackathon/demo judge) to inject a live incoming email with 1 click and watch Gemini classify its responsibility (`CLIENT_TO_REPLY`, `ASSISTANT_TO_REPLY`, `NO_REPLY_NEEDED`, or `NEEDS_REVIEW`) in real time.

```jsx
import React, { useState } from 'react';
import { X, Sparkles, MailPlus } from 'lucide-react';
import { apiRequest } from '../../services/api.client';

const PRESET_SCENARIOS = [
  {
    label: 'Board Term Sheet (Client to Reply)',
    senderName: 'Roelof Botha (Sequoia)',
    senderEmail: 'rbotha@sequoiacap.com',
    subject: 'URGENT: Final Series B Valuation Cap Sign-off Needed by 5 PM',
    body: 'Elena — We need your personal sign-off on Clause 4.2 regarding the $180M post-money valuation cap and board seat allocation before legal circulates the execution copy today at 5 PM PST.'
  },
  {
    label: 'Podcast Scheduling (PA to Reply)',
    senderName: 'Lex Fridman Producer',
    senderEmail: 'booking@lexfridman.com',
    subject: 'Scheduling 45-min pre-interview logistics call next Thursday',
    body: 'Hi team, could Elena’s assistant send over 3 time slots next Thursday or Friday afternoon for a quick 20-minute audio check and calendar lock?'
  },
  {
    label: 'AWS Invoice Receipt (No Reply Needed)',
    senderName: 'Amazon Web Services Billing',
    senderEmail: 'no-reply@amazonaws.com',
    subject: 'Your November AWS Cloud Infrastructure Invoice (#INV-99412) is paid',
    body: 'This is an automated receipt confirming your auto-pay charge of $4,218.40 USD succeeded. No action is required.'
  }
];

export default function SimulateEmailModal({ isOpen, onClose, onSimulated }) {
  const [senderName, setSenderName] = useState(PRESET_SCENARIOS[0].senderName);
  const [senderEmail, setSenderEmail] = useState(PRESET_SCENARIOS[0].senderEmail);
  const [subject, setSubject] = useState(PRESET_SCENARIOS[0].subject);
  const [body, setBody] = useState(PRESET_SCENARIOS[0].body);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const applyPreset = (preset) => {
    setSenderName(preset.senderName);
    setSenderEmail(preset.senderEmail);
    setSubject(preset.subject);
    setBody(preset.body);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiRequest('/ai/simulate-email', {
        method: 'POST',
        body: JSON.stringify({ senderName, senderEmail, subject, body })
      });
      if (onSimulated) onSimulated(res.data || res);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to simulate email.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <MailPlus className="w-5 h-5 text-violet-500" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Simulate Incoming Email (Live AI Triage)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 1-Click Scenario Presets */}
        <div className="mb-4">
          <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
            1-Click Demo Presets
          </span>
          <div className="flex flex-wrap gap-1.5">
            {PRESET_SCENARIOS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => applyPreset(p)}
                className="text-xs px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-violet-500 transition cursor-pointer"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mb-3 p-2.5 rounded-lg bg-rose-500/10 text-rose-600 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sender Name
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Sender Email
              </label>
              <input
                type="email"
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Subject Line
            </label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              Email Body
            </label>
            <textarea
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              required
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-3 text-xs text-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white shadow-sm disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{submitting ? 'Triaging with Gemini...' : 'Inject & Run AI Triage'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
```

---

### 2.4 Mount `AIReplyComposer` Inside `ThreadInspector.jsx`

In `frontend/src/components/assistant/ThreadInspector.jsx`, replace the Phase 3B reply composer teaser with the live `AIReplyComposer`:

```jsx
// 1. Add import at the top of ThreadInspector.jsx:
import AIReplyComposer from './AIReplyComposer';

// 2. Place <AIReplyComposer /> right below <MessageTimeline messages={messages} />:
<AIReplyComposer
  thread={thread}
  onReplySent={() => {
    if (onThreadUpdated) onThreadUpdated();
  }}
/>
```

---

## 3. Final Verification & End-to-End Smoke Test

Run these commands in Windows PowerShell to verify your completed application:

```powershell
# 1. Verify Backend Syntax & New AI Routes
cd C:\Users\TUF\documents\assproject\backend
node -e "require('./src/app'); console.log('Phase 3D Backend OK');"

# 2. Verify Frontend Production Bundle
cd C:\Users\TUF\documents\assproject\frontend
npm run build

# 3. Commit Completed Project to Git
cd C:\Users\TUF\documents\assproject
git add .
git commit -m "feat: complete Phase 3D AI Reply Composer, Inbox Copilot Q&A, and Email Simulator"
```