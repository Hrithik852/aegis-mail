# Phase 3C: Minimalist Client Portal & Bi-Directional Delegation Sync

**Status:** Ready for Implementation  
**Prerequisites:** Phase 3A & Phase 3B (100% Complete)  
**Scope:** Executive Client API Endpoints (`GET /api/v1/client/threads`, `PATCH /api/v1/client/threads/:id/action`) + Minimalist React Client Portal UI (`ClientPortalPage`, `ClientWelcomeHeader`, `ClientDecisionCard`, `DelegateToAssistantForm`, `ClientThreadDrawer`).

---

## 1. Backend Implementation

### 1.1 `backend/src/controllers/client.controller.js`
Creates the controller to fetch strictly `CLIENT_TO_REPLY` threads (plus workspace PA-handled counters) and execute client actions (`MARK_HANDLED` or `DELEGATE_TO_ASSISTANT`), persisting delegation notes into the `EmailMessage` collection.

```javascript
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
    'aiTriage.responsibility': 'CLIENT_TO_REPLY',
    status: { $nin: ['RESOLVED', 'ARCHIVED'] }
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
        { 'aiTriage.responsibility': { $in: ['ASSISTANT_TO_REPLY', 'NO_REPLY_NEEDED'] } },
        { status: 'RESOLVED' }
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
    thread.clientResolution = {
      action: 'MARK_HANDLED',
      resolvedAt: new Date(),
      note: clientNote || 'Marked handled by Executive'
    };
    if (thread.aiTriage) {
      thread.aiTriage.responsibility = 'NO_REPLY_NEEDED';
    }
  } else if (action === 'DELEGATE_TO_ASSISTANT') {
    if (thread.aiTriage) {
      thread.aiTriage.responsibility = 'ASSISTANT_TO_REPLY';
    }
    thread.status = 'OPEN';
    thread.clientResolution = {
      action: 'DELEGATE_TO_ASSISTANT',
      delegatedAt: new Date(),
      note: clientNote || 'Handed back to PA for execution.'
    };

    // Persist the delegation note in EmailMessage collection so it appears in the timeline
    if (clientNote && clientNote.trim()) {
      await EmailMessage.create({
        threadId: thread._id,
        workspaceId: req.user.workspaceId,
        senderName: req.user.name || 'Executive Client',
        senderEmail: req.user.email || 'client@workspace.local',
        sentByRole: 'CLIENT',
        body: `[Executive Delegation Note]: ${clientNote.trim()}`,
        sentAt: new Date()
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
```

---

### 1.2 `backend/src/routes/client.routes.js`
Defines the protected client routes.

```javascript
const express = require('express');
const router = express.Router();
const { getClientThreads, handleClientAction } = require('../controllers/client.controller');
const { protect } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');

router.use(protect);
router.use(requireRole(['CLIENT', 'ASSISTANT']));

router.get('/threads', getClientThreads);
router.patch('/threads/:id/action', handleClientAction);

exports.router = router;
```

---

### 1.3 Mount in `backend/src/app.js`
Ensure the client router is mounted alongside your existing Phase 3A/3B routes in `backend/src/app.js`:

```javascript
app.use('/api/v1/client', require('./routes/client.routes').router);
```

---

## 2. Frontend Minimalist Client Portal Implementation

### 2.1 `frontend/src/components/client/ClientWelcomeHeader.jsx`
Displays the executive greeting, live counters (`X need your input • Y handled by PA & AI`), and a manual feed refresh button.

```jsx
import React from 'react';
import { Sparkles, CheckCircle2, Clock, RefreshCw } from 'lucide-react';

export default function ClientWelcomeHeader({
  userName = 'Executive',
  needInputCount = 0,
  handledByPACount = 0,
  onRefresh,
  isRefreshing = false
}) {
  const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <header className="mb-8 border-b border-slate-200 dark:border-slate-800 pb-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 text-xs font-medium mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Executive Decision Feed</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
            {greeting()}, {userName.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Your assistant and AI triage have filtered out the noise. Only high-leverage items requiring your direct input appear below.
          </p>
        </div>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="self-start sm:self-center inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Refresh Feed</span>
        </button>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-sm font-medium">
          <Clock className="w-4 h-4 shrink-0" />
          <span>
            <strong>{needInputCount}</strong> {needInputCount === 1 ? 'item needs' : 'items need'} your input
          </span>
        </div>

        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-sm font-medium">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            <strong>{handledByPACount}</strong> handled by PA & AI
          </span>
        </div>
      </div>
    </header>
  );
}
```

---

### 2.2 `frontend/src/components/client/DelegateToAssistantForm.jsx`
Provides quick-reply direction chips and an inline note input for handing a thread back to the Assistant.

```jsx
import React, { useState } from 'react';
import { Send, X } from 'lucide-react';

const QUICK_DIRECTIONS = [
  'Decline politely — bandwidth full this quarter.',
  'Accept and schedule a 30-min intro call next week.',
  'Draft a reply requesting the full data room first.'
];

export default function DelegateToAssistantForm({ onSubmit, onCancel, isSubmitting }) {
  const [note, setNote] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit(note.trim() || 'Handed back to PA for follow-up.');
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/90 border border-violet-500/30 space-y-3"
    >
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold uppercase tracking-wider text-violet-600 dark:text-violet-400">
          Instructions for Your Assistant (PA)
        </label>
        <button
          type="button"
          onClick={onCancel}
          className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
          aria-label="Cancel delegation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {QUICK_DIRECTIONS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => setNote(preset)}
            className="text-left text-xs px-2.5 py-1 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-violet-400 transition cursor-pointer"
          >
            {preset}
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Tell your PA how to handle this (e.g., 'Push to Friday at 2pm' or 'Ask legal to review section 4')..."
        className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-500"
        autoFocus
      />

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-violet-600 hover:bg-violet-500 text-white shadow-sm transition disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSubmitting ? 'Handing Off...' : 'Send to Assistant'}</span>
        </button>
      </div>
    </form>
  );
}
```

---

### 2.3 `frontend/src/components/client/ClientDecisionCard.jsx`
Displays the executive summary card, the amber "Why Your Input Is Needed" callout, proposed calendar events, and 1-click actions (`Mark Handled`, `Hand Off to PA`, `Read Original Thread`).

```jsx
import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  Forward,
  Eye,
  Calendar
} from 'lucide-react';
import SegmentChip from '../ui/SegmentChip';
import DelegateToAssistantForm from './DelegateToAssistantForm';

export default function ClientDecisionCard({
  thread,
  onMarkHandled,
  onDelegate,
  onInspectThread
}) {
  const [showDelegateForm, setShowDelegateForm] = useState(false);
  const [busyAction, setBusyAction] = useState(null);

  const triage = thread.aiTriage || {};
  const summary =
    triage.summary ||
    thread.snippet ||
    'Executive review requested for this conversation.';
  const whyClientNeeded =
    triage.whyClientNeeded ||
    triage.reasoning ||
    'Requires direct executive sign-off or strategic decision.';
  const segments = triage.segments || (triage.segment ? [triage.segment] : ['Important']);
  const primarySender =
    thread.participants?.[0]?.name ||
    thread.senderName ||
    thread.from?.name ||
    'External Contact';
  const primaryEmail =
    thread.participants?.[0]?.email ||
    thread.senderEmail ||
    thread.from?.email ||
    '';

  const handleMarkDone = async () => {
    setBusyAction('MARK_HANDLED');
    try {
      await onMarkHandled(thread._id);
    } finally {
      setBusyAction(null);
    }
  };

  const handleDelegateSubmit = async (note) => {
    setBusyAction('DELEGATE');
    try {
      await onDelegate(thread._id, note);
      setShowDelegateForm(false);
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <article className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition">
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-slate-800 dark:text-slate-200">
            {primarySender}
          </span>
          {primaryEmail && <span>({primaryEmail})</span>}
          <span>•</span>
          <span>
            {new Date(thread.lastMessageAt || thread.updatedAt || Date.now()).toLocaleDateString(
              undefined,
              { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {segments.map((seg) => (
            <SegmentChip key={seg} segment={seg} />
          ))}
        </div>
      </div>

      {/* Subject */}
      <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
        {thread.subject}
      </h2>

      {/* AI Executive Summary */}
      <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
        {summary}
      </p>

      {/* Why Your Reply Is Needed Callout */}
      <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3.5 mb-4 flex items-start gap-3">
        <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed">
          <span className="font-semibold text-amber-800 dark:text-amber-300 uppercase tracking-wider block mb-0.5">
            Why Your Input Is Needed
          </span>
          <span className="text-amber-900/90 dark:text-amber-200/90">
            {whyClientNeeded}
          </span>
        </div>
      </div>

      {/* Extracted Meeting / Calendar Pill if present */}
      {triage.extractedEvent?.title && (
        <div className="mb-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-sky-500/10 text-sky-700 dark:text-sky-300 text-xs font-medium">
          <Calendar className="w-3.5 h-3.5" />
          <span>
            Proposed Event: <strong>{triage.extractedEvent.title}</strong>
            {triage.extractedEvent.startTime
              ? ` (${new Date(triage.extractedEvent.startTime).toLocaleString()})`
              : ''}
          </span>
        </div>
      )}

      {/* Action Bar */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkDone}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{busyAction === 'MARK_HANDLED' ? 'Marking...' : 'Mark Handled'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowDelegateForm((prev) => !prev)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border border-violet-500/30 bg-violet-500/10 hover:bg-violet-500/20 text-violet-700 dark:text-violet-300 transition disabled:opacity-50 cursor-pointer"
          >
            <Forward className="w-4 h-4" />
            <span>Hand Off to PA</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onInspectThread(thread._id)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5" />
          <span>Read Original Thread</span>
        </button>
      </div>

      {/* Inline Delegation Note Drawer */}
      {showDelegateForm && (
        <DelegateToAssistantForm
          onSubmit={handleDelegateSubmit}
          onCancel={() => setShowDelegateForm(false)}
          isSubmitting={busyAction === 'DELEGATE'}
        />
      )}
    </article>
  );
}
```

---

### 2.4 `frontend/src/components/client/ClientThreadDrawer.jsx`
Slide-over drawer allowing the executive to inspect the full chronological email timeline on demand.

```jsx
import React, { useEffect, useState } from 'react';
import { X, Mail } from 'lucide-react';
import { apiRequest } from '../../services/api.client';
import MessageTimeline from '../assistant/MessageTimeline';

export default function ClientThreadDrawer({ threadId, onClose }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!threadId) return;
    let isMounted = true;
    setLoading(true);
    setError(null);

    apiRequest(`/threads/${threadId}`)
      .then((res) => {
        if (!isMounted) return;
        const payload = res.data || res;
        setDetail(payload);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || 'Could not load thread messages.');
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [threadId]);

  if (!threadId) return null;

  const thread = detail?.thread || detail;
  const messages = detail?.messages || thread?.messages || [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-950 h-full shadow-2xl border-l border-slate-200 dark:border-slate-800 flex flex-col">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100 font-semibold">
            <Mail className="w-4 h-4 text-violet-500" />
            <span className="truncate max-w-md">
              {thread?.subject || 'Original Email Thread'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drawer Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="text-sm text-slate-500 dark:text-slate-400 animate-pulse">
              Loading full conversation history...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm">
              {error}
            </div>
          )}

          {!loading && !error && (
            <MessageTimeline messages={messages} />
          )}
        </div>
      </div>
    </div>
  );
}
```

---

### 2.5 `frontend/src/pages/ClientPortalPage.jsx`
The minimalist single-column executive decision portal. Replaces the Phase 3A stub.

```jsx
import React, { useState, useEffect, useCallback } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../services/api.client';
import PrototypeRoleSwitcherBar from '../components/layout/PrototypeRoleSwitcherBar';
import ClientWelcomeHeader from '../components/client/ClientWelcomeHeader';
import ClientDecisionCard from '../components/client/ClientDecisionCard';
import ClientThreadDrawer from '../components/client/ClientThreadDrawer';
import EmptyState from '../components/ui/EmptyState';

export default function ClientPortalPage() {
  const { user } = useAuth();
  const [threads, setThreads] = useState([]);
  const [stats, setStats] = useState({ needInputCount: 0, handledByPACount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [inspectThreadId, setInspectThreadId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const fetchClientFeed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/client/threads');
      const items = res.data || res.threads || [];
      setThreads(items);
      setStats({
        needInputCount: res.stats?.needInputCount ?? items.length,
        handledByPACount: res.stats?.handledByPACount ?? 0
      });
    } catch (err) {
      setError(err.message || 'Failed to load executive feed.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClientFeed();
  }, [fetchClientFeed]);

  const handleMarkHandled = async (threadId) => {
    // Optimistic removal
    setThreads((prev) => prev.filter((t) => t._id !== threadId));
    setStats((prev) => ({
      needInputCount: Math.max(0, prev.needInputCount - 1),
      handledByPACount: prev.handledByPACount + 1
    }));

    try {
      await apiRequest(`/client/threads/${threadId}/action`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'MARK_HANDLED' })
      });
      showToast('Marked as handled and removed from your queue.');
    } catch (err) {
      fetchClientFeed();
      setError(err.message || 'Could not mark thread handled.');
    }
  };

  const handleDelegate = async (threadId, clientNote) => {
    setThreads((prev) => prev.filter((t) => t._id !== threadId));
    setStats((prev) => ({
      needInputCount: Math.max(0, prev.needInputCount - 1),
      handledByPACount: prev.handledByPACount + 1
    }));

    try {
      await apiRequest(`/client/threads/${threadId}/action`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'DELEGATE_TO_ASSISTANT',
          clientNote
        })
      });
      showToast('Handed back to your Assistant with instructions.');
    } catch (err) {
      fetchClientFeed();
      setError(err.message || 'Could not delegate thread.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      <PrototypeRoleSwitcherBar onSyncComplete={fetchClientFeed} />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium shadow-lg">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 dark:text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <ClientWelcomeHeader
          userName={user?.name || 'Executive'}
          needInputCount={stats.needInputCount}
          handledByPACount={stats.handledByPACount}
          onRefresh={fetchClientFeed}
          isRefreshing={loading}
        />

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-48 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 animate-pulse"
              />
            ))}
          </div>
        ) : threads.length === 0 ? (
          <EmptyState
            title="You're at Inbox Zero"
            description="No emails require your direct input right now. Your Assistant and AI Triage are handling the rest."
          />
        ) : (
          <div className="space-y-5">
            {threads.map((thread) => (
              <ClientDecisionCard
                key={thread._id}
                thread={thread}
                onMarkHandled={handleMarkHandled}
                onDelegate={handleDelegate}
                onInspectThread={(id) => setInspectThreadId(id)}
              />
            ))}
          </div>
        )}
      </main>

      <ClientThreadDrawer
        threadId={inspectThreadId}
        onClose={() => setInspectThreadId(null)}
      />
    </div>
  );
}
```

---

## 3. Build & Verification Checklist

Run these commands in Windows PowerShell to verify Phase 3C end-to-end:

```powershell
# 1. Verify Backend Syntax
cd C:\Users\TUF\documents\assproject\backend
node -e "require('./src/app'); console.log('Backend OK');"

# 2. Verify Frontend Production Bundle
cd C:\Users\TUF\documents\assproject\frontend
npm run build

# 3. Commit Checkpoint to Git
cd C:\Users\TUF\documents\assproject
git add .
git commit -m "feat: complete Phase 3C Minimalist Client Portal and delegation sync"
```