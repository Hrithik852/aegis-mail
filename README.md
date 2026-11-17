# 📬 Aegis Mail — AI-Powered Executive & Personal Assistant (PA) Email Management Platform

[![Node.js Version](https://img.shields.io/badge/Node.js-v18%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React Version](https://img.shields.io/badge/React-v19.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-v6.2-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4.1-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-v8.4-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Google Gemini](https://img.shields.io/badge/Google_Gemini-2.5_Flash-4285F4?logo=google&logoColor=white)](https://aistudio.google.com/)
[![Render](https://img.shields.io/badge/Render-Deploy_Ready-46E3B7?logo=render&logoColor=black)](https://render.com/)
[![License: ISC](https://img.shields.io/badge/License-ISC-blue.svg)](LICENSE)

A high-craft, AI-orchestrated email triage and executive collaboration workspace designed for **Founders, C-Suite Executives, Investors**, and their **Personal Assistants (PAs) / Chiefs of Staff**. Built with an **Obsidian Glass / Superhuman / Linear** design aesthetic, real-time Google Gemini 2.5 Flash intelligence, bi-directional delegation workflows, and zero-configuration cloud deployment on **Render.com**.

---

## 📑 Table of Contents

- [🌟 Executive Summary \& Product Vision](#-executive-summary--product-vision)
- [✨ Key Features \& Core Capabilities](#-key-features--core-capabilities)
- [🏛 System Architecture](#-system-architecture)
- [💻 Tech Stack](#-tech-stack)
- [📂 Comprehensive Repository Tree](#-comprehensive-repository-tree)
- [🗄 Database Models \& Schema Architecture](#-database-models--schema-architecture)
- [📡 Complete REST API Documentation](#-complete-rest-api-documentation)
- [⚙️ Environment Variables Reference](#️-environment-variables-reference)
- [🚀 Local Development Quickstart](#-local-development-quickstart)
- [☁️ Deploying to Render.com](#️-deploying-to-rendercom)
- [⌨️ Keyboard Shortcuts \& High-Craft Interactions](#️-keyboard-shortcuts--high-craft-interactions)
- [📄 License](#-license)

---

## 🌟 Executive Summary & Product Vision

### The Problem
High-net-worth executives receive 150+ emails daily. Traditional email clients (Gmail, Outlook, Apple Mail) treat every incoming message identically:
1. **Decision Bottlenecks**: The executive’s inbox becomes a clogged queue where urgent wire transfers, term sheet approvals, and advisory requests sit buried under automated receipts and newsletters.
2. **Context Fragmentation**: Personal Assistants must constantly ping executives over Slack or WhatsApp asking: *"Do you want to take this meeting?"* or *"Can I sign off on this clause?"*
3. **Execution Delay**: Executive replies often lack full context or specific tone calibration, leading to avoidable back-and-forth communication.

### The Solution: Aegis Mail
Aegis Mail splits email triage into **two synchronized, role-specialized canvases**:
- **Assistant Command Center**: A 3-pane, high-density workstation with AI telemetry, structured category filters, automated event extraction, and tone-conditioned draft generation.
- **Executive Client Portal**: A distraction-free, minimalist Obsidian Glass surface that displays **only** threads requiring direct executive governance (`CLIENT_TO_REPLY`). The executive can review the AI’s *"Why Alex Rivera is needed"* bottleneck analysis and resolve or delegate with a single keystroke.
- **Bi-Directional Delegation Sync**: When an executive delegates with custom instructions, those notes are permanently appended to the conversation timeline and automatically injected into the assistant's AI reply composer.

---

## ✨ Key Features & Core Capabilities

```mermaid
flowchart LR
    A["📨 Incoming Email"] --> B["🤖 Gemini 2.5 Flash Triage"]
    B --> C{"Who Must Reply?"}
    C -->|Client Authority Needed| D["📱 Minimalist Executive Portal"]
    C -->|Routine / Scheduling| E["🖥 Assistant Command Center"]
    C -->|Receipts / Informational| F["📁 Auto-Archived / General"]
    D -->|1-Click Delegate + Note| E
    E -->|Tone-Conditioned Draft| G["✉️ Outgoing Verified Reply"]
```

### 1. Dual-Persona Role Architecture
- **Instant Role Switcher**: Switch between `ASSISTANT` (Elena Rostova) and `CLIENT` (Alex Rivera) using the header switcher or tactile `⌘K` command palette.
- **Role-Based Access Control (RBAC)**: Strict API middleware checks ensure assistants manage account integrations, manual classification, and bulk syncing, while clients enjoy a protected, curated portal.

### 2. Autonomous Gemini 2.5 Flash Triage Engine
- **Strict Structured JSON Schema**: Every thread is classified by Gemini into validated schemas with:
  - **Reply Responsibility**: `CLIENT_TO_REPLY`, `ASSISTANT_TO_REPLY`, `NO_REPLY_NEEDED`, or `NEEDS_REVIEW`.
  - **Confidence Scoring**: 0.00 to 1.00 score with visual color-coded progress meter (Rose alert state for scores `< 0.70`).
  - **Executive Summary**: 1–2 sentence contextual briefing.
  - **Key Bullet Points**: Top 3 high-impact decision items.
  - **Executive Bottleneck Rationale**: Specific justification explaining why the client's authority is required.
  - **Organizational Segments**: Tagged into `ACTION_REQUIRED`, `WAITING_FOR_RESPONSE`, `MEETINGS_APPOINTMENTS`, `IMPORTANT`, or `GENERAL`.
  - **Calendar Event Extraction**: Automatic extraction of meeting dates, times, locations, and conference links.
- **Deterministic Offline Fallback**: If `GEMINI_API_KEY` is omitted, the engine uses robust rule-based heuristic classification so the application functions 100% offline.

### 3. Tone-Conditioned AI Reply Composer
The Assistant Command Center features an integrated reply studio with 4 calibrated executive tones:
- ⚡ **Concise Executive**: High-signal, action-oriented responses suitable for board members and partners.
- 🤝 **Warm & Diplomatic**: Relationship-preserving communication for advisors and VIP introductions.
- 🚫 **Firm & Polite Decline**: Gracious, unequivocal passes on pitches and speaking requests.
- 📅 **Confirm & Schedule**: Calendar coordination confirming dates, Zoom links, and attendee lists.
- *Automatic Note Injection*: Any notes added by the executive in the Client Portal are automatically fed to Gemini as mandatory context constraints.

### 4. Natural Language Inbox Copilot (`Ask AI`)
- Slide-over copilot drawer powered by `POST /api/v1/ai/ask`.
- Assistants can query across up to 25 workspace threads simultaneously:
  - *"Which board deck approvals are currently blocking counsel?"*
  - *"What meetings do we have proposed with Marcus Vance this week?"*
  - *"Summarize all outstanding investor action items."*
- Gemini synthesizes direct answers and outputs **clickable thread citation pills** that open the referenced email directly in the inspector.

### 5. Interactive Email Simulator
- Built-in simulation modal (`POST /api/v1/ai/simulate-email`) allows demonstrating live Gemini triage in seconds:
  - **Preset 1**: Series B Board Observer Term Sheet Revision (Requires CEO sign-off).
  - **Preset 2**: 20VC Podcast Interview Rescheduling (PA scheduling handoff).
  - **Preset 3**: AWS Cloud Infrastructure Invoice Receipt (No reply needed).
  - **Custom Simulation**: Inject custom sender, subject, and body text to test real-time classification.

---

## 🏛 System Architecture

```mermaid
flowchart TD
    subgraph Browser ["Client Web Browser"]
        SPA["React 19 Vite Single Page Application"]
        P1["Pane 1: Segment Sidebar"]
        P2["Pane 2: Triage Inbox & Telemetry"]
        P3["Pane 3: Thread Inspector & AI Studio"]
        CP["Client Executive Decision Canvas"]
    end

    subgraph Hosting ["Render.com Cloud Infrastructure"]
        StaticSite["Frontend Static Site (Global Edge CDN)"]
        WebService["Backend API Web Service (Node.js 20)"]
    end

    subgraph Database ["MongoDB Atlas Database"]
        UserCol[("Users Collection")]
        ThreadCol[("EmailThreads Collection")]
        MsgCol[("EmailMessages Collection")]
        AccountCol[("ConnectedAccounts Collection")]
    end

    subgraph LLM ["Google AI Cloud"]
        GeminiFlash["Gemini 2.5 Flash API (Structured Schema)"]
    end

    SPA -->|Load Static Bundle & Chunks| StaticSite
    SPA -->|REST API Requests Bearer JWT| WebService
    WebService -->|Read / Write / Full-Text Search| Database
    WebService -->|Thread Classification & Drafting| GeminiFlash
```

---

## 💻 Tech Stack

### Frontend Architecture
| Layer | Technologies | Description |
| :--- | :--- | :--- |
| **Framework** | React 19.1.0 | Latest React with optimized concurrent rendering and hooks |
| **Build Tool** | Vite 6.2.3 | Ultra-fast HMR and tree-shaken production bundles |
| **Styling** | Tailwind CSS v4.1.3 | `@tailwindcss/vite` with custom Obsidian Glass design system |
| **Routing** | React Router 7.1.3 | Declarative client-side routing with SPA rewrite protection |
| **Icons** | Lucide React 0.513.0 | Modern, lightweight UI iconography |
| **Typography** | Inter & JetBrains Mono | Editorial readability with monospace data telemetry |

### Backend Architecture
| Layer | Technologies | Description |
| :--- | :--- | :--- |
| **Runtime** | Node.js 18+ (20 Recommended) | High-performance asynchronous JavaScript engine |
| **Server Framework** | Express 4.19.2 | RESTful JSON API server with centralized error routing |
| **Database ODM** | Mongoose 8.4.1 | Schema validation, compound indexing, pre-validate hooks |
| **AI / LLM SDK** | `@google/genai` 0.7.0 | Google Gemini 2.5 Flash client with strict JSON schema parsing |
| **Validation** | Zod 3.23.8 | Type-safe runtime schema validation for query and body parameters |
| **Security** | Helmet 7.1.0, CORS 2.8.5, Bcryptjs | Header hardening, origin verification, password hashing |
| **Auth** | JsonWebToken 9.0.2 | Stateless Bearer JWT tokens with customizable expiration |
| **Logging** | Morgan 1.10.0 | HTTP request access logging |

---

## 📂 Comprehensive Repository Tree

```text
assproject/
├── backend/                               # Express REST API Server
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.config.js               # Mongoose connection with autoIndex
│   │   │   ├── env.config.js              # Zod environment variable validation
│   │   │   └── llm.config.js              # Gemini 2.5 Flash client & triage JSON schema
│   │   ├── controllers/
│   │   │   ├── account.controller.js      # Mailbox connection and synchronization
│   │   │   ├── ai.controller.js           # Reply drafting, copilot Q&A, email simulation
│   │   │   ├── auth.controller.js         # User registration, login, and role switching
│   │   │   ├── client.controller.js       # Executive thread fetching and 1-click actions
│   │   │   ├── dashboard.controller.js    # Assistant telemetry and KPI calculation
│   │   │   └── thread.controller.js       # Thread CRUD, manual re-triage, status toggling
│   │   ├── middlewares/
│   │   │   ├── auth.middleware.js         # Bearer JWT verification and user hydration
│   │   │   ├── error.middleware.js        # Centralized ApiError handler & JSON responder
│   │   │   ├── rbac.middleware.js         # Role-based access control (ASSISTANT / CLIENT)
│   │   │   └── validate.middleware.js     # Zod request schema validator middleware
│   │   ├── models/
│   │   │   ├── ConnectedAccount.model.js  # Synced mailbox accounts schema
│   │   │   ├── EmailMessage.model.js      # Individual email messages with sentByRole
│   │   │   ├── EmailThread.model.js       # Master thread document, AI triage, indexes
│   │   │   └── User.model.js              # User auth credentials, roles, preferences
│   │   ├── routes/
│   │   │   ├── account.routes.js          # /api/v1/accounts
│   │   │   ├── ai.routes.js               # /api/v1/ai (copilot, simulation, reply)
│   │   │   ├── auth.routes.js             # /api/v1/auth (register, login, me, switch)
│   │   │   ├── client.routes.js           # /api/v1/client (executive portal actions)
│   │   │   ├── dashboard.routes.js        # /api/v1/dashboard (metrics)
│   │   │   └── thread.routes.js           # /api/v1/threads (assistant triage)
│   │   ├── services/
│   │   │   ├── account.service.js         # Mailbox sync pipeline
│   │   │   ├── ai-assistant.service.js    # Gemini drafting, inbox Q&A, and simulator
│   │   │   ├── ai-triage.service.js       # Core Gemini triage classifier & fallback
│   │   │   ├── auth.service.js            # Password hashing and token generation
│   │   │   ├── seed.service.js            # 6 realistic executive email seed threads
│   │   │   └── thread.service.js          # Thread querying, searching, and filtering
│   │   ├── utils/
│   │   │   ├── ApiError.js                # Custom operational HTTP error subclass
│   │   │   ├── asyncHandler.js            # Async route wrapper eliminating try/catch
│   │   │   └── prompt-templates.js        # Calibrated system prompts for Gemini
│   │   └── app.js                         # Express app, Helmet, CORS, dual health checks
│   ├── server.js                          # Node.js entrypoint (binds to 0.0.0.0)
│   ├── package.json
│   └── .env.example
├── frontend/                              # React 19 Single Page Application
│   ├── src/
│   │   ├── components/
│   │   │   ├── assistant/                 # Assistant Command Center components
│   │   │   │   ├── AIReplyComposer.jsx    # Tone-conditioned draft studio
│   │   │   │   ├── AITriagePanel.jsx      # AI triage telemetry and confidence score
│   │   │   │   ├── AskAIDrawer.jsx        # Slide-over natural language copilot
│   │   │   │   ├── DashboardMetricsStrip.jsx # Linear-style KPI pills
│   │   │   │   ├── SegmentSidebar.jsx     # Category navigation and accounts
│   │   │   │   ├── ThreadFilterBar.jsx    # Search input and segment filters
│   │   │   │   ├── ThreadInspector.jsx    # Complete conversation timeline
│   │   │   │   ├── ThreadList.jsx         # Virtualized-ready scrollable thread list
│   │   │   │   └── ThreadListItem.jsx     # Obsidian glass thread preview item
│   │   │   ├── client/                    # Minimalist Executive Portal components
│   │   │   │   ├── ClientDecisionCard.jsx # High-signal bottleneck card
│   │   │   │   ├── ClientThreadDrawer.jsx # Slide-out chronological drawer
│   │   │   │   └── ClientWelcomeHeader.jsx # Executive status header
│   │   │   ├── common/                    # Micro-indicators and badges
│   │   │   │   ├── ConfidenceMeter.jsx    # Monospace percentage bar with alert states
│   │   │   │   ├── EmptyState.jsx         # Obsidian glass empty placeholder
│   │   │   │   ├── ResponsibilityBadge.jsx # Glowing dot status badge
│   │   │   │   ├── SegmentChip.jsx        # Category segment badge
│   │   │   │   └── Skeleton.jsx           # Hairline pulse loading skeletons
│   │   │   ├── layout/                    # Global app headers and modals
│   │   │   │   ├── PrototypeRoleSwitcherBar.jsx # Top bar role switcher & quick actions
│   │   │   │   └── SimulateEmailModal.jsx # Live email injection modal
│   │   │   └── onboarding/
│   │   │       ├── OnboardingWizard.jsx   # Guided account connection flow
│   │   │       └── ProviderConnectModal.jsx # Gmail / Outlook connection modal
│   │   ├── context/
│   │   │   └── AuthContext.jsx            # User state, JWT token storage, role switching
│   │   ├── pages/
│   │   │   ├── AssistantDashboardPage.jsx # Full 3-pane Assistant Command Center
│   │   │   ├── ClientPortalPage.jsx       # Minimalist Executive Decision Canvas
│   │   │   └── OnboardingPage.jsx         # Login & account registration canvas
│   │   ├── services/
│   │   │   └── api.client.js              # Typed fetch client with relative fallback
│   │   ├── App.jsx                        # React Router layout and modal bindings
│   │   ├── index.css                      # Obsidian Glass design tokens and Tailwind setup
│   │   └── main.jsx                       # React DOM mount point
│   ├── index.html
│   ├── vite.config.js                     # Vite build configuration
│   ├── package.json
│   └── .env.example
├── docs/                                  # Engineering Specifications & Guides
│   ├── HANDOFF_STATE.md                   # Current implementation status and milestones
│   ├── RENDER_DEPLOYMENT.md               # Complete Render cloud deployment manual
│   ├── high_craft_ui_overhaul_codebase_sync_guide.md
│   ├── high_craft_ui_overhaul_de_congestion_guide.md
│   ├── phase_3a_core_scaffolding_slice_1_build.md
│   ├── phase_3c_implementation_guide.md
│   └── phase_3d_implementation_guide.md
├── Dockerfile                             # Multi-stage production container
├── .dockerignore                          # Docker build exclusion rules
├── render.yaml                            # Render Blueprint (Infrastructure-as-Code)
├── package.json                           # Root monorepo build and run scripts
├── .gitignore                             # Git exclusion rules
└── README.md                              # Master project documentation
```

---

## 🗄 Database Models & Schema Architecture

All data models are defined using **Mongoose 8** with strict schema validation, automated timestamps, compound indexes for sub-millisecond querying, and pre-validation hooks.

### 1. `User` Model (`backend/src/models/User.model.js`)
Represents an individual team member with authentication credentials, RBAC role, and workspace isolation.
- `name` (String, required): Full name of the user.
- `email` (String, required, unique, lowercase): Login email address.
- `passwordHash` (String, required, `select: false`): Bcrypt salted hash (12 salt rounds).
- `role` (String, enum: `['ASSISTANT', 'CLIENT']`, default: `'ASSISTANT'`): Current access privilege.
- `workspaceId` (ObjectId, required, indexed): Multi-tenant workspace identifier.
- `preferences` (Object):
  - `defaultReplyTone`: `['PROFESSIONAL', 'CONCISE', 'WARM']`.
  - `autoClassifyOnSync`: Boolean.

### 2. `EmailThread` Model (`backend/src/models/EmailThread.model.js`)
Represents a grouped email conversation containing multiple messages, participants, AI analysis, and executive resolution states.
- `workspaceId` (ObjectId, required, indexed).
- `accountId` (ObjectId, ref: `ConnectedAccount`).
- `externalThreadId` (String, unique): External Gmail/Outlook identifier.
- `subject` (String, required): Subject line.
- `snippet` (String): Short text preview of latest message.
- `participants` (Array of subdocuments):
  - `name`, `email`, `roleInThread` (`'SENDER'`, `'RECIPIENT'`, `'CC'`).
- `lastMessageAt` (Date, indexed): Timestamp of newest incoming or outgoing email.
- `messageCount` (Number): Total messages in thread.
- `isUnread` (Boolean, default: `true`).
- `isImportant` (Boolean, default: `false`).
- `isStarred` (Boolean, default: `false`).
- `status` (String, enum: `['ACTIVE', 'OPEN', 'COMPLETED', 'RESOLVED', 'ARCHIVED']`, default: `'ACTIVE'`).
- `replyResponsibility` (String, enum: `['ASSISTANT_TO_REPLY', 'CLIENT_TO_REPLY', 'NO_REPLY_NEEDED', 'NEEDS_REVIEW']`).
- `classificationSource` (String, enum: `['AI', 'MANUAL_ASSISTANT', 'MANUAL_CLIENT']`).
- `segments` (Array of Strings, enum: `['ACTION_REQUIRED', 'WAITING_FOR_RESPONSE', 'MEETINGS_APPOINTMENTS', 'IMPORTANT', 'GENERAL']`).
- `aiTriage` (Embedded subdocument):
  - `confidenceScore` (Number, 0.00 to 1.00).
  - `summary` (String): Executive summary.
  - `keyPoints` (Array of Strings): Key bullet points.
  - `whyClientNeeded` (String): Bottleneck justification.
  - `reasoning` (String): Classification logic explanation.
  - `extractedEvents` (Array of event subdocuments with `title`, `startTime`, `endTime`, `locationOrLink`).
  - `lastAnalyzedAt` (Date).
- `clientResolution` (Embedded subdocument):
  - `actionState` (String, enum: `['PENDING', 'MARKED_HANDLED_BY_CLIENT', 'DELEGATED_TO_ASSISTANT']`).
  - `clientNote` (String): Direct instructions given by executive during delegation.
  - `resolvedAt` (Date), `delegatedAt` (Date).

#### Compound Indexes for Query Optimization
```javascript
// 1. Dashboard filtering by segment & responsibility + chronological sort
EmailThreadSchema.index({ workspaceId: 1, status: 1, replyResponsibility: 1, lastMessageAt: -1 });

// 2. Multi-key index for category segment navigation
EmailThreadSchema.index({ workspaceId: 1, status: 1, segments: 1, lastMessageAt: -1 });

// 3. Full-text search index across subject, snippet, summary, and participants
EmailThreadSchema.index(
  {
    subject: 'text',
    snippet: 'text',
    'aiTriage.summary': 'text',
    'participants.name': 'text',
    'participants.email': 'text',
  },
  { weights: { subject: 10, 'participants.name': 6, 'aiTriage.summary': 4, snippet: 2 } }
);
```

### 3. `EmailMessage` Model (`backend/src/models/EmailMessage.model.js`)
Individual chronological message inside a thread.
- `threadId` (ObjectId, ref: `EmailThread`, required, indexed).
- `workspaceId` (ObjectId, required).
- `sender` (`{ name: String, email: String }`, required).
- `recipients` (Array of `{ name, email, type: 'TO' | 'CC' | 'BCC' }`).
- `bodyPlain` (String, required): Plain text message body.
- `bodyHtml` (String): Optional HTML formatted body.
- `sentByRole` (String, enum: `['EXTERNAL', 'ASSISTANT', 'CLIENT']`, default: `'EXTERNAL'`): Distinguishes external sender from internal PA replies or client notes.
- `receivedAt` (Date, default: `Date.now`, indexed).

### 4. `ConnectedAccount` Model (`backend/src/models/ConnectedAccount.model.js`)
External email account synced to a workspace.
- `workspaceId` (ObjectId, required, indexed).
- `connectedByUserId` (ObjectId, ref: `User`, required).
- `clientName` (String, required): e.g. "Alex Rivera (CEO)".
- `emailAddress` (String, required, lowercase).
- `provider` (String, enum: `['GMAIL', 'OUTLOOK', 'SIMULATED']`).
- `syncStatus`: `{ state: 'CONNECTED' | 'SYNCING' | 'ERROR' | 'DISCONNECTED', lastSyncedAt: Date }`.
- `isSimulated` (Boolean, default: `true`).

---

## 📡 Complete REST API Documentation

All API endpoints are prefixed with `/api/v1` and return standardized JSON responses:
```json
{
  "success": true,
  "data": { ... }
}
```
Errors return:
```json
{
  "success": false,
  "error": {
    "code": "ERROR_CODE_STRING",
    "message": "Human readable error description",
    "details": null
  }
}
```

### 1. System & Health Check Endpoints
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/health` | None | Returns server health, uptime, timestamp, and environment. |
| `GET` | `/health` | None | Mirror alias of the health check. |
| `GET` | `/` | None | Welcome endpoint (when running in standalone API mode). |

---

### 2. Authentication & Session Endpoints (`/api/v1/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/auth/register` | None | Register new user. Auto-seeds 6 realistic inbox threads by default. |
| `POST` | `/api/v1/auth/login` | None | Authenticate with email and password; returns JWT token and user profile. |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Returns current authenticated user and workspace details. |
| `POST` | `/api/v1/auth/switch-role` | Bearer JWT | Seamlessly switches role between `ASSISTANT` and `CLIENT`. |

#### Example: Register User
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Elena Rostova",
    "email": "elena.pa@apexventures.io",
    "password": "Password123!",
    "role": "ASSISTANT",
    "seedSampleInbox": true
  }'
```

---

### 3. Connected Mailbox Accounts (`/api/v1/accounts`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/accounts` | Bearer JWT | List all connected mailboxes for the current workspace. |
| `POST` | `/api/v1/accounts/connect` | Bearer JWT (PA) | Connect a new Gmail, Outlook, or Simulated account. |
| `POST` | `/api/v1/accounts/:id/sync` | Bearer JWT | Trigger a manual synchronization / fetch on an account. |

---

### 4. Assistant Dashboard & Telemetry (`/api/v1/dashboard`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/dashboard/metrics` | Bearer JWT (PA) | Aggregates unread count, counts by responsibility, upcoming events, and low-confidence counts. |

---

### 5. Email Thread Management (`/api/v1/threads`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/threads` | Bearer JWT (PA) | Query, search, and filter threads. Supports `?segment=`, `?responsibility=`, `?status=`, `?search=`, and pagination. |
| `GET` | `/api/v1/threads/:id` | Bearer JWT | Get complete thread detail including message timeline. |
| `PATCH` | `/api/v1/threads/:id/classify` | Bearer JWT (PA) | Manually override thread responsibility or segments. |
| `PATCH` | `/api/v1/threads/:id/status` | Bearer JWT (PA) | Update status (`ACTIVE`, `COMPLETED`, `ARCHIVED`), `isUnread`, or `isImportant`. |
| `POST` | `/api/v1/threads/:id/reanalyze` | Bearer JWT (PA) | Trigger on-demand Gemini AI re-triage of the thread. |
| `POST` | `/api/v1/threads/:id/draft-reply` | Bearer JWT | Generate a tone-conditioned AI draft reply using Gemini. |
| `POST` | `/api/v1/threads/:id/reply` | Bearer JWT | Send reply message, append to timeline, and optionally resolve thread. |

#### Example: Draft Reply Request
```bash
curl -X POST http://localhost:5000/api/v1/threads/65df.../draft-reply \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "tone": "CONCISE_EXECUTIVE",
    "customInstruction": "Confirm approval for Section 4.2 only."
  }'
```

---

### 6. Executive Client Portal (`/api/v1/client`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/client/threads` | Bearer JWT | Fetches high-priority threads requiring executive review (`CLIENT_TO_REPLY`). |
| `PATCH` | `/api/v1/client/threads/:id/action` | Bearer JWT | 1-Click Executive action: `MARK_HANDLED` or `DELEGATE_TO_ASSISTANT` with custom notes. |

#### Example: Delegate Thread to Assistant
```bash
curl -X PATCH http://localhost:5000/api/v1/client/threads/65df.../action \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "DELEGATE_TO_ASSISTANT",
    "note": "Please reply and agree to the 2 founder seats, but push observer clause to next round."
  }'
```

---

### 7. AI Assistant Services (`/api/v1/ai`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/ai/ask` | Bearer JWT | Natural language copilot Q&A across the entire workspace inbox. |
| `POST` | `/api/v1/ai/simulate-email` | Bearer JWT | Injects a realistic email and triggers live Gemini triage pipeline. |

---

## ⚙️ Environment Variables Reference

### Backend Configuration (`backend/.env`)
| Variable | Required? | Default Value | Description |
| :--- | :---: | :--- | :--- |
| `PORT` | No | `5000` | Port listened to by the server (Render sets this dynamically to `10000`). |
| `NODE_ENV` | No | `development` | Set to `production` in production environments. |
| `MONGO_URI` | **Yes** | `mongodb://127.0.0.1:27017/pa_email_dashboard` | MongoDB connection string (Local or MongoDB Atlas SRV URI). |
| `JWT_SECRET` | **Yes** | — | Cryptographic secret for signing auth tokens (min 12 characters). |
| `JWT_EXPIRES_IN` | No | `7d` | Token expiration period (`7d`, `24h`, etc.). |
| `GEMINI_API_KEY` | No | — | Google Gemini API key. If omitted, engine uses deterministic rule-based fallback. |
| `CLIENT_ORIGIN` | No | `http://localhost:5173` | Allowed CORS origins. Accepts comma-separated URLs or `*`. Subdomains ending in `.onrender.com` are allowed automatically. |

### Frontend Configuration (`frontend/.env`)
| Variable | Required? | Default Value | Description |
| :--- | :---: | :--- | :--- |
| `VITE_API_URL` | No | `http://localhost:5000/api/v1` | URL pointing to backend API. In unified single-service mode or production without env var, automatically defaults to relative `/api/v1`. |

---

## 🚀 Local Development Quickstart

### 1. Prerequisites
- **Node.js**: v18.0.0 or higher (v20+ recommended)
- **npm**: v9.0.0 or higher
- **MongoDB**: Community Server running locally at `mongodb://127.0.0.1:27017` or a free [MongoDB Atlas](https://www.mongodb.com/) cluster URI.

### 2. Clone & Install
```bash
# Clone the repository
git clone https://github.com/your-username/aegis-mail.git
cd assproject

# Install root, backend, and frontend dependencies in one command
npm run install:all
```

### 3. Setup Environment Files
```bash
# Backend environment setup
cp backend/.env.example backend/.env

# Frontend environment setup
cp frontend/.env.example frontend/.env
```
*(Open `backend/.env` and ensure `MONGO_URI` and `JWT_SECRET` are configured. Add `GEMINI_API_KEY` for live AI).*

### 4. Start Development Servers
Open two terminal windows:

**Terminal 1 (Backend API):**
```bash
npm run dev:backend
# 🚀 Server running in development mode on http://0.0.0.0:5000
```

**Terminal 2 (Frontend Client):**
```bash
npm run dev:frontend
# ➜ Local: http://localhost:5173/
```

### 5. Open and Explore
1. Navigate to **`http://localhost:5173`** in your browser.
2. Register an account (e.g. `elena.pa@apexventures.io` / `Password123!`).
3. Six sample executive email threads will be seeded automatically!
4. Use the top bar role switcher or `⌘K` to switch to **Client Portal** to view the executive decision canvas.

---

## ☁️ Deploying to Render.com

This repository is optimized for **[Render.com](https://render.com)** and supports 4 deployment architectures.

For complete step-by-step instructions with screenshot guidance, see **[docs/RENDER_DEPLOYMENT.md](docs/RENDER_DEPLOYMENT.md)**.

### Method 1: 1-Click Render Blueprint (Recommended)
1. Push this repository to **GitHub** or **GitLab**.
2. Go to [Render Dashboard](https://dashboard.render.com) → Click **New +** → Select **Blueprint**.
3. Connect your repository. Render automatically reads [render.yaml](render.yaml) and provisions:
   - **`pa-email-dashboard-api`** (Node.js Web Service on port 10000 with auto health checks).
   - **`pa-email-dashboard-web`** (Static Site on Global Edge CDN with SPA rewrite rules).
4. Supply your `MONGO_URI` (from MongoDB Atlas) and optional `GEMINI_API_KEY`.
5. Set `VITE_API_URL` to `https://pa-email-dashboard-api.onrender.com/api/v1`.
6. Click **Apply**. Both services will build and deploy!

### Method 2: Single Unified Web Service
To host the full-stack application on a single free-tier Web Service:
1. In Render Dashboard, click **New +** → **Web Service**.
2. Leave **Root Directory** blank.
3. Build Command: `npm run build`.
4. Start Command: `npm start`.
5. Health Check Path: `/api/v1/health`.
6. Set Environment Variables: `NODE_ENV=production`, `PORT=10000`, `MONGO_URI`, `JWT_SECRET`.
*(The Express backend will automatically serve `frontend/dist` on `/` while serving the API on `/api/v1/*`)*.

### Method 3: Docker Container Web Service
The repository contains a production-ready multi-stage [Dockerfile](Dockerfile):
1. In Render Dashboard, click **New +** → **Web Service** → Select **Docker**.
2. Render will build the 3-stage container (frontend compile → backend production deps → alpine runner) and deploy.

> [!TIP]
> **MongoDB Atlas IP Whitelisting**: Ensure you have added `0.0.0.0/0` in MongoDB Atlas → **Network Access** so Render's dynamic cloud IP addresses can reach your database.

---

## ⌨️ Keyboard Shortcuts & High-Craft Interactions

Aegis Mail incorporates tactile, keyboard-driven navigation inspired by Superhuman:

| Shortcut | Scope | Action |
| :---: | :--- | :--- |
| <kbd>⌘</kbd> <kbd>K</kbd> / <kbd>Ctrl</kbd> <kbd>K</kbd> | Global | Open Quick Command Palette / Role Switcher |
| <kbd>R</kbd> | Global | Refresh inbox / Sync workspace telemetry |
| <kbd>J</kbd> / <kbd>↓</kbd> | Assistant Inbox | Move selection to next thread |
| <kbd>K</kbd> / <kbd>↑</kbd> | Assistant Inbox | Move selection to previous thread |
| <kbd>E</kbd> | Client Portal | 1-Click "Mark Handled by Me" |
| <kbd>D</kbd> | Client Portal | 1-Click "Delegate to Assistant" |
| <kbd>Esc</kbd> | Modals & Drawers | Dismiss open modal, drawer, or inspector |

---

## 📄 License

This project is licensed under the [ISC License](LICENSE).

Developed with ❤️ for high-performance executive teams.
