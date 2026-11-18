# Responsive Implementation Prompts (Antigravity + Gemini 3.1 Flash)

Paste these into the agent **one at a time**, in order. Verify the result and commit to git after each prompt so you can roll back a single phase.

## Design approach

The 3-pane Assistant Command Center can't just shrink. On mobile it becomes a **stacked navigation flow**: thread list → thread detail, with the sidebar as a slide-in drawer. The Client Portal is already single-column, so it mainly needs polish.

| Breakpoint | Assistant Dashboard layout |
|---|---|
| Mobile (< md) | One pane at a time: list → detail (back arrow). Sidebar = left drawer |
| Tablet (md–lg) | Sidebar = drawer. Panes 2 + 3 side by side |
| Desktop (lg+) | Current 3 panes, unchanged |

---

## Prompt 1: Foundation + Assistant Dashboard

```
Read HANDOFF_STATE.md for project context. Task: make the frontend fully responsive
(mobile 360-430px, tablet 768px, desktop 1280px+) WITHOUT changing the Obsidian Glass
visual language, colors, or any backend code. Use Tailwind responsive prefixes
(mobile-first) and the existing components. Do not rewrite components from scratch;
edit in place.

STEP 1 - Foundation
- Ensure frontend/index.html has <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">.
- In index.css: use 100dvh instead of 100vh for full-height layouts, add
  safe-area padding (env(safe-area-inset-*)) for fixed top/bottom bars, prevent
  horizontal body scroll, and hide .kbd-key shortcut hints below the md breakpoint
  (touch devices don't need them).
- Make all tap targets at least 40px high on screens < md.

STEP 2 - AssistantDashboardPage.jsx (3-pane layout)
- Desktop (lg+): keep the current 3 panes exactly as-is.
- Tablet (md to lg): Pane 1 (SegmentSidebar) becomes a slide-in drawer opened by a
  hamburger button; Panes 2 and 3 are shown side by side.
- Mobile (< md): show ONE pane at a time:
  list view (ThreadList) -> tap a thread -> full-screen ThreadInspector with a
  back arrow in its header. Keep the selected thread id in existing state; derive
  "showDetail" from it. The sidebar is a left drawer with a backdrop.
- DashboardMetricsStrip: horizontally scrollable on mobile (overflow-x-auto,
  no-wrap pills, hidden scrollbar). Meetings popover must stay inside the viewport
  (use a bottom sheet on mobile).
- ThreadFilterBar: wraps or scrolls horizontally on mobile; search input full width.
- ThreadInspector: single scroll container, AIReplyComposer full width, tone pills
  wrap or scroll horizontally, Send button stays reachable.

STEP 3 - PrototypeRoleSwitcherBar.jsx
- On mobile: show brand + hamburger/overflow menu; move role switcher, Simulate
  Email and Ask AI into a compact menu or icon-only buttons. No wrapping or overflow.

When done, list every file changed and what changed. Do not touch other files.
```

---

## Prompt 2: Client Portal + Overlays

```
Continue the responsive work. Same rules as before (mobile-first Tailwind, no
visual redesign, no backend changes).

1. ClientPortalPage, ClientWelcomeHeader, ClientDecisionCard, DelegateToAssistantForm:
   - Padding px-4 on mobile, px-6+ on larger screens; max-w-2xl centered container.
   - Header counters stack or wrap cleanly. Action buttons (Mark Handled / Hand Off
     to PA) become full-width stacked on mobile, side by side from sm up.
   - Delegation chips wrap; textarea full width.
2. ClientThreadDrawer, AskAIDrawer: full-width (w-full) on mobile, max-w-md/lg on
   sm+. Use 100dvh height, internal scroll, input pinned to the bottom with
   safe-area padding.
3. SimulateEmailModal: becomes a full-screen sheet on mobile, centered modal on md+.
   Preset scenario buttons stack in one column on mobile. Body scrolls, footer stays pinned.
4. Toasts: position within the viewport and respect safe areas on mobile.
5. Ensure no component causes horizontal overflow: check long email subjects,
   addresses and monospace timestamps (use truncate / min-w-0 / break-words as needed).

Report changed files at the end.
```

---

## Prompt 3: Verify with the Browser Agent

```
Start the frontend dev server and use the browser to test these viewports:
375x812, 768x1024, 1280x800. For both the Assistant dashboard and the Client portal,
check and fix:
- No horizontal page scroll at any width.
- Mobile list -> detail -> back flow works, and the sidebar drawer opens and closes.
- All drawers, modals and popovers fit in the viewport and are closable.
- Text isn't clipped or overlapping; buttons are tappable.
Take a screenshot at each viewport and fix any issues you find. Summarize the
results as a checklist.
```

---

## Tips for Flash

- **Run prompts in order.** If it drifts or breaks something, revert and re-run that step only.
- **Commit to git between prompts** so each phase is easy to roll back.
- If it restructures components heavily, add: *"Minimal diffs only. Don't rename props or move files."*
- If the mobile detail view gets stuck, add: *"Selected thread id is the single source of truth for showing the detail pane. Don't add a second state variable."*

## Manual QA checklist

- [ ] No horizontal scroll at 375, 768, 1280
- [ ] Mobile: list → detail → back works
- [ ] Sidebar drawer opens/closes with backdrop
- [ ] Meetings popover/bottom sheet stays in viewport
- [ ] Reply composer Send button reachable on mobile
- [ ] Client portal buttons stack on mobile
- [ ] AskAI, ClientThread drawers and Simulate modal fit and close
- [ ] Toasts visible, not under notches or system bars
- [ ] Desktop layout unchanged
