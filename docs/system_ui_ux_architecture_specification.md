# Personal Assistant – AI-Powered Email Management Dashboard
## Complete System Design, Database, API & UI/UX Architecture Specification

---

# PART 1: Backend System Design & Architecture Specification

## 1. Requirements & Workflow Synthesis

### 1.1 Context-Driven Foundation (`product.md` & `tech-stack.md` Alignment)
This prototype is an AI-powered email triage and delegation platform designed for **Personal Assistants (PAs)** and their **Clients**. It solves the core delegation bottleneck: eliminating the ambiguity of who is responsible for replying to incoming emails while shielding the client from inbox noise.

* **Core Stack:** MongoDB (Mongoose), Express.js, React.js, Node.js (MERN), integrated with an LLM API (Gemini 2.5 Flash / OpenAI `gpt-4o-mini`) via Structured JSON Outputs.

### 1.2 User Roles & Permissions (RBAC)
| Role | Access Scope | Core Capabilities |
| :--- | :--- | :--- |
| **Assistant (`ASSISTANT`)** | Full Dashboard & Thread Management | Connect/sync client email accounts, view all segments, override AI classifications, generate/edit/send AI replies, ask AI questions across the inbox, archive/complete threads. |
| **Client (`CLIENT`)** | Minimalistic Client View Only | View threads strictly classified as `CLIENT_TO_REPLY`, read AI summaries and assignment rationale, open original thread, mark as `HANDLED`, or delegate (`HAND_OFF_TO_ASSISTANT`). |

### 1.3 Core Features & State Transitions
1. **Onboarding & Account Connection:** Simulated OAuth/IMAP connection flow for Gmail and Microsoft Outlook with live/simulated sync states (`CONNECTED`, `SYNCING`, `ERROR`) and realistic seed data generation.
2. **Automated AI Triage & Classification:** Every incoming message or thread update triggers an LLM evaluation returning:
   * **Reply Responsibility:** `ASSISTANT_TO_REPLY` | `CLIENT_TO_REPLY` | `NO_REPLY_NEEDED` | `NEEDS_REVIEW` (low confidence fallback).
   * **Primary Segment:** `ACTION_REQUIRED`, `WAITING_FOR_RESPONSE`, `MEETINGS_APPOINTMENTS`, `IMPORTANT`, `GENERAL`.
   * **Structured Extractions:** Thread summary, client-assignment rationale, action items, and extracted calendar appointments/deadlines.
3. **Bi-Directional State Sync:**
   * *New Message Arrives* $\rightarrow$ Re-evaluates responsibility unless locked by a manual override.
   * *Client Clicks "Delegate to Assistant"* $\rightarrow$ Transitions `replyResponsibility` from `CLIENT_TO_REPLY` to `ASSISTANT_TO_REPLY`, logs client note, and surfaces immediately in the Assistant's queue.
   * *Assistant Sends Approved Draft* $\rightarrow$ Appends message, transitions segment to `WAITING_FOR_RESPONSE` or `COMPLETED`.

### 1.4 Identified Workflow Ambiguities, Edge Cases & Architectural Solutions

| # | Missing Logic / Ambiguity in Notion Plan | Concrete Architectural Solution |
| :- | :--- | :--- |
| **1** | **Assistant-Client Multi-Tenancy Binding:** The spec mentions assistants managing "their clients' emails" and a "client-facing view", but does not define how an Assistant account links to a Client account or how the prototype switches between them. | **Workspace Delegation Model + Quick-Switch Token:** Create a `Workspace` (or `ClientProfile`) entity linking an `assistantId` and `clientId`. For frictionless evaluation during grading, include a **Role/View Switcher Header** in the prototype alongside standard JWT RBAC so evaluators can test real-time bi-directional updates between Assistant and Client views in one click. |
| **2** | **Manual Override vs. Auto-Reclassification Conflict:** The spec states *"The assistant should be able to manually change AI-generated classifications"* AND *"AI should reconsider classifications when new messages arrive"*. If a new message arrives after a manual change, naive AI re-evaluation will overwrite the human decision. | **State Lock with Context Injection:** Add `classificationSource: 'AI' \| 'MANUAL_ASSISTANT' \| 'MANUAL_CLIENT'` to the Thread schema. When a new message arrives on a manually overridden thread, pass the previous manual override as a strong prior in the LLM prompt; if the new message fundamentally changes who is addressed, transition to `NEEDS_REVIEW` rather than silently overwriting the human choice. |
| **3** | **Low-Confidence Classification Mechanics:** *"Where AI cannot confidently determine responsibility, it should flag the conversation for assistant review."* No threshold or UI state is specified. | **Confidence Thresholding (`< 0.70`):** Enforce a structured JSON schema on the LLM response requiring `confidenceScore` (`0.0` to `1.0`). If `confidenceScore < 0.70`, automatically set `replyResponsibility = 'NEEDS_REVIEW'` and surface a dedicated "Needs Triage" banner on the Assistant Dashboard. |
| **4** | **Natural Language Inbox Q&A Scope:** Users can ask *"What am I waiting for a response on?"* or *"Summarize this conversation"*. Sending the entire MongoDB inbox into an LLM context window will cause high latency and token exhaustion. | **Two-Tier Intent Router (Filter + Context RAG):** When querying `/api/v1/ai/query`, if `threadId` is provided, scope context strictly to that thread's messages. If querying globally across the inbox, use LLM function-calling/tool-use to translate the natural language query into a MongoDB filter (`replyResponsibility`, `segments`, `isUnread`, text search) and summarize the top 15 matching thread summaries. |
| **5** | **Draft Approval Guardrail:** *"AI-generated replies must be reviewed and approved by the user before sending."* | **Two-Step Draft State Machine:** Separate `/draft-reply` (which saves a `DRAFT` object and never dispatches email) from `/send-reply` (which requires an explicit `approvedByUserId` payload and transitions the draft to `SENT`). |

---

## 2. System Architecture Diagrams

### 2.1 C4 Container & Component Architecture Diagram

```mermaid
flowchart TB
    subgraph Users ["User Personas"]
        PA["👤 Personal Assistant<br/>(Desktop / Mobile Browser)"]
        CL["👤 Client<br/>(Mobile / Desktop Minimalist View)"]
    end

    subgraph Frontend ["React.js SPA (Frontend Container)"]
        AuthUI["Onboarding & OAuth Simulator"]
        PADash["Assistant Dashboard<br/>(Metrics, Segments, Thread View, AI Chat)"]
        ClientView["Minimalist Client Portal<br/>(Client-to-Reply Cards & 1-Click Actions)"]
    end

    subgraph Backend ["Node.js / Express.js API Server (Backend Container)"]
        APIGateway["REST API Router & Middleware<br/>(JWT Auth, RBAC, Zod Validation)"]
        
        subgraph Services ["Core Domain Services"]
            SyncSvc["Email Sync & Seed Engine<br/>(Simulated Gmail/Outlook + Live Webhook Handler)"]
            ThreadSvc["Thread & Triage Service<br/>(State Machine, Overrides, Delegation)"]
            AISvc["AI Orchestration Service<br/>(Classification, Summarization, Drafts, NL Query)"]
        end
    end

    subgraph External ["External & Data Systems"]
        Mongo[("🍃 MongoDB Atlas<br/>(Users, Accounts, Threads, Messages, Drafts)")]
        LLM["🤖 LLM Provider API<br/>(Gemini 2.5 Flash / OpenAI Structured Outputs)"]
        MailProviders["📧 Gmail / Outlook APIs<br/>(Mocked Adapter + Optional OAuth2)"]
    end

    PA -->|HTTPS / JSON| AuthUI
    PA -->|HTTPS / JSON| PADash
    CL -->|HTTPS / JSON| ClientView

    AuthUI --> APIGateway
    PADash --> APIGateway
    ClientView --> APIGateway

    APIGateway --> SyncSvc
    APIGateway --> ThreadSvc
    APIGateway --> AISvc

    SyncSvc -->|Read/Write| Mongo
    SyncSvc -->|Fetch/Simulate| MailProviders
    SyncSvc -->|Trigger Auto-Triage| AISvc

    ThreadSvc -->|Read/Write| Mongo
    ThreadSvc -->|Request Re-eval / Draft| AISvc

    AISvc -->|Structured JSON Prompt| LLM
    AISvc -->|Persist AI Metadata| Mongo

    classDef persona fill:#1e293b,stroke:#475569,color:#f8fafc,stroke-width:2px;
    classDef fe fill:#0f766e,stroke:#14b8a6,color:#f0fdfa,stroke-width:2px;
    classDef be fill:#1d4ed8,stroke:#60a5fa,color:#eff6ff,stroke-width:2px;
    classDef db fill:#15803d,stroke:#4ade80,color:#f0fdf4,stroke-width:2px;
    classDef ext fill:#6d28d9,stroke:#a78bfa,color:#f5f3ff,stroke-width:2px;

    class PA,CL persona;
    class AuthUI,PADash,ClientView fe;
    class APIGateway,SyncSvc,ThreadSvc,AISvc be;
    class Mongo db;
    class LLM,MailProviders ext;
```

### 2.2 Key Workflow Sequence Diagram: Incoming Email Triage & Client-to-Assistant Delegation

```mermaid
sequenceDiagram
    autonumber
    actor Mail as 📧 Email Provider / Sync Simulator
    participant API as ⚙️ Express Backend (Sync & Thread Svc)
    participant AI as 🤖 AI Orchestration Svc (LLM)
    participant DB as 🍃 MongoDB
    actor Client as 👤 Client (Minimalist View)
    actor PA as 👤 Personal Assistant (Main Dashboard)

    rect rgb(240, 249, 255)
        Note over Mail,DB: Phase 1: Automatic Email Ingestion & AI Responsibility Triage
        Mail->>API: POST /api/v1/accounts/:id/sync (New Email in Thread)
        API->>DB: Upsert EmailThread & Insert EmailMessage
        API->>AI: analyzeThread(threadHistory, latestMessage, clientProfile)
        AI-->>API: Structured JSON { responsibility: "CLIENT_TO_REPLY", confidence: 0.92, summary, whyClientNeeded, extractedDates }
        API->>DB: Update Thread (replyResponsibility="CLIENT_TO_REPLY", classificationSource="AI")
        API-->>PA: Dashboard Poll/Update shows Thread under "Client to Reply"
    end

    rect rgb(254, 249, 195)
        Note over Client,PA: Phase 2: Client Reviews & Delegates Back to Assistant
        Client->>API: GET /api/v1/client/threads (Fetches only CLIENT_TO_REPLY)
        API->>DB: Query { workspaceId, replyResponsibility: "CLIENT_TO_REPLY", status: "ACTIVE" }
        DB-->>API: Return filtered minimalist thread list
        API-->>Client: Render Summary Card + "Why Your Reply is Needed"
        Client->>API: PATCH /api/v1/client/threads/:id/action { action: "DELEGATE_TO_ASSISTANT", clientNote: "Tell them Tuesday at 3 PM works." }
        API->>DB: Update Thread { replyResponsibility: "ASSISTANT_TO_REPLY", classificationSource: "MANUAL_CLIENT", clientDelegationNote }
        API-->>Client: Remove from Client "Needs Attention" queue (Toast: "Delegated to Assistant")
    end

    rect rgb(240, 253, 244)
        Note over PA,DB: Phase 3: Assistant Drafts, Reviews & Approves Reply
        PA->>API: GET /api/v1/threads?responsibility=ASSISTANT_TO_REPLY
        API-->>PA: Shows Thread with badge "Delegated by Client" + Client Note
        PA->>API: POST /api/v1/threads/:id/draft-reply { tone: "PROFESSIONAL", includeClientNote: true }
        API->>AI: generateDraft(threadHistory, clientNote)
        AI-->>API: Return Draft Body
        API->>DB: Save Draft { status: "PENDING_APPROVAL" }
        API-->>PA: Display editable draft in Composer
        PA->>API: POST /api/v1/threads/:id/send-reply { draftId, finalBody, approved: true }
        API->>DB: Append sent EmailMessage, Update Thread { segment: "WAITING_FOR_RESPONSE", status: "ACTIVE" }
        API-->>PA: Confirm Sent & Move to "Waiting for Response"
    end
```

---

## 3. MongoDB Schema Design

### 3.1 Document Modeling Strategy: Embedding vs. Referencing
* **Users & Connected Accounts (`Referencing`):** Stored in separate collections (`users`, `connected_accounts`). A personal assistant can manage multiple connected email accounts (`1:N`) and link with a client user (`1:1` or `1:N` via `workspaceId`).
* **Email Threads vs. Messages (`Hybrid Pattern`):**
  * **Why not pure embedding?** Email threads with 50+ back-and-forth messages and large HTML bodies can bloat documents and slow down dashboard list queries that only need metadata and AI summaries.
  * **Optimal Strategy:** Store `EmailThread` as the primary parent document containing **denormalized metadata** (`lastMessageSnippet`, `participants`, `messageCount`) and an **embedded `aiTriage` subdocument** (summaries, responsibility, confidence, extracted dates, and client rationale). Store individual full-body `EmailMessage` documents in a dedicated `messages` collection referenced by `threadId`. This guarantees sub-10ms dashboard list loads while keeping thread history infinitely scalable.

### 3.2 Complete Mongoose Schemas

```javascript
// models/User.model.js
const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: {
    type: String,
    enum: ['ASSISTANT', 'CLIENT'],
    default: 'ASSISTANT',
    required: true
  },
  workspaceId: {
    type: Schema.Types.ObjectId,
    index: true,
    required: true // Shared ID binding an Assistant and their Client(s)
  },
  preferences: {
    defaultReplyTone: { type: String, enum: ['PROFESSIONAL', 'CONCISE', 'WARM'], default: 'PROFESSIONAL' },
    autoClassifyOnSync: { type: Boolean, default: true }
  }
}, { timestamps: true });

// models/ConnectedAccount.model.js
const ConnectedAccountSchema = new Schema({
  workspaceId: { type: Schema.Types.ObjectId, required: true, index: true },
  connectedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  clientName: { type: String, required: true, trim: true }, // e.g., "Alex Rivera (CEO)"
  emailAddress: { type: String, required: true, lowercase: true, trim: true },
  provider: {
    type: String,
    enum: ['GMAIL', 'OUTLOOK', 'SIMULATED'],
    required: true
  },
  syncStatus: {
    state: { type: String, enum: ['CONNECTED', 'SYNCING', 'ERROR', 'DISCONNECTED'], default: 'CONNECTED' },
    lastSyncedAt: { type: Date, default: Date.now },
    errorMessage: { type: String, default: null }
  },
  isSimulated: { type: Boolean, default: true }
}, { timestamps: true });

ConnectedAccountSchema.index({ workspaceId: 1, emailAddress: 1 }, { unique: true });

// models/EmailThread.model.js
const ExtractedEventSchema = new Schema({
  title: { type: String, required: true },
  startTime: { type: Date, required: true },
  endTime: { type: Date },
  locationOrLink: { type: String },
  confidence: { type: Number, min: 0, max: 1 }
}, { _id: false });

const EmailThreadSchema = new Schema({
  workspaceId: { type: Schema.Types.ObjectId, required: true },
  accountId: { type: Schema.Types.ObjectId, ref: 'ConnectedAccount', required: true },
  externalThreadId: { type: String, required: true }, // Provider thread ID or seed ID
  subject: { type: String, required: true, trim: true },
  snippet: { type: String, trim: true },
  
  participants: [{
    name: { type: String, trim: true },
    email: { type: String, required: true, lowercase: true },
    roleInThread: { type: String, enum: ['SENDER', 'RECIPIENT', 'CC'], default: 'SENDER' }
  }],

  lastMessageAt: { type: Date, required: true },
  messageCount: { type: Number, default: 1, min: 1 },

  // Core Triage & Workflow Flags
  isUnread: { type: Boolean, default: true },
  isImportant: { type: Boolean, default: false },
  status: {
    type: String,
    enum: ['ACTIVE', 'COMPLETED', 'ARCHIVED'],
    default: 'ACTIVE'
  },

  // Primary Responsibility Classification (Core Requirement #3)
  replyResponsibility: {
    type: String,
    enum: ['ASSISTANT_TO_REPLY', 'CLIENT_TO_REPLY', 'NO_REPLY_NEEDED', 'NEEDS_REVIEW'],
    default: 'NEEDS_REVIEW'
  },
  classificationSource: {
    type: String,
    enum: ['AI', 'MANUAL_ASSISTANT', 'MANUAL_CLIENT'],
    default: 'AI'
  },

  // Secondary Organization Segments (Core Requirement #5)
  segments: [{
    type: String,
    enum: [
      'ACTION_REQUIRED',
      'WAITING_FOR_RESPONSE',
      'MEETINGS_APPOINTMENTS',
      'IMPORTANT',
      'GENERAL'
    ]
  }],

  // Embedded AI Intelligence Subdocument (Core Requirements #3, #4, #7)
  aiTriage: {
    confidenceScore: { type: Number, min: 0, max: 1, default: 0 },
    summary: { type: String, default: '' }, // Short summary for cards & detail view
    keyPoints: [{ type: String }],
    whyClientNeeded: { type: String, default: null }, // Displayed on Minimalist Client View
    reasoning: { type: String, default: '' }, // Why AI chose Assistant vs Client
    extractedEvents: [ExtractedEventSchema],
    lastAnalyzedAt: { type: Date }
  },

  // Client-to-Assistant Handoff State (Core Requirement #4)
  clientResolution: {
    actionState: {
      type: String,
      enum: ['PENDING', 'MARKED_HANDLED_BY_CLIENT', 'DELEGATED_TO_ASSISTANT'],
      default: 'PENDING'
    },
    clientNote: { type: String, trim: true, default: null }, // Instruction when handing over to PA
    updatedAt: { type: Date }
  }
}, { timestamps: true });

// Compound Indexes for High-Frequency Dashboard & Client Queries
// 1. Assistant Dashboard Filtering by Segment/Responsibility + Chronological Sort
EmailThreadSchema.index({
  workspaceId: 1,
  status: 1,
  replyResponsibility: 1,
  lastMessageAt: -1
});

// 2. Segment Multi-Key Index for Category Tabs
EmailThreadSchema.index({
  workspaceId: 1,
  status: 1,
  segments: 1,
  lastMessageAt: -1
});

// 3. Full-Text Search Index across Subject, Snippet, AI Summary, and Participants
EmailThreadSchema.index(
  {
    subject: 'text',
    snippet: 'text',
    'aiTriage.summary': 'text',
    'participants.name': 'text',
    'participants.email': 'text'
  },
  { weights: { subject: 10, 'participants.name': 6, 'aiTriage.summary': 4, snippet: 2 } }
);

// models/EmailMessage.model.js
const EmailMessageSchema = new Schema({
  threadId: { type: Schema.Types.ObjectId, ref: 'EmailThread', required: true, index: true },
  workspaceId: { type: Schema.Types.ObjectId, required: true },
  sender: {
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true }
  },
  recipients: [{
    name: { type: String },
    email: { type: String, required: true, lowercase: true },
    type: { type: String, enum: ['TO', 'CC', 'BCC'], default: 'TO' }
  }],
  bodyPlain: { type: String, required: true },
  bodyHtml: { type: String },
  isFromClientOrAssistant: { type: Boolean, default: false },
  sentByRole: { type: String, enum: ['EXTERNAL', 'ASSISTANT', 'CLIENT'], default: 'EXTERNAL' },
  receivedAt: { type: Date, default: Date.now, index: true }
}, { timestamps: true });

EmailMessageSchema.index({ threadId: 1, receivedAt: 1 });

// models/ReplyDraft.model.js
const ReplyDraftSchema = new Schema({
  threadId: { type: Schema.Types.ObjectId, ref: 'EmailThread', required: true, index: true },
  workspaceId: { type: Schema.Types.ObjectId, required: true },
  generatedByAI: { type: Boolean, default: true },
  promptInstructions: { type: String },
  tone: { type: String, enum: ['PROFESSIONAL', 'CONCISE', 'WARM'], default: 'PROFESSIONAL' },
  body: { type: String, required: true },
  status: {
    type: String,
    enum: ['DRAFT', 'APPROVED_AND_SENT', 'DISCARDED'],
    default: 'DRAFT'
  },
  approvedByUserId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  sentAt: { type: Date, default: null }
}, { timestamps: true });
```

---

## 4. REST API Specification

All endpoints are prefixed with `/api/v1` and return a standardized envelope:
`{ "success": boolean, "data": any, "meta"?: object, "error"?: { "code": string, "message": string } }`.

| Method | Route | Auth / Role | Request Body / Query Params | Response Shape (`data`) | Error Codes |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **POST** | `/auth/register` | Public | `{ name, email, password, role, seedSampleInbox?: boolean }` | `{ token, user, workspaceId, seededCount }` | `400` Validation<br>`409` Email exists |
| **POST** | `/auth/login` | Public | `{ email, password }` | `{ token, user, connectedAccounts }` | `401` Invalid credentials |
| **POST** | `/auth/switch-role` | `ASSISTANT` or `CLIENT` | `{ targetRole: "ASSISTANT" \| "CLIENT" }` *(Prototype evaluator helper)* | `{ token, activeRole }` | `403` Unauthorized |
| **GET** | `/accounts` | `ASSISTANT` | *None* | `[ { _id, provider, emailAddress, clientName, syncStatus } ]` | `401` Unauthenticated |
| **POST** | `/accounts/connect` | `ASSISTANT` | `{ provider: "GMAIL"\|"OUTLOOK", emailAddress, clientName, useSampleData: boolean }` | `{ account, initialSyncSummary: { totalThreads, classified } }` | `400` Invalid provider<br>`409` Account already linked |
| **POST** | `/accounts/:id/sync` | `ASSISTANT` | `{ simulateNewIncoming?: boolean }` | `{ syncedCount, updatedThreads: [Thread] }` | `404` Account not found<br>`502` Sync/AI failure |
| **GET** | `/dashboard/metrics` | `ASSISTANT` | `?accountId=optional` | `{ total, unread, important, actionRequired, waitingForResponse, assistantToReply, clientToReply, needsReview, upcomingMeetings: [Event] }` | `401` Unauthenticated |
| **GET** | `/threads` | `ASSISTANT` | `?responsibility=ASSISTANT_TO_REPLY` `&segment=ACTION_REQUIRED` `&isUnread=true` `&search=keyword` `&page=1&limit=20` | `{ threads: [Thread], pagination: { total, page, pages } }` | `400` Invalid filter enum |
| **GET** | `/threads/:id` | `ASSISTANT`, `CLIENT` | *None* | `{ thread: Thread, messages: [EmailMessage], activeDraft: ReplyDraft \| null }` | `403` Client accessing non-client thread<br>`404` Not found |
| **PATCH** | `/threads/:id/classify` | `ASSISTANT` | `{ replyResponsibility, segments?: [String], reasonNote?: String }` | `{ thread: Thread }` *(Sets `classificationSource: "MANUAL_ASSISTANT"`)* | `400` Invalid enum<br>`404` Thread not found |
| **PATCH** | `/threads/:id/status` | `ASSISTANT` | `{ isUnread?: boolean, isImportant?: boolean, status?: "ACTIVE"\|"COMPLETED"\|"ARCHIVED" }` | `{ thread: Thread }` | `404` Thread not found |
| **POST** | `/threads/:id/reanalyze` | `ASSISTANT` | `{ forceOverride?: boolean }` | `{ aiTriage: Object, replyResponsibility: String }` | `404` Not found<br>`503` LLM unavailable |
| **POST** | `/threads/:id/draft-reply` | `ASSISTANT` | `{ instructions?: String, tone?: "PROFESSIONAL"\|"CONCISE"\|"WARM" }` | `{ draft: ReplyDraft }` | `404` Thread not found<br>`503` LLM error |
| **POST** | `/threads/:id/send-reply` | `ASSISTANT` | `{ draftId?: ObjectId, finalBody: String, approved: true, markCompleted?: boolean }` | `{ sentMessage: EmailMessage, updatedThread: Thread }` | `400` `approved` must be `true`<br>`404` Thread not found |
| **GET** | `/client/threads` | `CLIENT` (or `ASSISTANT` preview) | `?filter=PENDING\|HANDLED` | `{ threads: [ { _id, subject, participants, lastMessageAt, aiTriage: { summary, whyClientNeeded, extractedEvents }, clientResolution } ] }` | `401` Unauthenticated |
| **PATCH** | `/client/threads/:id/action` | `CLIENT` | `{ action: "MARK_HANDLED" \| "DELEGATE_TO_ASSISTANT", clientNote?: String }` | `{ thread: Thread, message: String }` | `400` Invalid action<br>`404` Thread not found |
| **POST** | `/ai/query` | `ASSISTANT` | `{ query: String, threadId?: ObjectId }` *(e.g., "What am I waiting for a response on?")* | `{ answer: String, referencedThreads: [Thread], suggestedActions: [String] }` | `400` Empty query<br>`503` LLM error |

---

## 5. Backend Folder Structure

Following a clean, modular **Controller $\rightarrow$ Service $\rightarrow$ Model** layered architecture with dedicated AI orchestration and realistic seed pipelines:

```text
backend/
├── src/
│   ├── config/
│   │   ├── env.config.js            # Zod-validated environment variables (MONGO_URI, GEMINI_API_KEY, JWT_SECRET)
│   │   ├── db.config.js             # Mongoose connection pool & lifecycle events
│   │   └── llm.config.js            # Gemini / OpenAI SDK client initialization & JSON schema definitions
│   │
│   ├── models/
│   │   ├── User.model.js            # Assistant & Client user records + workspaceId binding
│   │   ├── ConnectedAccount.model.js# Simulated/OAuth Gmail & Outlook account states
│   │   ├── EmailThread.model.js     # Primary thread metadata, responsibility enum, segments, aiTriage subdoc
│   │   ├── EmailMessage.model.js    # Individual chronological messages in a thread
│   │   └── ReplyDraft.model.js      # AI-generated drafts pending human review & approval
│   │
│   ├── middlewares/
│   │   ├── auth.middleware.js       # JWT verification & req.user attachment
│   │   ├── rbac.middleware.js       # Role guards: requireRole(['ASSISTANT']) vs ['CLIENT', 'ASSISTANT']
│   │   ├── validate.middleware.js   # Zod request schema validator (body, query, params)
│   │   └── error.middleware.js      # Centralized error handler with standardized JSON error envelopes
│   │
│   ├── services/
│   │   ├── auth.service.js          # Registration, login, workspace provisioning, role-switch token minting
│   │   ├── account.service.js       # Account connection, sync status transitions, trigger seed/live sync
│   │   ├── thread.service.js        # Segment filtering, metric aggregations, manual overrides, client delegation
│   │   ├── ai-triage.service.js     # LLM auto-classification, confidence thresholding, event/date extraction
│   │   ├── ai-assistant.service.js  # Natural language inbox Q&A (Intent -> Mongo filter + RAG) & reply drafting
│   │   └── seed.service.js          # Curated, realistic multi-turn executive email threads for prototype demo
│   │
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── account.controller.js
│   │   ├── dashboard.controller.js
│   │   ├── thread.controller.js
│   │   ├── client.controller.js
│   │   └── ai.controller.js
│   │
│   ├── routes/
│   │   ├── index.js                 # Mounts v1 route modules
│   │   ├── auth.routes.js
│   │   ├── account.routes.js
│   │   ├── dashboard.routes.js
│   │   ├── thread.routes.js
│   │   ├── client.routes.js
│   │   └── ai.routes.js
│   │
│   ├── utils/
│   │   ├── ApiError.js              # Custom operational error class with HTTP status & error code
│   │   ├── asyncHandler.js          # Express async/await wrapper
│   │   └── prompts.js               # System prompts & structured output JSON schemas for Triage, Drafts, and Q&A
│   │
│   └── app.js                       # Express app setup (CORS, Helmet, Morgan, JSON parser, Routes, Error handler)
│
├── server.js                        # HTTP server entry point & graceful shutdown handler
├── package.json
└── .env.example
```

---
---

# PART 2: UI/UX Architecture, Design System & React Component Specification

## 6. User Flow & Navigation Map

The application is architected around two distinct yet synchronized experiences: the **High-Density Assistant Command Center** (`/dashboard`) and the **Zero-Noise Executive Client Portal** (`/client`). A persistent **Prototype Role-Switch Bar** sits at the top of the viewport, enabling evaluators to toggle between Assistant and Client views in one click to verify real-time bi-directional updates.

### 6.1 Mermaid User Flow & Route Architecture

```mermaid
flowchart TD
    %% Entry & Auth
    Start(["🌐 Visit App Root (/)"]) --> AuthCheck{"Valid JWT in<br/>AuthContext?"}
    AuthCheck -- "No" --> AuthScreen["🔐 /login & /register<br/>(Split-Screen Onboarding + 1-Click Demo Seed)"]
    AuthScreen -- "POST /auth/login or /register" --> AccountCheck{"Connected Email<br/>Accounts > 0?"}
    AuthCheck -- "Yes" --> RoleRouter{"Active User Role?"}

    %% Onboarding Flow
    AccountCheck -- "No (0 Accounts)" --> OnboardingWizard["🔌 /onboarding/connect<br/>(Gmail / Outlook Simulated OAuth + Sync Progress)"]
    OnboardingWizard -- "POST /accounts/connect" --> RoleRouter
    AccountCheck -- "Yes" --> RoleRouter

    %% Role-Based Routing
    RoleRouter -- "role === 'ASSISTANT'" --> AssistantShell["🖥️ /dashboard<br/>(Assistant Command Center)"]
    RoleRouter -- "role === 'CLIENT'" --> ClientShell["📱 /client<br/>(Minimalist Executive Portal)"]

    %% Prototype Role Switcher (Global Header)
    AssistantShell <== "POST /auth/switch-role<br/>(Instant Evaluator Toggle)" ==> ClientShell

    %% Assistant Sub-Flows
    subgraph AssistantExperience ["Assistant Experience (Protected: ASSISTANT)"]
        AssistantShell --> MetricsBar["📊 KPI Bento Strip & Upcoming Meetings"]
        AssistantShell --> SegmentNav["🗂️ Segment & Responsibility Sidebar<br/>(All, Assistant, Client, Needs Review, Meetings, Waiting)"]
        SegmentNav --> ThreadList["📬 Filtered Thread List<br/>(Search, Unread/Important Filters, Responsibility Badges)"]
        ThreadList --> ThreadDetail["📖 Split-Pane Thread Inspector<br/>(AI Triage Card, Message History, Override Controls)"]
        
        ThreadDetail --> ManualOverride["🔄 Manual Responsibility Override<br/>(PATCH /threads/:id/classify)"]
        ThreadDetail --> AIDraftComposer["✍️ AI Draft & Approval Composer<br/>(POST /draft-reply ➔ Human Edit ➔ POST /send-reply)"]
        AssistantShell --> AICopilotDrawer["🤖 AI Inbox Copilot Drawer (Cmd+K)<br/>(POST /ai/query — Global & Thread-Scoped Q&A)"]
    end

    %% Client Sub-Flows
    subgraph ClientExperience ["Minimalist Client Experience (Protected: CLIENT)"]
        ClientShell --> ClientQueue["🎯 'Requires Your Attention' Feed<br/>(GET /client/threads — Strictly CLIENT_TO_REPLY)"]
        ClientQueue --> ClientCard["🃏 Executive Summary Card<br/>(AI Summary + 'Why Your Input is Needed' + Dates)"]
        ClientCard --> ClientThreadModal["🔍 Original Conversation Drawer<br/>(GET /threads/:id)"]
        ClientCard --> ClientMarkHandled["✅ Mark as Handled<br/>(PATCH /client/threads/:id/action)"]
        ClientCard --> ClientDelegate["🤝 Hand Off to Assistant + Note<br/>(PATCH /client/threads/:id/action ➔ Moves to PA Queue)"]
    end

    %% Styling
    classDef auth fill:#1e293b,stroke:#64748b,color:#f8fafc,stroke-width:2px;
    classDef pa fill:#1e3a8a,stroke:#3b82f6,color:#eff6ff,stroke-width:2px;
    classDef client fill:#065f46,stroke:#10b981,color:#ecfdf5,stroke-width:2px;
    classDef ai fill:#581c87,stroke:#a855f7,color:#faf5ff,stroke-width:2px;

    class Start,AuthCheck,AuthScreen,AccountCheck,OnboardingWizard,RoleRouter auth;
    class AssistantShell,MetricsBar,SegmentNav,ThreadList,ThreadDetail,ManualOverride pa;
    class ClientShell,ClientQueue,ClientCard,ClientThreadModal,ClientMarkHandled,ClientDelegate client;
    class AIDraftComposer,AICopilotDrawer ai;
```

---

## 7. Tailwind Design System & Tokens

### 7.1 Visual Direction & Dual-Persona Philosophy
* **Assistant Dashboard Aesthetic:** *Linear / Superhuman productivity aesthetic*—crisp `1px` borders (`slate-200` light / `slate-800` dark), high information density, scannable semantic pills, and keyboard-first ergonomics.
* **Client View Aesthetic:** *Apple Mail / Stripe Executive Portal aesthetic*—generous whitespace, warm paper-like card surfaces, zero sidebar clutter, larger editorial typography, and unmistakable two-button decision architecture.
* **Color-Blind Safe AI Responsibility System:** Every AI classification badge pairs a **distinct semantic hue**, a **high-contrast border**, and a **unique Lucide icon** so color is never the sole indicator of meaning:
  * **Assistant to Reply (`ASSISTANT_TO_REPLY`):** Indigo (`bg-indigo-50 text-indigo-700 border-indigo-200`, Icon: `Sparkles` / `UserCheck`)
  * **Client to Reply (`CLIENT_TO_REPLY`):** Amber/Gold (`bg-amber-50 text-amber-800 border-amber-300`, Icon: `Crown` / `AlertCircle`)
  * **No Reply Needed (`NO_REPLY_NEEDED`):** Emerald/Neutral (`bg-emerald-50 text-emerald-700 border-emerald-200`, Icon: `CheckCircle2`)
  * **Needs Review (`NEEDS_REVIEW`):** Rose (`bg-rose-50 text-rose-700 border-rose-300`, Icon: `HelpCircle`)

### 7.2 CSS Variables (`src/index.css`)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  :root {
    /* Surface & Background Tokens */
    --background: 210 20% 98%;          /* #F8FAFC - App canvas */
    --surface: 0 0% 100%;               /* #FFFFFF - Cards & Panels */
    --surface-elevated: 210 40% 96.1%;  /* #F1F5F9 - Hover & Active Row */
    --foreground: 222.2 84% 4.9%;       /* #0F172A - Primary Ink */
    --muted: 210 40% 96.1%;             /* #F1F5F9 - Muted backgrounds */
    --muted-foreground: 215.4 16.3% 44%;/* #64748B - Secondary text (AA 4.6:1) */

    /* Brand & AI Accent Tokens */
    --primary: 238.7 83.5% 58.6%;       /* #4F46E5 - Indigo 600 */
    --primary-foreground: 0 0% 100%;    /* #FFFFFF */
    --ai-accent: 262.1 83.3% 57.8%;     /* #7C3AED - Violet 600 (AI Intelligence) */
    --ai-surface: 264 100% 98%;         /* #FAF5FF - Subtle AI Summary Box fill */

    /* Semantic Responsibility Tokens */
    --resp-assistant-bg: 238 100% 97%;  /* #EEF2FF */
    --resp-assistant-fg: 244 55% 41%;   /* #3730A3 (Contrast 8.2:1) */
    --resp-client-bg: 48 100% 96%;      /* #FFFBEB */
    --resp-client-fg: 28 73% 30%;       /* #854D0E (Contrast 7.4:1) */
    --resp-none-bg: 152 81% 96%;        /* #ECFDF5 */
    --resp-none-fg: 163 72% 24%;        /* #115E59 (Contrast 7.8:1) */
    --resp-review-bg: 355 100% 97%;     /* #FFF1F2 */
    --resp-review-fg: 345 83% 34%;      /* #9F1239 (Contrast 7.9:1) */

    /* Borders, Rings & Radius */
    --border: 214.3 31.8% 91.4%;        /* #E2E8F0 */
    --ring: 238.7 83.5% 58.6%;          /* #4F46E5 */
    --radius: 0.625rem;                 /* 10px base radius */
  }

  .dark {
    --background: 222.2 84% 4.9%;       /* #020617 */
    --surface: 217.2 32.6% 10%;         /* #0F172A */
    --surface-elevated: 217.2 32.6% 15%;/* #1E293B */
    --foreground: 210 40% 98%;          /* #F8FAFC */
    --muted: 217.2 32.6% 15%;           /* #1E293B */
    --muted-foreground: 215 20.2% 68%;  /* #94A3B8 */

    --primary: 234 89% 74%;             /* #818CF8 */
    --primary-foreground: 222.2 84% 4.9%;
    --ai-accent: 258 90% 76%;           /* #A78BFA */
    --ai-surface: 263 45% 12%;

    --resp-assistant-bg: 244 47% 16%;
    --resp-assistant-fg: 226 100% 88%;
    --resp-client-bg: 32 65% 15%;
    --resp-client-fg: 48 96% 82%;
    --resp-none-bg: 164 60% 13%;
    --resp-none-fg: 152 76% 80%;
    --resp-review-bg: 345 62% 16%;
    --resp-review-fg: 352 100% 86%;

    --border: 217.2 32.6% 18%;
    --ring: 234 89% 74%;
  }
}
```

### 7.3 `tailwind.config.js` Specification

```javascript
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Plus Jakarta Sans', 'Inter', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        background: 'hsl(var(--background))',
        surface: {
          DEFAULT: 'hsl(var(--surface))',
          elevated: 'hsl(var(--surface-elevated))',
        },
        foreground: 'hsl(var(--foreground))',
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        ai: {
          DEFAULT: 'hsl(var(--ai-accent))',
          surface: 'hsl(var(--ai-surface))',
        },
        responsibility: {
          assistant: {
            bg: 'hsl(var(--resp-assistant-bg))',
            fg: 'hsl(var(--resp-assistant-fg))',
          },
          client: {
            bg: 'hsl(var(--resp-client-bg))',
            fg: 'hsl(var(--resp-client-fg))',
          },
          none: {
            bg: 'hsl(var(--resp-none-bg))',
            fg: 'hsl(var(--resp-none-fg))',
          },
          review: {
            bg: 'hsl(var(--resp-review-bg))',
            fg: 'hsl(var(--resp-review-fg))',
          },
        },
        border: 'hsl(var(--border))',
        ring: 'hsl(var(--ring))',
      },
      borderRadius: {
        xl: 'calc(var(--radius) + 4px)',
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        'card-subtle': '0 1px 3px 0 rgb(15 23 42 / 0.04), 0 1px 2px -1px rgb(15 23 42 / 0.04)',
        'ai-glow': '0 0 0 1px hsl(var(--ai-accent) / 0.25), 0 4px 20px -2px hsl(var(--ai-accent) / 0.12)',
        'floating': '0 12px 32px -4px rgb(15 23 42 / 0.12), 0 4px 12px -2px rgb(15 23 42 / 0.06)',
      },
    },
  },
  plugins: [],
};
```

---

## 8. Wireframe & Layout Specifications

### 8.1 Global Prototype Bar (`<PrototypeRoleSwitcherBar/>`)
* **Purpose:** Allows evaluators to test both user personas and trigger simulated incoming emails without logging out.
* **Layout:** Sticky top bar (`h-10 px-4 bg-slate-900 text-slate-100 flex items-center justify-between text-xs`).
* **Interactive Controls:**
  * **Left:** Connected Account Status Pill (`🟢 Connected: alex.rivera@apexventures.io (Gmail) • Last synced 1m ago`) + `[Sync / Simulate New Email]` button (`POST /accounts/:id/sync`).
  * **Right:** Two-state segmented pill toggle: `[👩‍💼 Assistant Dashboard]` $\leftrightarrow$ `[👔 Minimalist Client View]` (`POST /auth/switch-role`).

### 8.2 Screen 1: Onboarding & Email Account Connection (`/login`, `/onboarding/connect`)
* **Layout Structure:** `grid grid-cols-1 lg:grid-cols-12 min-h-screen`
  * **Left Column (`lg:col-span-5`):** Value proposition showcase displaying a live preview of the AI Responsibility Triage card (`Assistant to Reply` vs. `Client to Reply`).
  * **Right Column (`lg:col-span-7`):** Step-by-step interactive card (`max-w-md mx-auto`):
    1. **Step 1 (Authentication):** Sign In / Sign Up form OR a primary **`[🚀 Launch Instant Demo Workspace]`** CTA that registers a pre-configured Assistant + Client workspace with realistic executive threads (`POST /auth/register` with `seedSampleInbox: true`).
    2. **Step 2 (Connect Client Email):** Provider selection cards for **Google Workspace (Gmail)** and **Microsoft 365 (Outlook)**.
    3. **Step 3 (Sync & AI Triage Progress):** Animated 3-stage progress stepper (`Authenticating OAuth2` $\rightarrow$ `Fetching Conversations` $\rightarrow$ `AI Classifying Reply Responsibility`).

### 8.3 Screen 2: Assistant Command Center (`/dashboard`)
* **Layout Structure (3-Pane Responsive Workbench):**
  * **Desktop (`lg:grid lg:grid-cols-12 h-[calc(100vh-2.5rem)] overflow-hidden`):**
    * **Pane 1: Navigation & Segments Sidebar (`lg:col-span-2 border-r border-border bg-surface flex flex-col justify-between p-3`)**
    * **Pane 2: Metrics Strip + Filterable Thread Feed (`lg:col-span-4 border-r border-border flex flex-col h-full overflow-hidden`)**
    * **Pane 3: Active Thread Inspector & AI Reply Composer (`lg:col-span-6 flex flex-col h-full overflow-y-auto bg-surface`)**
  * **Mobile / Tablet (`< lg`):** Collapsible slide-over drawer for Pane 1; Pane 2 fills viewport; selecting a thread slides Pane 3 over as a full-screen sheet with a `[← Back to Inbox]` header.

```text
+--------------------------------------------------------------------------------------------------+
| [🟢 Gmail Synced] [⚡ Simulate Incoming Email]          Role View: [👩‍💼 Assistant*] [👔 Client] |
+--------------------+----------------------------------+------------------------------------------+
| PANE 1: SEGMENTS   | PANE 2: METRICS & THREAD LIST    | PANE 3: THREAD INSPECTOR & AI COMPOSER   |
|                    | +------------------------------+ |                                          |
| [✨ Ask AI (Cmd+K)]| |Unread: 4 |PA Reply: 5|Client:3| | Subject: Series B Term Sheet Revisions   |
|                    | +------------------------------+ | [👑 Client to Reply ▾] [⭐] [✓ Complete] |
| RESPONSIBILITY     | [🔍 Search emails, summaries...] | ---------------------------------------- |
| • All Inbox   (14) | [All] [Unread] [Needs Review ⚠️] | 🧠 AI TRIAGE & SUMMARY (Confidence: 94%) |
| • PA to Reply  (5) | -------------------------------- | • Summary: Lead investor asks Alex to    |
| • Client Reply (3) | > 🔴 [👑 Client to Reply]   2m   |   approve final board seat clause.       |
| • Needs Review (1) |   Sarah Chen • Series B Term...  | • Why Client: Requires CEO governance    |
| • No Reply     (5) |   "AI: Asks CEO approval on..."  |   sign-off.                              |
|                    |   [🤝 Delegated Note Attached]   | • 📅 Extracted: Board Call - Thu 3:00 PM |
| CATEGORIES         | -------------------------------- | ---------------------------------------- |
| • Action Req   (6) |   🔵 [✨ PA to Reply]      18m   | 💬 CONVERSATION HISTORY (3 Messages)     |
| • Waiting      (2) |   Marcus Vance • Reschedule Q4   | [Message 1 - Collapsed]                  |
| • Meetings 📅  (3) |   "AI: Routine calendar..."      | [Message 3 - Expanded Full Body]         |
| • Important ⭐ (4) | -------------------------------- | ---------------------------------------- |
| • General      (4) |   ⚪ [✓ No Reply Needed]    1h   | ✍️ AI DRAFT COMPOSER                     |
|                    |   Stripe • Monthly Invoice       | Tone: [Professional*] [Concise] [Warm]   |
| ACCOUNTS           |                                  | [✨ Generate AI Draft]                   |
| 🟢 alex@apex.io    |                                  | +--------------------------------------+ |
| + Connect Account  |                                  | | Editable Draft Textarea...           | |
|                    |                                  | +--------------------------------------+ |
|                    |                                  | [☑️ I have reviewed & approve] [Send ➤] |
+--------------------+----------------------------------+------------------------------------------+
```

#### Key Interactive Sub-Views in Assistant Dashboard:
1. **Top KPI & Upcoming Meetings Strip (`<DashboardMetricsStrip/>`):**
   * Compact horizontal strip at the top of Pane 2/3 displaying clickable counters (`Unread`, `Assistant to Reply`, `Client to Reply`, `Waiting for Response`, `Upcoming Meetings`). Clicking any counter filters the thread list immediately.
   * Clicking `Upcoming Meetings` expands a popover card listing AI-extracted appointments (`title`, `startTime`, `locationOrLink`, and link to source thread).
2. **Thread List Card (`<ThreadListItem/>`):**
   * Displays: Unread dot, Sender Name, Timestamp, Subject line, **AI Responsibility Badge** (`Assistant to Reply`, `Client to Reply`, `No Reply Needed`, `Needs Review`), **1-line AI Summary preview** (prefixed with `✨`), and a special **`🤝 Client Note`** chip if the client delegated the email back to the assistant.
3. **AI Triage Banner & Manual Override (`<AITriageCard/>`):**
   * Pinned at the top of Pane 3 with a subtle violet border (`shadow-ai-glow`).
   * Shows the AI Summary, bulleted Key Points, Extracted Calendar Dates, and the AI's classification reasoning.
   * Includes an inline `<ResponsibilityOverrideSelect/>` dropdown. When changed by the assistant, it fires `PATCH /threads/:id/classify`, displays a `"Manually set by Assistant"` lock badge, and shows a toast with an `[Undo]` action.
4. **AI Reply Composer with Mandatory Human Approval (`<AIReplyComposer/>`):**
   * Features tone pills (`Professional`, `Concise`, `Warm`) and a custom instruction input (`"Tell them Tuesday at 3 PM works"`).
   * Clicking `[✨ Draft with AI]` calls `POST /threads/:id/draft-reply` and streams/populates the editable `<textarea>`.
   * **Approval Guardrail:** The `[Approve & Send Reply]` button (`POST /threads/:id/send-reply`) requires the assistant to review/edit the draft and explicitly click `[Approve & Send]`, satisfying the requirement that AI-generated replies are reviewed and approved before sending.
5. **AI Inbox Copilot Drawer (`<AICopilotDrawer/>`):**
   * Triggered via the top bar or `Cmd/Ctrl + K`.
   * Includes 1-click prompt chips from the Notion spec:
     * *"Show me emails that need my attention"*
     * *"What am I waiting for a response on?"*
     * *"Which emails require the client's attention?"*
     * *"Why has this email been assigned to the client?"*
   * Renders markdown answers alongside clickable `<ThreadCitationCard/>` pills that open the referenced conversation directly.

### 8.4 Screen 3: Minimalist Client-Facing View (`/client`)
* **Design Mandate:** Ultra-clean, zero-clutter executive portal. No complex sidebars, no raw inbox noise, no administrative threads.
* **Layout Structure:** Centered single-column container (`max-w-3xl mx-auto py-8 px-4 sm:px-6`).

```text
+-----------------------------------------------------------------------------------+
| [🟢 Gmail Synced]                                Role View: [👩‍💼 Assistant] [👔 Client*] |
+-----------------------------------------------------------------------------------+
|                                                                                   |
|   Good Evening, Alex.                                                             |
|   You have 3 conversations requiring your personal input today.                   |
|   (11 other emails are being handled by your Assistant.)                          |
|                                                                                   |
|   Filter: [ Needs Your Attention (3) * ]   [ Handled & Delegated (4) ]            |
|                                                                                   |
|   +---------------------------------------------------------------------------+   |
|   | 👑 REQUIRES YOUR INPUT                                    Received 14m ago|   |
|   | From: Sarah Chen (Managing Partner, Sequoia)                              |   |
|   | Subject: Series B Term Sheet — Final Board Seat Clause                    |   |
|   |                                                                           |   |
|   | ✨ AI Executive Summary                                                   |   |
|   | Sarah sent the revised Series B term sheet. Legal cleared the liquidation |   |
|   | preference, but they need your personal confirmation on the observer seat.|   |
|   |                                                                           |   |
|   | 🎯 Why Your Reply is Needed                                               |   |
|   | Direct governance approval requested from CEO; cannot be delegated to PA  |   |
|   | without explicit instruction.                                             |   |
|   |                                                                           |   |
|   | [🔍 Read Original Thread (3)]    [✓ Mark as Handled]  [🤝 Ask PA to Handle]|   |
|   +---------------------------------------------------------------------------+   |
|   | 🤝 Quick Instruction for Assistant (Optional):                            |   |
|   | [ "Tell Sarah we accept the observer clause, set up signing for Fri" ]    |   |
|   |                                              [Cancel] [Confirm Handoff ➤] |   |
|   +---------------------------------------------------------------------------+   |
+-----------------------------------------------------------------------------------+
```

#### Key Interactive States in Client View:
1. **Reassurance Header:** Explicitly tells the client how many emails require their input *and* how many emails the Assistant has already shielded them from (`"11 other emails are being handled by your Assistant"`).
2. **Action 1 — `[🤝 Ask Assistant to Handle]`:** Expands a smooth inline micro-form allowing the client to type a quick 1-line instruction (or click a quick chip like *"Please schedule this"*, *"Politely decline"*, *"Draft a yes and send"*). Submitting calls `PATCH /client/threads/:id/action` (`DELEGATE_TO_ASSISTANT`), animates the card out of the client's queue, and immediately places it at the top of the Assistant's `Assistant to Reply` queue with a high-visibility **`🤝 Delegated by Client`** banner.
3. **Action 2 — `[✓ Mark as Handled]`:** Calls `PATCH /client/threads/:id/action` (`MARK_HANDLED`), moving the card to the `Handled` tab and updating the Assistant's dashboard.
4. **Action 3 — `[🔍 Read Original Thread]`:** Opens a clean slide-over drawer (`GET /threads/:id`) so the client can inspect the verbatim messages without leaving their minimalist feed.

### 8.5 UX States: Skeletons, Empty States & Error Boundaries

| View / Component | Loading State (Skeleton) | Empty State | Error State |
| :--- | :--- | :--- | :--- |
| **Thread List (`Pane 2`)** | 6 shimmer rows (`animate-pulse`) mimicking badge + sender + subject + AI snippet. | Custom illustration + contextual copy (e.g., in `Needs Review`: *"All caught up! AI classified all incoming emails with high confidence."*). | Inline retry card (`bg-rose-50 border-rose-200`) with `[Retry Sync]` button. |
| **AI Triage & Re-analysis** | Violet shimmer pulse over the AI Triage card with step text (`"Analyzing conversation history & responsibility..."`). | If unanalyzed: `[✨ Run AI Triage]` CTA button. | Graceful fallback banner: `"AI service temporarily busy — showing rule-based triage. [Retry]"`. |
| **Client View Queue** | 3 stacked executive card skeletons (`h-52 rounded-xl animate-pulse`). | Celebratory zero-inbox state: *"✨ Inbox Zero for You. Your assistant is handling everything else."* + button to view handled items. | Toast alert + optimistic rollback if delegation PATCH fails. |

---

## 9. React Component Tree & State Plan

### 9.1 State Management Architecture
* **Global Auth & Role Context (`AuthContext`):** Holds `user`, `token`, `activeRole` (`ASSISTANT` | `CLIENT`), `connectedAccounts`, and `switchRole()` action. Persisted in `localStorage`.
* **Inbox Filter & Selection Store (`InboxContext` / URL Search Params):** Syncs `responsibility`, `segment`, `searchQuery`, `isUnread`, and `selectedThreadId` with URL query parameters (`?responsibility=ASSISTANT_TO_REPLY&threadId=...`) so switching segments or refreshing the browser never loses context.
* **Server State & Optimistic Updates (`Custom Hooks + Fetch/Axios Service`):** Encapsulated in domain hooks (`useThreads`, `useThreadDetail`, `useClientThreads`, `useDashboardMetrics`, `useAIAssistant`) with optimistic UI mutations for classification overrides and client handoffs.

### 9.2 Component Hierarchy Mapped to Phase 1 API Endpoints

```text
src/
├── context/
│   ├── AuthContext.jsx                  # POST /auth/login, POST /auth/register, POST /auth/switch-role
│   ├── ThemeContext.jsx                 # Light / Dark mode CSS variable toggle
│   └── ToastContext.jsx                 # Accessible aria-live feedback notifications
│
├── hooks/
│   ├── useAccounts.js                   # GET /accounts, POST /accounts/connect, POST /accounts/:id/sync
│   ├── useDashboardMetrics.js           # GET /dashboard/metrics
│   ├── useThreads.js                    # GET /threads (with segment, responsibility, search, unread params)
│   ├── useThreadDetail.js               # GET /threads/:id, PATCH /classify, PATCH /status, POST /reanalyze
│   ├── useReplyDraft.js                 # POST /threads/:id/draft-reply, POST /threads/:id/send-reply
│   ├── useClientThreads.js              # GET /client/threads, PATCH /client/threads/:id/action
│   └── useAICopilot.js                  # POST /ai/query
│
├── components/
│   ├── layout/
│   │   ├── PrototypeRoleSwitcherBar.jsx # Top evaluator bar: Role toggle + Simulate Incoming Email button
│   │   ├── AssistantLayout.jsx          # 3-pane responsive shell + keyboard shortcut listener
│   │   └── ClientMinimalLayout.jsx      # Centered single-column minimalist executive shell
│   │
│   ├── ui/                              # Atomic Tailwind Primitives
│   │   ├── ResponsibilityBadge.jsx      # Semantic pill + icon (Assistant, Client, No Reply, Needs Review)
│   │   ├── SegmentChip.jsx              # Category badge (Action Required, Waiting, Meetings, Important)
│   │   ├── ConfidenceMeter.jsx          # Visual bar/percentage for AI confidenceScore
│   │   ├── Skeleton.jsx                 # Reusable shimmer placeholders
│   │   ├── Modal.jsx                    # Focus-trapped accessible dialog
│   │   └── EmptyState.jsx               # Contextual zero-result display
│   │
│   ├── onboarding/
│   │   ├── AuthCard.jsx                 # Login / Register + 1-Click Instant Demo Workspace button
│   │   ├── ProviderConnectModal.jsx     # Gmail / Outlook connection cards & simulated OAuth flow
│   │   └── SyncStatusIndicator.jsx      # Live sync pill (CONNECTED, SYNCING, ERROR)
│   │
│   ├── assistant/
│   │   ├── SegmentSidebar.jsx           # Responsibility queues, Category segments, Connected Accounts list
│   │   ├── DashboardMetricsStrip.jsx    # KPI counters + Upcoming Meetings popover
│   │   ├── ThreadFilterBar.jsx          # Debounced search input + Unread/Important quick toggles
│   │   ├── ThreadList.jsx               # Virtualized/scrollable list of ThreadListItem cards
│   │   ├── ThreadListItem.jsx           # Individual email card with AI summary & responsibility badge
│   │   ├── ThreadInspector.jsx          # Right-pane container for active conversation
│   │   ├── AITriagePanel.jsx            # AI summary, key points, extracted dates, manual override select
│   │   ├── ClientDelegationAlert.jsx    # Highlighted banner when Client hands thread back with a note
│   │   ├── MessageTimeline.jsx          # Accordion of chronological EmailMessage items
│   │   ├── AIReplyComposer.jsx          # Tone selector, AI draft generator, edit box, approval checkbox & send
│   │   └── AICopilotDrawer.jsx          # Slide-over natural language Q&A assistant with prompt chips
│   │
│   └── client/
│       ├── ClientWelcomeHeader.jsx      # Reassurance summary ("3 need your input • 11 handled by PA")
│       ├── ClientDecisionCard.jsx       # Executive summary, "Why Your Reply is Needed", 1-click actions
│       ├── DelegateToAssistantForm.jsx  # Inline note input + quick instruction chips for PA handoff
│       └── ClientThreadDrawer.jsx       # Clean read-only slide-over to inspect original email messages
│
└── pages/
    ├── OnboardingPage.jsx
    ├── AssistantDashboardPage.jsx
    └── ClientPortalPage.jsx
```

### 9.3 Complete API-to-Component Verification Matrix

| Phase 1 API Endpoint | Consuming Hook / Context | UI Component(s) | UX Trigger & State Update |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/auth/register` | `AuthContext` | `AuthCard.jsx` | Form submit or `[Launch Demo Workspace]` $\rightarrow$ seeds inbox & redirects to `/dashboard`. |
| `POST /api/v1/auth/login` | `AuthContext` | `AuthCard.jsx` | Authenticates user & loads connected accounts. |
| `POST /api/v1/auth/switch-role` | `AuthContext` | `PrototypeRoleSwitcherBar.jsx` | Instant toggle between `/dashboard` (`ASSISTANT`) and `/client` (`CLIENT`). |
| `GET /api/v1/accounts` | `useAccounts` | `SegmentSidebar.jsx`, `PrototypeRoleSwitcherBar.jsx` | Displays connected Gmail/Outlook accounts and sync timestamps. |
| `POST /api/v1/accounts/connect` | `useAccounts` | `ProviderConnectModal.jsx` | Connects new Gmail/Outlook account & triggers initial AI triage. |
| `POST /api/v1/accounts/:id/sync` | `useAccounts` | `PrototypeRoleSwitcherBar.jsx` | Simulates incoming email arrival, runs AI triage, refreshes metrics & thread list. |
| `GET /api/v1/dashboard/metrics` | `useDashboardMetrics` | `DashboardMetricsStrip.jsx`, `SegmentSidebar.jsx`, `ClientWelcomeHeader.jsx` | Populates unread/segment counts and upcoming meeting badges. |
| `GET /api/v1/threads` | `useThreads` | `ThreadList.jsx`, `ThreadFilterBar.jsx` | Fetches paginated, filtered threads by responsibility, segment, or search query. |
| `GET /api/v1/threads/:id` | `useThreadDetail` | `ThreadInspector.jsx`, `ClientThreadDrawer.jsx` | Loads full chronological `messages[]` and any `activeDraft`. |
| `PATCH /api/v1/threads/:id/classify` | `useThreadDetail` | `AITriagePanel.jsx` | Optimistically updates `replyResponsibility` & `segments`; refreshes sidebar counts. |
| `PATCH /api/v1/threads/:id/status` | `useThreadDetail` | `ThreadInspector.jsx`, `ThreadListItem.jsx` | Toggles `isUnread`, `isImportant`, or marks thread `COMPLETED` / `ARCHIVED`. |
| `POST /api/v1/threads/:id/reanalyze` | `useThreadDetail` | `AITriagePanel.jsx` | Re-runs LLM triage on thread and updates summary/confidence. |
| `POST /api/v1/threads/:id/draft-reply`| `useReplyDraft` | `AIReplyComposer.jsx` | Generates AI reply draft with selected tone & populates textarea. |
| `POST /api/v1/threads/:id/send-reply` | `useReplyDraft` | `AIReplyComposer.jsx` | Verifies approval checkbox, appends message, moves thread to `WAITING_FOR_RESPONSE`. |
| `GET /api/v1/client/threads` | `useClientThreads` | `ClientPortalPage.jsx` | Fetches strictly `CLIENT_TO_REPLY` threads for the minimalist client view. |
| `PATCH /api/v1/client/threads/:id/action`| `useClientThreads` | `ClientDecisionCard.jsx`, `DelegateToAssistantForm.jsx` | Marks handled OR delegates to assistant with `clientNote`. |
| `POST /api/v1/ai/query` | `useAICopilot` | `AICopilotDrawer.jsx` | Answers natural language inbox questions & returns clickable thread citations. |

---

## 10. Accessibility (WCAG 2.1 AA) Checklist & Rules

### 10.1 Perceivable (Contrast, Non-Color Indicators & Landmarks)
* **Color Contrast Compliance:** All semantic responsibility badges (`ASSISTANT_TO_REPLY`, `CLIENT_TO_REPLY`, `NO_REPLY_NEEDED`, `NEEDS_REVIEW`) are engineered with dark foreground text (`> 7.4:1` contrast ratio in light mode; `> 8.0:1` in dark mode) against soft tinted backgrounds, exceeding WCAG AA (`4.5:1`) and AAA (`7.0:1`) requirements.
* **Non-Color Distinction (WCAG 1.4.1):** Every responsibility status pairs its color with both an explicit text label and a distinct icon (`Sparkles` for Assistant, `Crown` for Client, `CheckCircle2` for No Reply, `HelpCircle` for Needs Review), plus a `3px` left accent border on active cards.
* **Semantic Landmarks:**
  * `<header role="banner">` for the global Prototype Role Switcher and account sync status.
  * `<nav aria-label="Email Segments and Folders">` for the Assistant sidebar.
  * `<main id="main-content">` with a `<a href="#main-content" class="sr-only focus:not-sr-only">` Skip-to-Content link.
  * `<aside aria-label="AI Inbox Copilot">` for the slide-over AI drawer.

### 10.2 Operable (Keyboard Navigation & Focus Management)
* **Roving TabIndex & Keyboard Shortcuts in Thread List:**
  * Users can navigate the thread list using `Tab` or arrow keys (`↑` / `↓` or `j` / `k`), press `Enter` to open a thread in the inspector, `c` to focus the Responsibility Override dropdown, `r` to jump to the AI Reply Composer, and `Cmd/Ctrl + K` to toggle the AI Copilot Drawer.
* **Focus Trapping in Modals & Drawers:**
  * When `AICopilotDrawer`, `ProviderConnectModal`, or `ClientThreadDrawer` opens, focus is automatically moved to the first interactive element inside the dialog (`autofocus`), trapped within the container while open, and restored to the triggering button upon pressing `Escape` or closing.
* **Visible Focus Rings:** Every interactive control applies `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2`.

### 10.3 Understandable & Robust (ARIA States, Forms & Live Regions)
* **Dynamic Screen Reader Announcements (`aria-live="polite"`):**
  * When AI finishes classifying an email, generating a reply draft, or when a client delegates a thread to the assistant, a visually hidden live region (`<div role="status" aria-live="polite" className="sr-only">`) announces the state change (e.g., *"AI draft generated. Please review and approve before sending."*).
* **Explicit Approval Semantics in `AIReplyComposer`:**
  * The `[Send Reply]` button sets `aria-disabled={!isApproved}` and `aria-describedby="approval-helper-text"` so screen reader users understand why human review is required before sending.
* **Filter & Tab State Semantics:**
  * Segment buttons in `SegmentSidebar` use `aria-current="page"` (or `role="tab"` with `aria-selected="true"`) and expose unread counts inside the accessible label (`aria-label="Client to Reply, 3 conversations"`).