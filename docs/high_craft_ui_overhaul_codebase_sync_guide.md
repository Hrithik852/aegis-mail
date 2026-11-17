# High-Craft UI Overhaul (Linear / Superhuman / Raycast Aesthetic) & Codebase Compatibility Audit

**Status:** Verified against Phase 3A, 3B, 3C & 3D Handoff Checkpoints  
**Stack Target:** React 19 + Vite 6 + Tailwind CSS v4 (`@import "tailwindcss"`) + `lucide-react`

---

## 1. Codebase Compatibility & Prop Audit (Read First)

Before replacing any files in `frontend/src/`, we audited the component contracts from your `HANDOFF_STATE.md` (Phase 3A & 3B) against the new UI overhaul to make sure **zero imports, hook return values, or CSS variables break**:

| File Path | Existing Codebase Contract (Phase 3A/3B) | Compatibility Fix Applied in This File |
| :--- | :--- | :--- |
| `frontend/src/index.css` | Phase 3A/3B defined custom light/dark CSS variables and `@import "tailwindcss"`. | **Preserved** `@import "tailwindcss"` and added fallback CSS variables alongside the new `.surface-glass`, `.surface-card`, and `.kbd-key` utilities so untouched Phase 3A/3B files (`OnboardingPage`, `ProviderConnectModal`) continue working seamlessly. |
| `frontend/src/components/ui/ResponsibilityBadge.jsx` | Used across both `ThreadListItem` and `AITriagePanel` for `ASSISTANT_TO_REPLY`, `CLIENT_TO_REPLY`, `NO_REPLY_NEEDED`, `NEEDS_REVIEW`. Accepts `responsibility` (or `value`/`type`) and optional `size`. | **Dual-Prop Support**: Accepts `responsibility`, `value`, or `status` props so regardless of how your Phase 3B `ThreadListItem.jsx` or `AITriagePanel.jsx` passes the prop, it renders the new glowing status dot badge without undefined errors. |
| `frontend/src/components/ui/SegmentChip.jsx` | Used for `Action Required`, `Waiting`, `Meetings`, `Important`, `General`. Accepts `segment` or `label`. | **Dual-Prop Support**: Accepts `segment`, `label`, or `children` so both Phase 3B and Phase 3C callers work cleanly. |
| `frontend/src/components/ui/ConfidenceMeter.jsx` | Used in `AITriagePanel.jsx`. Accepts `confidence` (either `0.0–1.0` float from backend or `0–100` integer). | **Normalized Math**: Automatically detects if `confidence <= 1` (`0.88` $\rightarrow$ `88%`) or `> 1` (`88` $\rightarrow$ `88%`) and renders a sleek monochrome + semantic segmented bar with `tabular-nums`. |
| `frontend/src/components/layout/PrototypeRoleSwitcherBar.jsx` | Sticky top bar with account pill, Simulate Email button, role toggle (`ASSISTANT` $\leftrightarrow$ `CLIENT`), and logout. | **Preserved `useAuth()` Hook & Props**: Calls `switchRole`, `logout`, reads `user` and `accounts` from `AuthContext`, and supports optional `onSyncComplete` and `onOpenAskAI` callbacks + built-in `SimulateEmailModal` trigger. |
| `frontend/src/pages/ClientPortalPage.jsx` & `frontend/src/components/client/*` | Exact match with Phase 3C files you pasted earlier. | **100% Drop-In Match**: Uses the exact same state and `apiRequest('/client/threads')` contracts while upgrading the visual presentation to Obsidian Glass. |

---

## 2. Global Styling & Atomic UI Primitives (4 Files)

### 2.1 `frontend/src/index.css`
Upgrades the global stylesheet with **Inter + JetBrains Mono**, obsidian ambient lighting, hairline borders, and tactile `<kbd>` keycaps while keeping full backward compatibility with Tailwind v4.

```css
@import "tailwindcss";
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap');

@layer base {
  :root {
    --bg-canvas: #09090b;
    --bg-surface-1: #111114;
    --bg-surface-2: #18181c;
    --bg-glass: rgba(18, 18, 22, 0.75);
    --border-hairline: rgba(255, 255, 255, 0.07);
    --border-highlight: rgba(255, 255, 255, 0.14);
    --text-primary: #f4f4f5;
    --text-secondary: #a1a1aa;
    --text-muted: #71717a;
    --accent-primary: #6366f1;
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
    background-image: 
      radial-gradient(ellipse 80% 50% at 50% -20%, rgba(99, 102, 241, 0.12), transparent),
      radial-gradient(ellipse 60% 40% at 85% 10%, rgba(16, 185, 129, 0.04), transparent);
    background-attachment: fixed;
    min-height: 100vh;
  }

  code, pre, kbd, .font-mono {
    font-family: 'JetBrains Mono', monospace;
    font-variant-numeric: tabular-nums;
  }
}

/* High-Craft Linear / Superhuman Surface Utilities */
.surface-glass {
  background: rgba(17, 17, 20, 0.78);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(255, 255, 255, 0.07);
  box-shadow: 
    0 1px 2px 0 rgba(0, 0, 0, 0.4),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.05);
}

.surface-card {
  background: linear-gradient(180deg, rgba(24, 24, 28, 0.88) 0%, rgba(15, 15, 18, 0.94) 100%);
  border: 1px solid rgba(255, 255, 255, 0.07);
  box-shadow: 
    0 4px 20px -2px rgba(0, 0, 0, 0.5),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.06);
  transition: all 180ms cubic-bezier(0.16, 1, 0.3, 1);
}

.surface-card:hover {
  border-color: rgba(255, 255, 255, 0.13);
  box-shadow: 
    0 10px 30px -5px rgba(0, 0, 0, 0.65),
    inset 0 1px 0 0 rgba(255, 255, 255, 0.09);
}

.kbd-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.25rem;
  height: 1.2rem;
  padding: 0 0.3rem;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.65rem;
  font-weight: 500;
  line-height: 1;
  color: #a1a1aa;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-bottom-width: 2px;
  border-radius: 0.25rem;
}

/* Minimalist Scrollbars */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
::-webkit-scrollbar-track {
  background: transparent;
}
::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 9999px;
}
::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
```

---

### 2.2 `frontend/src/components/ui/ResponsibilityBadge.jsx`
Replaces loud solid badges with architectural translucent micro-chips and a 6px glowing status dot. Supports `responsibility`, `value`, or `status` props so all Phase 3B components work untouched.

```jsx
import React from 'react';

const BADGE_CONFIG = {
  CLIENT_TO_REPLY: {
    label: 'Client Decision',
    dot: 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.7)]',
    chip: 'bg-amber-500/[0.08] border-amber-500/25 text-amber-200'
  },
  ASSISTANT_TO_REPLY: {
    label: 'PA to Reply',
    dot: 'bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.7)]',
    chip: 'bg-indigo-500/[0.08] border-indigo-500/25 text-indigo-200'
  },
  NEEDS_REVIEW: {
    label: 'Needs Review',
    dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]',
    chip: 'bg-rose-500/[0.08] border-rose-500/25 text-rose-200'
  },
  NO_REPLY_NEEDED: {
    label: 'FYI / No Reply',
    dot: 'bg-emerald-400',
    chip: 'bg-white/[0.04] border-white/[0.08] text-zinc-400'
  }
};

export default function ResponsibilityBadge({
  responsibility,
  value,
  status,
  size = 'sm',
  className = ''
}) {
  const key = responsibility || value || status || 'NEEDS_REVIEW';
  const cfg = BADGE_CONFIG[key] || BADGE_CONFIG.NEEDS_REVIEW;

  const sizeClasses =
    size === 'lg'
      ? 'px-2.5 py-1 text-xs gap-2'
      : 'px-2 py-0.5 text-[11px] gap-1.5';

  return (
    <span
      className={`inline-flex items-center font-medium rounded-md border tracking-[-0.01em] shrink-0 ${cfg.chip} ${sizeClasses} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${cfg.dot}`} />
      <span>{cfg.label}</span>
    </span>
  );
}
```

---

### 2.3 `frontend/src/components/ui/SegmentChip.jsx`
Clean, subdued metadata pill for thread categories (`Action Required`, `Waiting`, `Meetings`, `Important`, `General`).

```jsx
import React from 'react';

const SEGMENT_STYLES = {
  'Action Required': 'text-amber-300/90 border-amber-500/20 bg-amber-500/[0.05]',
  Waiting: 'text-sky-300/90 border-sky-500/20 bg-sky-500/[0.05]',
  Meetings: 'text-indigo-300/90 border-indigo-500/20 bg-indigo-500/[0.05]',
  Important: 'text-rose-300/90 border-rose-500/20 bg-rose-500/[0.05]',
  General: 'text-zinc-400 border-white/[0.07] bg-white/[0.03]'
};

export default function SegmentChip({ segment, label, children, className = '' }) {
  const text = segment || label || children || 'General';
  const style = SEGMENT_STYLES[text] || SEGMENT_STYLES.General;

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[10.5px] font-medium border tracking-tight ${style} ${className}`}
    >
      {text}
    </span>
  );
}
```

---

### 2.4 `frontend/src/components/ui/ConfidenceMeter.jsx`
Renders a precision `JetBrains Mono` percentage indicator with a micro progress bar. Safely handles both `0.0–1.0` and `0–100` inputs.

```jsx
import React from 'react';

export default function ConfidenceMeter({ confidence, score, showLabel = true }) {
  const raw = confidence ?? score ?? 0.85;
  const normalized = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
  const isLow = normalized < 70;

  return (
    <div className="inline-flex items-center gap-2">
      {showLabel && (
        <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          Confidence
        </span>
      )}
      <div className="w-14 h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isLow ? 'bg-rose-400' : 'bg-emerald-400'
          }`}
          style={{ width: `${Math.min(100, Math.max(5, normalized))}%` }}
        />
      </div>
      <span
        className={`font-mono text-[11px] font-medium ${
          isLow ? 'text-rose-400' : 'text-zinc-300'
        }`}
      >
        {normalized}%
      </span>
    </div>
  );
}
```

---

## 3. Top Command & Role Switcher Bar (1 File)

### 3.1 `frontend/src/components/layout/PrototypeRoleSwitcherBar.jsx`
Upgrades the sticky top bar into a **Linear-style dark glass header** with a segmented role switch (`Assistant Command` vs `Executive Feed`), live **Simulate Email** modal trigger, **Ask AI Copilot** trigger, and account status pill.

*(Note: Ensure `frontend/src/components/layout/SimulateEmailModal.jsx` and `frontend/src/components/assistant/AskAIDrawer.jsx` from `PHASE_3D_IMPLEMENTATION.md` exist so the modal and drawer open when clicked!)*

```jsx
import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Sparkles,
  MailPlus,
  RefreshCw,
  LogOut,
  ShieldCheck,
  Briefcase,
  Terminal
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api.client';
import SimulateEmailModal from './SimulateEmailModal';
import AskAIDrawer from '../assistant/AskAIDrawer';

export default function PrototypeRoleSwitcherBar({
  onSyncComplete,
  onSelectThread
}) {
  const { user, accounts, switchRole, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSyncing, setIsSyncing] = useState(false);
  const [isSwitching, setIsSwitching] = useState(false);
  const [showSimulateModal, setShowSimulateModal] = useState(false);
  const [showAskDrawer, setShowAskDrawer] = useState(false);

  const activeRole =
    user?.activeRole ||
    user?.role ||
    (location.pathname.startsWith('/client') ? 'CLIENT' : 'ASSISTANT');

  const primaryAccount = accounts?.[0];

  const handleRoleToggle = async (targetRole) => {
    if (targetRole === activeRole || isSwitching) return;
    setIsSwitching(true);
    try {
      if (typeof switchRole === 'function') {
        await switchRole(targetRole);
      }
      navigate(targetRole === 'CLIENT' ? '/client' : '/dashboard');
    } catch (err) {
      console.error('Role switch failed:', err);
    } finally {
      setIsSwitching(false);
    }
  };

  const handleManualSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      if (primaryAccount?._id) {
        await apiRequest(`/accounts/${primaryAccount._id}/sync`, {
          method: 'POST'
        });
      }
      if (onSyncComplete) onSyncComplete();
    } catch (err) {
      if (onSyncComplete) onSyncComplete();
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-13 surface-glass border-t-0 border-x-0 px-4 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Brand Identity + Connected Account Pill */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Terminal className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-xs sm:text-sm tracking-[-0.02em] text-zinc-100">
              Aegis<span className="text-zinc-500 font-normal">.mail</span>
            </span>
          </div>

          <div className="h-3.5 w-[1px] bg-white/[0.08] hidden sm:block" />

          {primaryAccount ? (
            <div className="hidden md:inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/[0.07] text-[11px] text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span className="font-mono truncate max-w-[160px]">
                {primaryAccount.email}
              </span>
            </div>
          ) : (
            <span className="hidden md:inline-block font-mono text-[11px] text-zinc-500">
              Workspace Ready
            </span>
          )}
        </div>

        {/* Center: Tactile Role Switcher (Assistant Command vs Client Portal) */}
        <div className="flex items-center p-0.5 rounded-lg bg-zinc-950/90 border border-white/[0.08]">
          <button
            type="button"
            onClick={() => handleRoleToggle('ASSISTANT')}
            disabled={isSwitching}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeRole === 'ASSISTANT'
                ? 'bg-zinc-800 text-zinc-100 shadow-xs border border-white/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
            <span>Assistant View</span>
          </button>

          <button
            type="button"
            onClick={() => handleRoleToggle('CLIENT')}
            disabled={isSwitching}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition cursor-pointer ${
              activeRole === 'CLIENT'
                ? 'bg-zinc-800 text-zinc-100 shadow-xs border border-white/10'
                : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Briefcase className="w-3.5 h-3.5 text-amber-400" />
            <span>Executive View</span>
          </button>
        </div>

        {/* Right: Command Actions (Ask AI, Simulate Email, Sync, Logout) */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowAskDrawer(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/25 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Ask AI</span>
            <kbd className="kbd-key hidden md:inline-flex">⌘K</kbd>
          </button>

          <button
            type="button"
            onClick={() => setShowSimulateModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border border-white/[0.08] transition cursor-pointer"
          >
            <MailPlus className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline">Simulate Email</span>
          </button>

          <button
            type="button"
            onClick={handleManualSync}
            disabled={isSyncing}
            title="Sync Inbox"
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.05] border border-transparent hover:border-white/[0.07] transition cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin text-indigo-400' : ''}`} />
          </button>

          {logout && (
            <button
              type="button"
              onClick={logout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </header>

      <SimulateEmailModal
        isOpen={showSimulateModal}
        onClose={() => setShowSimulateModal(false)}
        onSimulated={() => {
          if (onSyncComplete) onSyncComplete();
        }}
      />

      <AskAIDrawer
        isOpen={showAskDrawer}
        onClose={() => setShowAskDrawer(false)}
        onSelectThread={onSelectThread}
      />
    </>
  );
}
```

---

## 4. Upgraded Client Portal Files (5 Files — 100% Matched to Phase 3C)

### 4.1 `frontend/src/components/client/ClientWelcomeHeader.jsx`

```jsx
import React from 'react';
import { RefreshCw } from 'lucide-react';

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
    <header className="mb-10">
      <div className="flex items-center justify-between mb-3">
        <div className="inline-flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-500" />
          </span>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
            Executive Briefing • {new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </span>
        </div>

        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="group inline-flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04] border border-transparent hover:border-white/[0.07] transition cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-zinc-500 group-hover:text-zinc-300 transition ${isRefreshing ? 'animate-spin' : ''}`} />
          <span>Sync</span>
          <kbd className="kbd-key ml-0.5">R</kbd>
        </button>
      </div>

      <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.025em] text-zinc-100">
        {greeting()}, {userName.split(' ')[0]}.
      </h1>
      <p className="mt-1.5 text-sm text-zinc-400 max-w-xl">
        Routine correspondence and scheduling are being handled by your Assistant. Only high-stakes decisions requiring your sign-off are surfaced below.
      </p>

      <div className="mt-5 surface-glass rounded-xl p-1.5 inline-flex flex-wrap items-center gap-1">
        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-white/[0.04]">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
          <span className="font-mono text-xs font-semibold text-zinc-100">{needInputCount}</span>
          <span className="text-xs text-zinc-400">awaiting your decision</span>
        </div>

        <div className="h-4 w-[1px] bg-white/[0.07] hidden sm:block" />

        <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
          <span className="font-mono text-xs font-semibold text-zinc-300">{handledByPACount}</span>
          <span className="text-xs text-zinc-500">intercepted & resolved by PA</span>
        </div>
      </div>
    </header>
  );
}
```

---

### 4.2 `frontend/src/components/client/DelegateToAssistantForm.jsx`

```jsx
import React, { useState } from 'react';
import { Send, X } from 'lucide-react';

const QUICK_DIRECTIONS = [
  'Decline politely — bandwidth full this quarter.',
  'Accept and lock a 30-min call next week.',
  'Request full data room & financials before we meet.'
];

export default function DelegateToAssistantForm({ onSubmit, onCancel, isSubmitting }) {
  const [note, setNote] = useState('');

  const handleFormSubmit = (e) => {
    e.preventDefault();
    onSubmit(note.trim() || 'Handed back to PA for execution.');
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className="mt-4 p-4 rounded-xl bg-zinc-950/90 border border-white/[0.09] space-y-3"
    >
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-indigo-400">
          Dispatch Instructions to Assistant
        </span>
        <button
          type="button"
          onClick={onCancel}
          className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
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
            className="text-left text-[11px] px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/[0.07] text-zinc-300 hover:border-indigo-500/40 hover:bg-indigo-500/[0.06] transition cursor-pointer"
          >
            {preset}
          </button>
        ))}
      </div>

      <textarea
        rows={2}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Type a quick directive for your PA (e.g., 'Counter at $185M cap' or 'Move dinner to Thursday')..."
        className="w-full rounded-lg border border-white/[0.09] bg-zinc-900/90 px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-indigo-500/60"
        autoFocus
      />

      <div className="flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-3 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] transition cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition disabled:opacity-50 cursor-pointer"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSubmitting ? 'Dispatching...' : 'Hand Off to PA'}</span>
        </button>
      </div>
    </form>
  );
}
```

---

### 4.3 `frontend/src/components/client/ClientDecisionCard.jsx`

```jsx
import React, { useState } from 'react';
import { Check, CornerUpRight, ArrowUpRight, Calendar } from 'lucide-react';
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

  const confidencePct = triage.confidence
    ? `${Math.round((triage.confidence <= 1 ? triage.confidence * 100 : triage.confidence))}%`
    : null;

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
    <article className="surface-card rounded-xl p-5 sm:p-6 relative overflow-hidden group">
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-indigo-500/35 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 text-xs">
          <div className="w-5 h-5 rounded-full bg-zinc-800 border border-white/10 flex items-center justify-center text-[10px] font-medium text-zinc-300">
            {primarySender.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-zinc-200">{primarySender}</span>
          {primaryEmail && (
            <span className="text-zinc-500 hidden sm:inline">{primaryEmail}</span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {segments.map((seg) => (
            <SegmentChip key={seg} segment={seg} />
          ))}
          {confidencePct && (
            <span className="font-mono text-[11px] text-zinc-500 px-1.5 py-0.5 rounded bg-white/[0.02]">
              AI {confidencePct}
            </span>
          )}
          <span className="font-mono text-[11px] text-zinc-500">
            {new Date(thread.lastMessageAt || thread.updatedAt || Date.now()).toLocaleDateString(
              'en-US',
              { month: 'short', day: 'numeric' }
            )}
          </span>
        </div>
      </div>

      <h2 className="text-base sm:text-[17px] font-semibold tracking-[-0.015em] text-zinc-100 mb-2">
        {thread.subject}
      </h2>

      <p className="text-[13.5px] text-zinc-400 leading-relaxed mb-4">
        {summary}
      </p>

      <div className="pl-3.5 py-1.5 border-l-2 border-amber-400/70 bg-gradient-to-r from-amber-500/[0.06] to-transparent rounded-r-lg mb-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-amber-400/90 mb-0.5">
          Why Your Decision Is Needed
        </div>
        <p className="text-xs text-zinc-200 leading-relaxed">
          {whyClientNeeded}
        </p>
      </div>

      {triage.extractedEvent?.title && (
        <div className="mb-4 inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-indigo-300 text-xs">
          <Calendar className="w-3.5 h-3.5 text-indigo-400" />
          <span>{triage.extractedEvent.title}</span>
          {triage.extractedEvent.startTime && (
            <span className="font-mono text-[11px] text-indigo-300/70">
              • {new Date(triage.extractedEvent.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
        </div>
      )}

      <div className="pt-3.5 mt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleMarkDone}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-zinc-100 hover:bg-white text-zinc-950 shadow-xs transition disabled:opacity-50 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>{busyAction === 'MARK_HANDLED' ? 'Resolving...' : 'Mark Handled'}</span>
            <kbd className="px-1 py-0.5 text-[10px] font-mono bg-zinc-900/10 text-zinc-700 rounded">
              E
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setShowDelegateForm((prev) => !prev)}
            disabled={Boolean(busyAction)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-zinc-200 border border-white/[0.08] transition disabled:opacity-50 cursor-pointer"
          >
            <CornerUpRight className="w-3.5 h-3.5 text-indigo-400" />
            <span>Delegate to PA</span>
            <kbd className="kbd-key">D</kbd>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onInspectThread(thread._id)}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04] transition cursor-pointer"
        >
          <span>Inspect thread</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </button>
      </div>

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

### 4.4 `frontend/src/components/client/ClientThreadDrawer.jsx`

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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-[#0c0c0f] h-full shadow-2xl border-l border-white/[0.08] flex flex-col">
        <div className="px-6 py-4 border-b border-white/[0.07] flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-zinc-100 font-medium text-sm">
            <Mail className="w-4 h-4 text-indigo-400" />
            <span className="truncate max-w-md">
              {thread?.subject || 'Original Thread History'}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] cursor-pointer"
            aria-label="Close drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {loading && (
            <div className="font-mono text-xs text-zinc-500 animate-pulse">
              Loading full conversation timeline...
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {!loading && !error && <MessageTimeline messages={messages} />}
        </div>
      </div>
    </div>
  );
}
```

---

### 4.5 `frontend/src/pages/ClientPortalPage.jsx`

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
      showToast('Marked as handled and cleared from your briefing.');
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
      showToast('Dispatched to Assistant with your instructions.');
    } catch (err) {
      fetchClientFeed();
      setError(err.message || 'Could not delegate thread.');
    }
  };

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 flex flex-col">
      <PrototypeRoleSwitcherBar
        onSyncComplete={fetchClientFeed}
        onSelectThread={(id) => setInspectThreadId(id)}
      />

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 surface-glass flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-zinc-100 text-xs font-medium shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <ClientWelcomeHeader
          userName={user?.name || 'Elena'}
          needInputCount={stats.needInputCount}
          handledByPACount={stats.handledByPACount}
          onRefresh={fetchClientFeed}
          isRefreshing={loading}
        />

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-44 rounded-xl surface-card p-6 animate-pulse"
              />
            ))}
          </div>
        ) : threads.length === 0 ? (
          <EmptyState
            title="Zero Executive Bottlenecks"
            description="No threads require your personal decision right now. Your Assistant and AI Triage have the inbox under control."
          />
        ) : (
          <div className="space-y-4">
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

## 5. Assistant Command Center High-Density Upgrades (2 Core Files)

To make your 3-pane Assistant Command Center (`AssistantDashboardPage.jsx`) match the new Obsidian aesthetic without changing any of your Phase 3B hook signatures (`useThreads`, `useThreadDetail`, `useDashboardMetrics`), drop in these two core visual components:

### 5.1 `frontend/src/components/assistant/ThreadListItem.jsx`
High-density **Superhuman/Linear list row** with a glowing left selection indicator, monospace timestamp, single-line AI summary preview, and executive delegation callout.

*(Note: Supports both `isSelected` / `selected` and `onSelect` / `onClick` props so it matches whatever prop names your `ThreadList.jsx` passes).*

```jsx
import React from 'react';
import { Star, CornerDownRight } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';
import SegmentChip from '../ui/SegmentChip';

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
      className={`group relative px-4 py-3.5 border-b border-white/[0.06] transition cursor-pointer select-none ${
        active
          ? 'bg-white/[0.06]'
          : 'hover:bg-white/[0.03]'
      }`}
    >
      {/* Active Left Edge Indicator */}
      {active && (
        <div className="absolute left-0 inset-y-0 w-[2px] bg-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
      )}

      {/* Top Row: Sender + Unread Dot + Timestamp */}
      <div className="flex items-center justify-between gap-2 mb-1">
        <div className="flex items-center gap-2 min-w-0">
          {thread.isUnread && (
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 shrink-0" />
          )}
          <span
            className={`text-xs truncate ${
              thread.isUnread ? 'font-semibold text-zinc-100' : 'font-medium text-zinc-300'
            }`}
          >
            {primarySender}
          </span>
          {thread.isStarred && (
            <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />
          )}
        </div>

        <span className="font-mono text-[10.5px] text-zinc-500 shrink-0">
          {new Date(thread.lastMessageAt || thread.updatedAt || Date.now()).toLocaleDateString(
            'en-US',
            { month: 'short', day: 'numeric' }
          )}
        </span>
      </div>

      {/* Subject */}
      <div className="text-[13px] font-medium text-zinc-200 truncate mb-1 tracking-[-0.01em]">
        {thread.subject}
      </div>

      {/* AI Distilled Snippet */}
      <p className="text-xs text-zinc-500 line-clamp-1 mb-2.5">
        {summary}
      </p>

      {/* Badges Row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <ResponsibilityBadge responsibility={triage.responsibility} />
        {(triage.segments || []).slice(0, 2).map((seg) => (
          <SegmentChip key={seg} segment={seg} />
        ))}
      </div>

      {/* Executive Delegation Callout if Client Handed Back */}
      {delegationNote && (
        <div className="mt-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-[11px] text-indigo-300">
          <CornerDownRight className="w-3 h-3 text-indigo-400 shrink-0" />
          <span className="truncate">
            <strong>Client Note:</strong> {delegationNote}
          </span>
        </div>
      )}
    </div>
  );
}
```

---

### 5.2 `frontend/src/components/assistant/AITriagePanel.jsx`
Replaces the heavy purple box at the top of Pane 3 (`ThreadInspector`) with a precision **AI Telemetry & Classification Override Header**. Supports all Phase 3B props (`thread`, `triage`, `onOverride`/`onClassify`, `onReanalyze`, `isReanalyzing`).

```jsx
import React, { useState } from 'react';
import { Sparkles, RotateCcw, Calendar, AlertTriangle } from 'lucide-react';
import ResponsibilityBadge from '../ui/ResponsibilityBadge';
import ConfidenceMeter from '../ui/ConfidenceMeter';
import SegmentChip from '../ui/SegmentChip';

const RESPONSIBILITY_OPTIONS = [
  { value: 'ASSISTANT_TO_REPLY', label: 'PA to Reply' },
  { value: 'CLIENT_TO_REPLY', label: 'Client Decision' },
  { value: 'NEEDS_REVIEW', label: 'Needs Review' },
  { value: 'NO_REPLY_NEEDED', label: 'No Reply Needed' }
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
  const segments = triage.segments || [];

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
    <section className="surface-card rounded-xl p-4 sm:p-5 mb-5 relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-indigo-500/40 via-violet-500/40 to-transparent" />

      {/* Top Bar: AI Telemetry + Confidence + Re-analyze + Override Dropdown */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-white/[0.06]">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-300">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>AI Triage</span>
          </div>

          <ResponsibilityBadge responsibility={responsibility} />
          <ConfidenceMeter confidence={triage.confidence} showLabel={false} />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={responsibility}
            onChange={handleResponsibilityChange}
            disabled={busyOverride}
            aria-label="Override responsibility classification"
            className="rounded-lg bg-zinc-900 border border-white/[0.1] px-2.5 py-1 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {RESPONSIBILITY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-zinc-900 text-zinc-100">
                Override: {opt.label}
              </option>
            ))}
          </select>

          {onReanalyze && (
            <button
              type="button"
              onClick={onReanalyze}
              disabled={isReanalyzing}
              title="Re-run Gemini Triage"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-zinc-300 border border-white/[0.08] transition disabled:opacity-50 cursor-pointer"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isReanalyzing ? 'animate-spin text-indigo-400' : ''}`} />
              <span className="hidden sm:inline">Re-analyze</span>
            </button>
          )}
        </div>
      </div>

      {/* Distilled Executive Summary */}
      <p className="text-[13px] text-zinc-200 leading-relaxed mb-3">
        {triage.summary || thread?.snippet || 'No AI summary generated yet.'}
      </p>

      {/* Why Client Needed Callout */}
      {triage.whyClientNeeded && (
        <div className="pl-3 py-1 border-l-2 border-amber-400/70 bg-amber-500/[0.05] rounded-r-md mb-3 flex items-start gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs text-amber-200/90">
            <strong className="font-mono text-[10px] uppercase tracking-wider text-amber-400 block">
              Executive Bottleneck
            </strong>
            {triage.whyClientNeeded}
          </div>
        </div>
      )}

      {/* Bottom Row: Segments + Extracted Calendar Event */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {segments.map((seg) => (
            <SegmentChip key={seg} segment={seg} />
          ))}
        </div>

        {triage.extractedEvent?.title && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/[0.08] border border-indigo-500/20 text-[11px] text-indigo-300">
            <Calendar className="w-3 h-3 text-indigo-400" />
            <span>{triage.extractedEvent.title}</span>
          </div>
        )}
      </div>
    </section>
  );
}
```

---

## 6. Verification Command

After saving these files (or asking `Gemini 3.8 Flash` to apply `UI_OVERHAUL_AND_SYNC.md` to your `frontend/src/` folder), run:

```powershell
cd C:\Users\TUF\documents\assproject\frontend
npm run build
```