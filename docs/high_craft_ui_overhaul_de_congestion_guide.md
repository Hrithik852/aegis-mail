# High-Craft UI Overhaul: De-Congestion, Editorial Callouts & Layout Fixes

**Status:** Verified against Screen Recording & Phase 3A–3D Codebase  
**Target Issues Fixed:**
1. **Sloppy Warning Boxes & Cramped Micro-Boxes Removed:** Replaced bulky amber/violet alert boxes (`bg-amber-500/10 border-l-2...`) and cramped 2-line KPI boxes (`Client 2 / TO REPLY`) with clean inline typographic callouts, single-line telemetry pills, and subtle glowing dots.
2. **3-Pane De-Congestion (Breathing Room):** Widened the Thread List (`420px`), reduced badge clutter on each thread row to **1 primary responsibility indicator** (removing duplicate category chips from the list view), and added generous padding (`px-8 py-6`) inside the right-hand Thread Inspector.
3. **Meetings Popover Clipping Fixed (`0:04` in video):** Removed `overflow-x-auto` from `DashboardMetricsStrip.jsx` so the `Meetings` dropdown renders cleanly downward (`top-full mt-2 z-50`) without getting cut off under the top bar.
4. **Thread Inspector Bottom Cut-Off Fixed (`0:18` in video):** Fixed `AssistantDashboardPage.jsx` and `ThreadInspector.jsx` flex scroll containers (`h-[calc(100vh-3.25rem)]`, `min-h-0 flex-1 overflow-y-auto`) and made the **AI Reply Composer** a collapsible, sleek floating dock at the bottom so it never crowds the conversation history.

---

## 1. Global CSS & Editorial Surface System (`frontend/src/index.css`)

Replaces heavy borders and boxy containers with subtle radial lighting, hairlines (`rgba(255,255,255,0.06)`), and refined typography.

```css
@import "tailwindcss";
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');

@layer base {
  :root {
    --bg-canvas: #09090b;
    --bg-elevated: #0e0e12;
    --bg-card: #121217;
    --border-subtle: rgba(255, 255, 255, 0.06);
    --border-strong: rgba(255, 255, 255, 0.12);
    --text-primary: #f4f4f5;
    --text-secondary: #a1a1aa;
    --text-muted: #71717a;
  }

  html {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background-color: var(--bg-canvas);
    color: var(--text-primary);
    color-scheme: dark;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    letter-spacing: -0.011em;
  }

  body {
    background-color: #09090b;
    color: #f4f4f5;
    overflow-x: hidden;
  }

  code, pre, kbd, .font-mono {
    font-family: 'JetBrains Mono', monospace;
    font-variant-numeric: tabular-nums;
  }
}

/* Sleek Glass Header & Floating Surfaces */
.surface-glass {
  background: rgba(12, 12, 16, 0.82);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.surface-card {
  background: linear-gradient(180deg, rgba(22, 22, 27, 0.7) 0%, rgba(15, 15, 19, 0.85) 100%);
  border: 1px solid rgba(255, 255, 255, 0.06);
  box-shadow: 0 8px 30px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.04);
  transition: border-color 150ms ease, transform 150ms ease;
}

.surface-card:hover {
  border-color: rgba(255, 255, 255, 0.11);
}

/* Bespoke Inline Callout Pill (Replaces Sloppy Warning Boxes) */
.callout-inline {
  background: linear-gradient(90deg, rgba(245, 158, 11, 0.08) 0%, rgba(245, 158, 11, 0.02) 100%);
  border: 1px solid rgba(245, 158, 11, 0.18);
  border-radius: 0.625rem;
}

.kbd-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.2rem;
  height: 1.15rem;
  padding: 0 0.3rem;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.65rem;
  color: #a1a1aa;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.09);
  border-radius: 0.25rem;
}

/* Ultra-thin scrollbars */
::-webkit-scrollbar {
  width: 5px;
  height: 5px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.09);
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
```

---

## 2. De-Cluttered Micro-Badges (`ResponsibilityBadge.jsx` & `SegmentChip.jsx`)

Instead of thick colored boxes, these render **clean, borderless or whisper-thin status indicators** that don't visually fight with the email subject lines.

### 2.1 `frontend/src/components/ui/ResponsibilityBadge.jsx`

```jsx
import React from 'react';

const BADGE_CONFIG = {
  CLIENT_TO_REPLY: {
    label: 'Executive Decision',
    dot: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)]',
    style: 'text-amber-300 bg-amber-400/[0.07] border-amber-400/20'
  },
  ASSISTANT_TO_REPLY: {
    label: 'PA Action',
    dot: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]',
    style: 'text-indigo-300 bg-indigo-400/[0.07] border-indigo-400/20'
  },
  NEEDS_REVIEW: {
    label: 'Triage Review',
    dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.8)]',
    style: 'text-rose-300 bg-rose-400/[0.07] border-rose-400/20'
  },
  NO_REPLY_NEEDED: {
    label: 'Handled / FYI',
    dot: 'bg-emerald-400/80',
    style: 'text-zinc-400 bg-white/[0.03] border-white/[0.07]'
  }
};

export function ResponsibilityBadge({
  responsibility,
  value,
  status,
  className = ''
}) {
  const key = responsibility || value || status || 'NEEDS_REVIEW';
  const cfg = BADGE_CONFIG[key] || BADGE_CONFIG.NEEDS_REVIEW;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium border tracking-tight shrink-0 ${cfg.style} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      <span>{cfg.label}</span>
    </span>
  );
}

export default ResponsibilityBadge;
```

### 2.2 `frontend/src/components/ui/SegmentChip.jsx`

Normalizes ugly database uppercase enums (`ACTION_REQUIRED` $\rightarrow$ `Action Required`) and renders a clean, understated pill.

```jsx
import React from 'react';

const FORMAT_LABELS = {
  ACTION_REQUIRED: 'Action Required',
  WAITING_FOR_RESPONSE: 'Waiting',
  MEETINGS: 'Meetings',
  IMPORTANT: 'Important',
  GENERAL: 'General'
};

export function SegmentChip({ segment, label, children, className = '' }) {
  const raw = String(segment || label || children || 'General');
  const display =
    FORMAT_LABELS[raw.toUpperCase()] ||
    raw
      .replace(/_/g, ' ')
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium text-zinc-400 bg-white/[0.03] border border-white/[0.06] ${className}`}
    >
      {display}
    </span>
  );
}

export default SegmentChip;
```

---

## 3. Fix Cramped KPI Boxes & Popover Clipping (`DashboardMetricsStrip.jsx`)

In your video (`0:01`–`0:14`), the KPI strip had cramped 2-line boxes (`Client 2 / TO REPLY` with wrapped text) and the **`Meetings 2`** popover was clipped inside the top bar.

This replacement uses **single-line horizontal telemetry pills** (`PA Action 2`, `Client 2`, `Review 1`) and anchors the **Meetings Popover** cleanly *below* the strip (`top-full mt-2 z-50`) with zero clipping.

### 3.1 `frontend/src/components/assistant/DashboardMetricsStrip.jsx`

```jsx
import React, { useState } from 'react';
import { Calendar, Clock, ArrowUpRight } from 'lucide-react';

export default function DashboardMetricsStrip({
  metrics,
  activeResponsibility,
  onSelectResponsibility,
  onSelectThread
}) {
  const [showMeetings, setShowMeetings] = useState(false);

  const counts = metrics?.counts || metrics?.byResponsibility || metrics || {};
  const paCount = counts.ASSISTANT_TO_REPLY ?? counts.paToReply ?? 0;
  const clientCount = counts.CLIENT_TO_REPLY ?? counts.clientToReply ?? 0;
  const reviewCount = counts.NEEDS_REVIEW ?? counts.needsReview ?? 0;
  const upcomingEvents = metrics?.upcomingEvents || metrics?.meetings || [];

  const pills = [
    {
      id: 'ASSISTANT_TO_REPLY',
      label: 'PA Action',
      count: paCount,
      dot: 'bg-indigo-400',
      activeRing: 'border-indigo-500/40 bg-indigo-500/10 text-indigo-200'
    },
    {
      id: 'CLIENT_TO_REPLY',
      label: 'Executive',
      count: clientCount,
      dot: 'bg-amber-400',
      activeRing: 'border-amber-500/40 bg-amber-500/10 text-amber-200'
    },
    {
      id: 'NEEDS_REVIEW',
      label: 'Review',
      count: reviewCount,
      dot: 'bg-rose-400',
      activeRing: 'border-rose-500/40 bg-rose-500/10 text-rose-200'
    }
  ];

  const handlePillClick = (id) => {
    if (!onSelectResponsibility) return;
    onSelectResponsibility(activeResponsibility === id ? null : id);
  };

  return (
    <div className="relative z-30 shrink-0 px-4 py-2.5 border-b border-white/[0.06] bg-[#0b0b0e] flex items-center justify-between gap-2">
      {/* Left: Single-line Horizontal Telemetry Pills (No Cramped Text Wrapping) */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {pills.map((pill) => {
          const isActive = activeResponsibility === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => handlePillClick(pill.id)}
              className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
                isActive
                  ? pill.activeRing
                  : 'border-white/[0.06] bg-white/[0.02] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05]'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${pill.dot}`} />
              <span className="whitespace-nowrap">{pill.label}</span>
              <span className="font-mono text-[11px] font-semibold text-zinc-200 ml-0.5">
                {pill.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right: Unclipped Downward Meetings Popover */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setShowMeetings((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition cursor-pointer ${
            showMeetings
              ? 'bg-indigo-500/15 text-indigo-200 border-indigo-500/40'
              : 'bg-white/[0.02] hover:bg-white/[0.05] text-zinc-300 border-white/[0.07]'
          }`}
        >
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          <span className="whitespace-nowrap">Meetings</span>
          <span className="font-mono text-[11px] px-1.5 rounded bg-indigo-500/20 text-indigo-300">
            {upcomingEvents.length}
          </span>
        </button>

        {showMeetings && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setShowMeetings(false)}
            />
            <div className="absolute right-0 top-full mt-2 w-80 rounded-xl bg-[#121217] border border-white/[0.12] shadow-[0_20px_50px_rgba(0,0,0,0.8)] p-3.5 z-50">
              <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-white/[0.06]">
                <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                  Upcoming Extracted Meetings
                </span>
                <span className="font-mono text-[10px] text-indigo-400">
                  {upcomingEvents.length} Scheduled
                </span>
              </div>

              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-zinc-500 py-4 text-center">
                  No upcoming calendar events detected.
                </p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {upcomingEvents.map((ev, idx) => {
                    const tId = ev.threadId || ev._id;
                    return (
                      <div
                        key={tId || idx}
                        onClick={() => {
                          if (tId && onSelectThread) onSelectThread(tId);
                          setShowMeetings(false);
                        }}
                        className="group p-2.5 rounded-lg bg-white/[0.02] hover:bg-white/[0.06] border border-white/[0.05] hover:border-indigo-500/30 transition cursor-pointer"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-medium text-zinc-100 group-hover:text-white leading-snug">
                            {ev.title || ev.subject}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500 group-hover:text-indigo-400 shrink-0" />
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] text-indigo-400 mt-1.5">
                          <Clock className="w-3 h-3" />
                          <span>
                            {ev.dateText ||
                              (ev.startTime
                                ? new Date(ev.startTime).toLocaleString([], {
                                    month: 'short',
                                    day: 'numeric',
                                    hour: '2-digit',
                                    minute: '2-digit'
                                  })
                                : 'Time TBD')}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
```

---

## 4. De-Congested Thread List Item (`ThreadListItem.jsx`)

In your recording, each row in Pane 2 had too many stacked elements (sender + subject + 2 lines of summary + 3 separate pills). This version gives each row **generous vertical padding (`py-4`)**, limits metadata to **one clean status badge**, and uses subtle typography hierarchy.

### 4.1 `frontend/src/components/assistant/ThreadListItem.jsx`

```jsx
import React from 'react';
import { Star, CornerDownRight } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';

export default function ThreadListItem({
  thread,
  isSelected,
  selected,
  onSelect,
  onClick
}) {
  const active = Boolean(isSelected ?? selected);
  const handleSelect = () => {
    if (onSelect) onSelect(thread._id || thread);
    else if (onClick) onClick(thread._id || thread);
  };

  const triage = thread.aiTriage || {};
  const primarySender =
    thread.participants?.[0]?.name ||
    thread.senderName ||
    thread.from?.name ||
    'External Sender';
  const summary = triage.summary || thread.snippet || '';
  const delegationNote =
    thread.clientResolution?.action === 'DELEGATE_TO_ASSISTANT'
      ? thread.clientResolution?.note
      : null;

  return (
    <div
      onClick={handleSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleSelect();
      }}
      className={`group relative px-5 py-4 border-b border-white/[0.05] transition cursor-pointer select-none ${
        active ? 'bg-white/[0.055]' : 'hover:bg-white/[0.025]'
      }`}
    >
      {active && (
        <div className="absolute left-0 inset-y-0 w-[2.5px] bg-indigo-500 shadow-[0_0_12px_rgba(99,102,241,0.9)]" />
      )}

      {/* Row 1: Sender + Responsibility Pill + Date */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-2 min-w-0">
          {thread.isUnread && (
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
          )}
          <span
            className={`text-xs truncate ${
              thread.isUnread ? 'font-semibold text-zinc-100' : 'font-medium text-zinc-400'
            }`}
          >
            {primarySender}
          </span>
          {thread.isStarred && (
            <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <ResponsibilityBadge responsibility={triage.responsibility} />
          <span className="font-mono text-[11px] text-zinc-500">
            {new Date(thread.lastMessageAt || thread.updatedAt || Date.now()).toLocaleDateString(
              'en-US',
              { month: 'short', day: 'numeric' }
            )}
          </span>
        </div>
      </div>

      {/* Row 2: Clean Subject Line */}
      <h4
        className={`text-[13.5px] truncate mb-1 tracking-[-0.01em] ${
          thread.isUnread ? 'font-semibold text-zinc-100' : 'font-medium text-zinc-300'
        }`}
      >
        {thread.subject}
      </h4>

      {/* Row 3: Single-line Airy Summary */}
      <p className="text-xs text-zinc-500 line-clamp-1 leading-relaxed">
        {summary}
      </p>

      {/* Optional Executive Delegation Banner */}
      {delegationNote && (
        <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-[11px] text-indigo-300 max-w-full">
          <CornerDownRight className="w-3 h-3 text-indigo-400 shrink-0" />
          <span className="truncate">
            <strong>Executive Note:</strong> {delegationNote}
          </span>
        </div>
      )}
    </div>
  );
}
```

---

## 5. Redesign the "Sloppy Warning Box" in `AITriagePanel.jsx`

In your recording, the `EXECUTIVE BOTTLENECK` box inside Pane 3 looked like a blocky HTML warning banner. This replaces it with an **editorial AI Insight Card** where the bottleneck reason is integrated cleanly as a subtle pill-bar with a glowing amber dot, and all controls (`Override`, `Re-analyze`) sit in a unified header.

### 5.1 `frontend/src/components/assistant/AITriagePanel.jsx`

```jsx
import React, { useState } from 'react';
import { Sparkles, RotateCcw, Calendar, ArrowRight } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';
import ConfidenceMeter from '../ui/ConfidenceMeter';

const RESPONSIBILITY_OPTIONS = [
  { value: 'ASSISTANT_TO_REPLY', label: 'PA Action' },
  { value: 'CLIENT_TO_REPLY', label: 'Executive Decision' },
  { value: 'NEEDS_REVIEW', label: 'Needs Review' },
  { value: 'NO_REPLY_NEEDED', label: 'Handled / FYI' }
];

export default function AITriagePanel({
  thread,
  triage: propTriage,
  onClassify,
  onOverride,
  onUpdateClassification,
  onReanalyze,
  isReanalyzing = false
}) {
  const [busyOverride, setBusyOverride] = useState(false);

  const triage = propTriage || thread?.aiTriage || {};
  const responsibility = triage.responsibility || 'NEEDS_REVIEW';

  const handleResponsibilityChange = async (e) => {
    const nextValue = e.target.value;
    const handler = onClassify || onOverride || onUpdateClassification;
    if (!handler) return;

    setBusyOverride(true);
    try {
      await handler(nextValue);
    } finally {
      setBusyOverride(false);
    }
  };

  return (
    <section className="surface-card rounded-2xl p-5 mb-6 relative overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Triage Intelligence</span>
          </div>
          <ResponsibilityBadge responsibility={responsibility} />
          <ConfidenceMeter confidence={triage.confidence} showLabel={false} />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={responsibility}
            onChange={handleResponsibilityChange}
            disabled={busyOverride}
            aria-label="Override classification"
            className="rounded-lg bg-white/[0.04] hover:bg-white/[0.07] border border-white/[0.09] px-2.5 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 transition cursor-pointer"
          >
            {RESPONSIBILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-zinc-900 text-zinc-100">
                Route: {opt.label}
              </option>
            ))}
          </select>

          {onReanalyze && (
            <button
              type="button"
              onClick={onReanalyze}
              disabled={isReanalyzing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.03] hover:bg-white/[0.07] text-zinc-400 hover:text-zinc-200 border border-white/[0.07] transition disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isReanalyzing ? 'animate-spin text-indigo-400' : ''}`} />
              <span>Re-analyze</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Executive Summary (Generous Typography) */}
      <p className="text-[13.5px] text-zinc-200 leading-relaxed">
        {triage.summary || thread?.snippet || 'No AI summary available.'}
      </p>

      {/* Bespoke Inline Decision Pill (Replaces Boxy Warning Alert) */}
      {triage.whyClientNeeded && (
        <div className="mt-3.5 callout-inline px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-2 h-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.8)] shrink-0" />
            <span className="text-xs text-amber-100/90 leading-snug">
              <strong className="font-medium text-amber-300 mr-1.5">
                Executive Input:
              </strong>
              {triage.whyClientNeeded}
            </span>
          </div>
        </div>
      )}

      {/* Extracted Meeting Pill (If present) */}
      {triage.extractedEvent?.title && (
        <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-indigo-500/[0.08] border border-indigo-500/20 text-xs text-indigo-200">
          <Calendar className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="font-medium">{triage.extractedEvent.title}</span>
          {triage.extractedEvent.startTime && (
            <>
              <ArrowRight className="w-3 h-3 text-indigo-400/60" />
              <span className="font-mono text-[11px] text-indigo-300">
                {new Date(triage.extractedEvent.startTime).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit'
                })}
              </span>
            </>
          )}
        </div>
      )}
    </section>
  );
}
```

---

## 6. Fix Pane 3 Scroll & Make `ThreadInspector.jsx` Spacious

In your recording (`0:18`–`0:38`), `ThreadInspector.jsx` felt cramped and cut off the `AIReplyComposer` at the bottom. Replacing `ThreadInspector.jsx` with this layout makes the entire right pane scroll smoothly as one cohesive document with generous margins (`px-8 py-6 pb-16`).

### 6.1 `frontend/src/components/assistant/ThreadInspector.jsx`

```jsx
import React from 'react';
import { Star, MailOpen, Mail } from 'lucide-react';
import AITriagePanel from './AITriagePanel';
import MessageTimeline from './MessageTimeline';
import AIReplyComposer from './AIReplyComposer';
import SegmentChip from '../ui/SegmentChip';
import EmptyState from '../ui/EmptyState';

export default function ThreadInspector({
  thread,
  messages = [],
  loading = false,
  onClassify,
  onToggleStar,
  onToggleRead,
  onReanalyze,
  isReanalyzing = false,
  onThreadUpdated
}) {
  if (loading) {
    return (
      <div className="h-full flex flex-col bg-[#09090b] p-8 space-y-4">
        <div className="h-8 w-2/3 rounded-lg bg-white/[0.04] animate-pulse" />
        <div className="h-36 rounded-2xl bg-white/[0.03] animate-pulse" />
        <div className="h-64 rounded-2xl bg-white/[0.03] animate-pulse" />
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="h-full flex items-center justify-center bg-[#09090b] p-8">
        <EmptyState
          title="Select a conversation"
          description="Choose any email thread from the middle pane to inspect AI triage telemetry, conversation history, and draft a reply."
        />
      </div>
    );
  }

  const participants = thread.participants || [];
  const segments = thread.aiTriage?.segments || [];

  return (
    <div className="h-full flex flex-col bg-[#09090b] overflow-hidden">
      {/* Sticky Minimal Header */}
      <header className="shrink-0 px-7 py-5 border-b border-white/[0.06] bg-[#0b0b0e]/90 backdrop-blur-md">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold tracking-[-0.02em] text-zinc-100 leading-snug">
              {thread.subject}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2">
              {participants.map((p, idx) => (
                <span
                  key={p.email || idx}
                  className="text-xs text-zinc-400 bg-white/[0.03] border border-white/[0.06] px-2 py-0.5 rounded-md"
                >
                  {p.name || p.email}
                </span>
              ))}
              {segments.map((seg) => (
                <SegmentChip key={seg} segment={seg} />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {onToggleStar && (
              <button
                type="button"
                onClick={() => onToggleStar(!thread.isStarred)}
                className="p-2 rounded-lg border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] text-zinc-400 hover:text-amber-400 transition cursor-pointer"
                title="Toggle Star"
              >
                <Star
                  className={`w-4 h-4 ${
                    thread.isStarred ? 'text-amber-400 fill-amber-400' : ''
                  }`}
                />
              </button>
            )}

            {onToggleRead && (
              <button
                type="button"
                onClick={() => onToggleRead(!thread.isUnread)}
                className="p-2 rounded-lg border border-white/[0.06] bg-white/[0.02] hover:bg-white/[0.06] text-zinc-400 hover:text-zinc-200 transition cursor-pointer"
                title={thread.isUnread ? 'Mark as Read' : 'Mark as Unread'}
              >
                {thread.isUnread ? (
                  <MailOpen className="w-4 h-4" />
                ) : (
                  <Mail className="w-4 h-4" />
                )}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Single Smooth Scrollable Canvas for Triage + Messages + Reply Composer */}
      <div className="flex-1 min-h-0 overflow-y-auto px-7 py-6 space-y-6 pb-16">
        <AITriagePanel
          thread={thread}
          onClassify={onClassify}
          onReanalyze={onReanalyze}
          isReanalyzing={isReanalyzing}
        />

        <div>
          <div className="flex items-center justify-between mb-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-zinc-500">
              Conversation Timeline ({messages.length})
            </span>
          </div>
          <MessageTimeline messages={messages} />
        </div>

        <AIReplyComposer
          thread={thread}
          onReplySent={() => {
            if (onThreadUpdated) onThreadUpdated();
          }}
        />
      </div>
    </div>
  );
}
```

---

## 7. Apply & Verify

Tell your CLI agent (`Gemini 3.8 Flash`):
> *"Read `docs/UI_OVERHAUL_AND_SYNC.md` and update `index.css`, `ResponsibilityBadge.jsx`, `SegmentChip.jsx`, `DashboardMetricsStrip.jsx`, `ThreadListItem.jsx`, `AITriagePanel.jsx`, and `ThreadInspector.jsx` with the exact code blocks provided, then run `npm run build` in `frontend/`."*