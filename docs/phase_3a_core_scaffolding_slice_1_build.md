# Phase 3: Full-Stack MERN Implementation Track & Vertical Slice 1

---

## 1. Implementation Roadmap (Sequential Vertical Slices)

To guarantee that every feature works end-to-end (`MongoDB -> Mongoose Model -> Express Service -> Controller -> Route -> React Hook -> UI Component`) before layering on additional complexity, the build is divided into **4 testable vertical slices**:

| Slice | Feature Scope | Database Models | Backend Endpoints | Frontend Views & Components |
| :--- | :--- | :--- | :--- | :--- |
| **Slice 1 (Phase 3A)** | **Core Scaffolding, Auth, Instant Demo Workspace, Role Switcher & Email Account Connection** | `User`, `ConnectedAccount` | `POST /auth/register`<br>`POST /auth/login`<br>`POST /auth/switch-role`<br>`GET /accounts`<br>`POST /accounts/connect`<br>`POST /accounts/:id/sync` | `AuthContext`, `PrototypeRoleSwitcherBar`, `OnboardingPage`, `AuthCard`, `ProviderConnectModal`, `SyncStatusIndicator` |
| **Slice 2 (Phase 3B)** | **AI Triage Engine, Executive Seed Pipeline & Assistant Command Center (Read/Filter/Override)** | `EmailThread`, `EmailMessage` | `GET /dashboard/metrics`<br>`GET /threads`<br>`GET /threads/:id`<br>`PATCH /threads/:id/classify`<br>`PATCH /threads/:id/status`<br>`POST /threads/:id/reanalyze` | `AssistantDashboardPage`, `SegmentSidebar`, `DashboardMetricsStrip`, `ThreadList`, `ThreadListItem`, `ThreadInspector`, `AITriagePanel`, `MessageTimeline` |
| **Slice 3 (Phase 3C)** | **Minimalist Client Portal & Bi-Directional Delegation Sync** | Updates `EmailThread.clientResolution` & `replyResponsibility` | `GET /client/threads`<br>`PATCH /client/threads/:id/action` | `ClientPortalPage`, `ClientWelcomeHeader`, `ClientDecisionCard`, `DelegateToAssistantForm`, `ClientThreadDrawer`, `ClientDelegationAlert` |
| **Slice 4 (Phase 3D)** | **AI Reply Composer (with Human Approval Guardrail) & Natural Language Inbox Copilot (`Cmd+K`)** | `ReplyDraft` | `POST /threads/:id/draft-reply`<br>`POST /threads/:id/send-reply`<br>`POST /ai/query` | `AIReplyComposer`, `AICopilotDrawer`, `ThreadCitationCard`, Keyboard Shortcut Manager |

---

## 2. Phase 3A Execution: Core Scaffolding & Vertical Slice 1

### 2.1 Backend Setup & Core Infrastructure

#### `backend/package.json`
```json
{
  "name": "pa-email-dashboard-backend",
  "version": "1.0.0",
  "description": "AI-Powered Personal Assistant Email Management Backend",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "@google/genai": "^0.1.2",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "express": "^4.19.2",
    "helmet": "^7.1.0",
    "jsonwebtoken": "^9.0.2",
    "mongoose": "^8.4.1",
    "morgan": "^1.10.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "nodemon": "^3.1.3"
  }
}
```

#### `backend/.env.example`
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/pa_email_dashboard
JWT_SECRET=super_secret_jwt_signing_key_for_prototype_2026
JWT_EXPIRES_IN=7d
GEMINI_API_KEY=your_gemini_api_key_here
CLIENT_ORIGIN=http://localhost:5173
```

#### `backend/src/config/env.config.js`
```javascript
const dotenv = require('dotenv');
const { z } = require('zod');

dotenv.config();

const envSchema = z.object({
  PORT: z.string().default('5000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  JWT_SECRET: z.string().min(12, 'JWT_SECRET must be at least 12 characters'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  GEMINI_API_KEY: z.string().optional(),
  CLIENT_ORIGIN: z.string().default('http://localhost:5173'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

module.exports = parsed.data;
```

#### `backend/src/config/db.config.js`
```javascript
const mongoose = require('mongoose');
const env = require('./env.config');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(env.MONGO_URI, {
      autoIndex: true,
    });
    console.log(`🍃 MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
```

---

### 2.2 Centralized Error Handling & Middlewares

#### `backend/src/utils/ApiError.js`
```javascript
class ApiError extends Error {
  constructor(statusCode, code, message, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
```

#### `backend/src/utils/asyncHandler.js`
```javascript
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = asyncHandler;
```

#### `backend/src/middlewares/error.middleware.js`
```javascript
const ApiError = require('../utils/ApiError');
const env = require('../config/env.config');

const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred';
  let details = err.details || null;

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    code = 'DUPLICATE_RESOURCE';
    const field = Object.keys(err.keyValue || {})[0] || 'resource';
    message = `A record with that ${field} already exists.`;
  }

  // Mongoose bad ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_OBJECT_ID';
    message = `Invalid ${err.path}: ${err.value}`;
  }

  if (env.NODE_ENV === 'development' && statusCode === 500) {
    console.error('🔥 [Unhandled Error]:', err);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
  });
};

module.exports = errorHandler;
```

#### `backend/src/middlewares/validate.middleware.js`
```javascript
const ApiError = require('../utils/ApiError');

const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse({
    body: req.body,
    query: req.query,
    params: req.params,
  });

  if (!result.success) {
    const formattedErrors = result.error.issues.map((issue) => ({
      path: issue.path.join('.'),
      message: issue.message,
    }));
    return next(
      new ApiError(400, 'VALIDATION_ERROR', 'Invalid request data', formattedErrors)
    );
  }

  req.validated = result.data;
  next();
};

module.exports = validate;
```

#### `backend/src/middlewares/auth.middleware.js`
```javascript
const jwt = require('jsonwebtoken');
const env = require('../config/env.config');
const ApiError = require('../utils/ApiError');
const User = require('../models/User.model');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Authentication token is missing');
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    const user = await User.findById(decoded.sub).lean();

    if (!user) {
      throw new ApiError(401, 'USER_NOT_FOUND', 'User belonging to this token no longer exists');
    }

    // Support instant role-switching in prototype via token claim
    req.user = {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: decoded.activeRole || user.role,
      workspaceId: user.workspaceId,
      preferences: user.preferences,
    };
    next();
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(401, 'INVALID_TOKEN', 'Invalid or expired authentication token');
  }
});

module.exports = { authenticate };
```

#### `backend/src/middlewares/rbac.middleware.js`
```javascript
const ApiError = require('../utils/ApiError');

const requireRole = (allowedRoles = []) => (req, res, next) => {
  if (!req.user) {
    return next(new ApiError(401, 'UNAUTHORIZED', 'Authentication required'));
  }

  if (!allowedRoles.includes(req.user.role)) {
    return next(
      new ApiError(
        403,
        'FORBIDDEN_ROLE',
        `Access denied. Required role: ${allowedRoles.join(' or ')}, active role: ${req.user.role}`
      )
    );
  }

  next();
};

module.exports = { requireRole };
```

---

### 2.3 Mongoose Models for Slice 1 (`User` & `ConnectedAccount`)

#### `backend/src/models/User.model.js`
```javascript
const mongoose = require('mongoose');
const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ['ASSISTANT', 'CLIENT'],
      default: 'ASSISTANT',
      required: true,
    },
    workspaceId: {
      type: Schema.Types.ObjectId,
      index: true,
      required: true,
    },
    preferences: {
      defaultReplyTone: {
        type: String,
        enum: ['PROFESSIONAL', 'CONCISE', 'WARM'],
        default: 'PROFESSIONAL',
      },
      autoClassifyOnSync: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', UserSchema);
```

#### `backend/src/models/ConnectedAccount.model.js`
```javascript
const mongoose = require('mongoose');
const { Schema } = mongoose;

const ConnectedAccountSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, index: true },
    connectedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientName: { type: String, required: true, trim: true },
    emailAddress: { type: String, required: true, lowercase: true, trim: true },
    provider: {
      type: String,
      enum: ['GMAIL', 'OUTLOOK', 'SIMULATED'],
      required: true,
    },
    syncStatus: {
      state: {
        type: String,
        enum: ['CONNECTED', 'SYNCING', 'ERROR', 'DISCONNECTED'],
        default: 'CONNECTED',
      },
      lastSyncedAt: { type: Date, default: Date.now },
      errorMessage: { type: String, default: null },
    },
    isSimulated: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ConnectedAccountSchema.index({ workspaceId: 1, emailAddress: 1 }, { unique: true });

module.exports = mongoose.model('ConnectedAccount', ConnectedAccountSchema);
```

---

### 2.4 Backend Services, Controllers & Routes for Slice 1

#### `backend/src/services/auth.service.js`
```javascript
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env.config');
const User = require('../models/User.model');
const ConnectedAccount = require('../models/ConnectedAccount.model');
const ApiError = require('../utils/ApiError');

const signToken = (user, activeRoleOverride = null) => {
  const activeRole = activeRoleOverride || user.role;
  return jwt.sign(
    {
      sub: user._id.toString(),
      workspaceId: user.workspaceId.toString(),
      activeRole,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
};

const registerUser = async ({ name, email, password, role = 'ASSISTANT', seedSampleInbox = true }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'EMAIL_ALREADY_EXISTS', 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const workspaceId = new mongoose.Types.ObjectId();

  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    workspaceId,
  });

  let connectedAccounts = [];
  if (seedSampleInbox) {
    const defaultAccount = await ConnectedAccount.create({
      workspaceId,
      connectedByUserId: user._id,
      clientName: 'Alex Rivera (CEO, Apex Ventures)',
      emailAddress: 'alex.rivera@apexventures.io',
      provider: 'GMAIL',
      syncStatus: {
        state: 'CONNECTED',
        lastSyncedAt: new Date(),
      },
      isSimulated: true,
    });
    connectedAccounts.push(defaultAccount);
  }

  const token = signToken(user);

  return {
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      workspaceId: user.workspaceId,
    },
    connectedAccounts,
  };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
  }

  const connectedAccounts = await ConnectedAccount.find({ workspaceId: user.workspaceId }).lean();
  const token = signToken(user);

  return {
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      workspaceId: user.workspaceId,
    },
    connectedAccounts,
  };
};

const switchUserRole = async (user, targetRole) => {
  const token = signToken(user, targetRole);
  return {
    token,
    activeRole: targetRole,
  };
};

module.exports = {
  registerUser,
  loginUser,
  switchUserRole,
};
```

#### `backend/src/services/account.service.js`
```javascript
const ConnectedAccount = require('../models/ConnectedAccount.model');
const ApiError = require('../utils/ApiError');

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

  return {
    account,
    initialSyncSummary: {
      totalThreads: useSampleData ? 8 : 0,
      classified: useSampleData ? 8 : 0,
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

  return {
    account,
    syncedCount: simulateNewIncoming ? 1 : 0,
    simulatedNewMessage: simulateNewIncoming,
  };
};

module.exports = {
  listAccounts,
  connectAccount,
  syncAccount,
};
```

#### `backend/src/controllers/auth.controller.js`
```javascript
const asyncHandler = require('../utils/asyncHandler');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.validated.body);
  res.status(201).json({
    success: true,
    data: result,
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.validated.body);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const switchRole = asyncHandler(async (req, res) => {
  const { targetRole } = req.validated.body;
  const result = await authService.switchUserRole(req.user, targetRole);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

module.exports = {
  register,
  login,
  switchRole,
  getMe,
};
```

#### `backend/src/controllers/account.controller.js`
```javascript
const asyncHandler = require('../utils/asyncHandler');
const accountService = require('../services/account.service');

const getAccounts = asyncHandler(async (req, res) => {
  const accounts = await accountService.listAccounts(req.user.workspaceId);
  res.status(200).json({
    success: true,
    data: accounts,
  });
});

const connectAccount = asyncHandler(async (req, res) => {
  const result = await accountService.connectAccount({
    workspaceId: req.user.workspaceId,
    userId: req.user._id,
    ...req.validated.body,
  });
  res.status(201).json({
    success: true,
    data: result,
  });
});

const triggerSync = asyncHandler(async (req, res) => {
  const result = await accountService.syncAccount({
    workspaceId: req.user.workspaceId,
    accountId: req.validated.params.id,
    simulateNewIncoming: req.validated.body?.simulateNewIncoming,
  });
  res.status(200).json({
    success: true,
    data: result,
  });
});

module.exports = {
  getAccounts,
  connectAccount,
  triggerSync,
};
```

#### `backend/src/routes/auth.routes.js`
```javascript
const express = require('express');
const { z } = require('zod');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const authController = require('../controllers/auth.controller');

const router = express.Router();

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2, 'Name must be at least 2 characters'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    role: z.enum(['ASSISTANT', 'CLIENT']).optional().default('ASSISTANT'),
    seedSampleInbox: z.boolean().optional().default(true),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(1, 'Password is required'),
  }),
});

const switchRoleSchema = z.object({
  body: z.object({
    targetRole: z.enum(['ASSISTANT', 'CLIENT']),
  }),
});

router.post('/register', validate(registerSchema), authController.register);
router.post('/login', validate(loginSchema), authController.login);
router.post('/switch-role', authenticate, validate(switchRoleSchema), authController.switchRole);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
```

#### `backend/src/routes/account.routes.js`
```javascript
const express = require('express');
const { z } = require('zod');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');
const accountController = require('../controllers/account.controller');

const router = express.Router();

const connectAccountSchema = z.object({
  body: z.object({
    provider: z.enum(['GMAIL', 'OUTLOOK', 'SIMULATED']),
    emailAddress: z.string().email('Valid client email address is required'),
    clientName: z.string().min(2, 'Client name is required'),
    useSampleData: z.boolean().optional().default(true),
  }),
});

const syncAccountSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z
    .object({
      simulateNewIncoming: z.boolean().optional().default(false),
    })
    .optional(),
});

router.use(authenticate);

// Both Assistant and Client can view connection status bar, only Assistant connects/syncs
router.get('/', accountController.getAccounts);
router.post('/connect', requireRole(['ASSISTANT']), validate(connectAccountSchema), accountController.connectAccount);
router.post('/:id/sync', validate(syncAccountSchema), accountController.triggerSync);

module.exports = router;
```

#### `backend/src/app.js` & `backend/server.js`
```javascript
// backend/src/app.js
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env.config');
const authRoutes = require('./routes/auth.routes');
const accountRoutes = require('./routes/account.routes');
const errorHandler = require('./middlewares/error.middleware');
const ApiError = require('./utils/ApiError');

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: env.CLIENT_ORIGIN,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

// Health Check
app.get('/api/v1/health', (req, res) => {
  res.status(200).json({ success: true, data: { status: 'OK', timestamp: new Date() } });
});

// API v1 Routes (Slice 1)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/accounts', accountRoutes);

// 404 Handler
app.use((req, res, next) => {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Route ${req.originalUrl} not found`));
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
```

```javascript
// backend/server.js
const app = require('./src/app');
const connectDB = require('./src/config/db.config');
const env = require('./src/config/env.config');

const startServer = async () => {
  await connectDB();
  app.listen(env.PORT, () => {
    console.log(`🚀 Server running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`);
  });
};

startServer();
```

---

### 2.5 Frontend Implementation for Slice 1 (React + Tailwind CSS)

#### `frontend/src/services/api.client.js`
```javascript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

export async function apiRequest(endpoint, { method = 'GET', body, token } = {}) {
  const activeToken = token || localStorage.getItem('pa_token');
  const headers = {
    'Content-Type': 'application/json',
  };

  if (activeToken) {
    headers.Authorization = `Bearer ${activeToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const payload = await response.json();

  if (!response.ok || !payload.success) {
    const error = new Error(payload?.error?.message || 'Request failed');
    error.code = payload?.error?.code || 'UNKNOWN_ERROR';
    error.status = response.status;
    error.details = payload?.error?.details || null;
    throw error;
  }

  return payload.data;
}
```

#### `frontend/src/context/AuthContext.jsx`
```jsx
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../services/api.client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('pa_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('pa_token') || null);
  const [accounts, setAccounts] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchAccounts = useCallback(async (authToken) => {
    try {
      const list = await apiRequest('/accounts', { token: authToken });
      setAccounts(list);
    } catch (err) {
      console.error('Failed to load connected accounts:', err.message);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchAccounts(token);
    }
  }, [token, fetchAccounts]);

  const saveSession = (authData) => {
    localStorage.setItem('pa_token', authData.token);
    localStorage.setItem('pa_user', JSON.stringify(authData.user));
    setToken(authData.token);
    setUser(authData.user);
    if (authData.connectedAccounts) {
      setAccounts(authData.connectedAccounts);
    }
  };

  const register = async (formData) => {
    setLoading(true);
    try {
      const data = await apiRequest('/auth/register', { method: 'POST', body: formData });
      saveSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const login = async (formData) => {
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', { method: 'POST', body: formData });
      saveSession(data);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const switchRole = async (targetRole) => {
    const data = await apiRequest('/auth/switch-role', {
      method: 'POST',
      body: { targetRole },
    });
    const updatedUser = { ...user, role: data.activeRole };
    localStorage.setItem('pa_token', data.token);
    localStorage.setItem('pa_user', JSON.stringify(updatedUser));
    setToken(data.token);
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = () => {
    localStorage.removeItem('pa_token');
    localStorage.removeItem('pa_user');
    setToken(null);
    setUser(null);
    setAccounts([]);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        accounts,
        setAccounts,
        loading,
        register,
        login,
        switchRole,
        logout,
        refreshAccounts: () => fetchAccounts(token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};
```

#### `frontend/src/components/ui/ResponsibilityBadge.jsx`
```jsx
import React from 'react';
import { Sparkles, Crown, CheckCircle2, HelpCircle } from 'lucide-react';

const BADGE_CONFIG = {
  ASSISTANT_TO_REPLY: {
    label: 'Assistant to Reply',
    icon: Sparkles,
    classes: 'bg-indigo-50 text-indigo-800 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-200 dark:border-indigo-800',
  },
  CLIENT_TO_REPLY: {
    label: 'Client to Reply',
    icon: Crown,
    classes: 'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800',
  },
  NO_REPLY_NEEDED: {
    label: 'No Reply Needed',
    icon: CheckCircle2,
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800',
  },
  NEEDS_REVIEW: {
    label: 'Needs Review',
    icon: HelpCircle,
    classes: 'bg-rose-50 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800',
  },
};

export function ResponsibilityBadge({ responsibility, size = 'sm' }) {
  const config = BADGE_CONFIG[responsibility] || BADGE_CONFIG.NEEDS_REVIEW;
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-medium border rounded-full ${
        size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-xs'
      } ${config.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{config.label}</span>
    </span>
  );
}
```

#### `frontend/src/components/layout/PrototypeRoleSwitcherBar.jsx`
```jsx
import React, { useState } from 'react';
import { RefreshCw, UserCheck, Crown, PlusCircle, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api.client';

export function PrototypeRoleSwitcherBar({ onOpenConnectModal, onSyncComplete }) {
  const { user, accounts, switchRole, logout, refreshAccounts } = useAuth();
  const [syncing, setSyncing] = useState(false);

  if (!user) return null;

  const primaryAccount = accounts[0];

  const handleSimulateSync = async () => {
    if (!primaryAccount) {
      onOpenConnectModal?.();
      return;
    }
    setSyncing(true);
    try {
      await apiRequest(`/accounts/${primaryAccount._id}/sync`, {
        method: 'POST',
        body: { simulateNewIncoming: true },
      });
      await refreshAccounts();
      onSyncComplete?.();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <header
      role="banner"
      className="h-11 px-4 bg-slate-900 text-slate-100 border-b border-slate-800 flex items-center justify-between text-xs sticky top-0 z-40"
    >
      {/* Left: Connected Account & Sync Trigger */}
      <div className="flex items-center gap-3">
        {primaryAccount ? (
          <div className="flex items-center gap-2 bg-slate-800/90 px-2.5 py-1 rounded-full border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
            <span className="font-medium text-slate-200">{primaryAccount.emailAddress}</span>
            <span className="text-slate-400 hidden sm:inline">
              ({primaryAccount.provider} • Synced)
            </span>
          </div>
        ) : (
          <button
            onClick={onOpenConnectModal}
            className="inline-flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-2.5 py-1 rounded-full font-medium transition"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Connect Client Email</span>
          </button>
        )}

        {primaryAccount && (
          <button
            onClick={handleSimulateSync}
            disabled={syncing}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition disabled:opacity-50"
            title="Simulate receiving a new client email and running AI classification"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin text-indigo-400' : ''}`} />
            <span className="hidden md:inline">
              {syncing ? 'Syncing & Classifying...' : 'Simulate Incoming Email'}
            </span>
          </button>
        )}
      </div>

      {/* Right: Instant Role View Switcher for Prototype Evaluation */}
      <div className="flex items-center gap-3">
        <span className="text-slate-400 hidden sm:inline">Active View:</span>
        <div
          role="group"
          aria-label="Switch between Assistant Dashboard and Minimalist Client View"
          className="inline-flex rounded-lg bg-slate-800 p-0.5 border border-slate-700"
        >
          <button
            type="button"
            onClick={() => switchRole('ASSISTANT')}
            aria-pressed={user.role === 'ASSISTANT'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition ${
              user.role === 'ASSISTANT'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>Assistant View</span>
          </button>
          <button
            type="button"
            onClick={() => switchRole('CLIENT')}
            aria-pressed={user.role === 'CLIENT'}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-medium transition ${
              user.role === 'CLIENT'
                ? 'bg-amber-500 text-slate-950 font-semibold shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Crown className="w-3.5 h-3.5" />
            <span>Client View</span>
          </button>
        </div>

        <button
          onClick={logout}
          className="p-1.5 text-slate-400 hover:text-white rounded-md hover:bg-slate-800 transition"
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
```

#### `frontend/src/components/onboarding/ProviderConnectModal.jsx`
```jsx
import React, { useState } from 'react';
import { Mail, CheckCircle2, Loader2, X, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../../services/api.client';
import { useAuth } from '../../context/AuthContext';

export function ProviderConnectModal({ isOpen, onClose }) {
  const { refreshAccounts } = useAuth();
  const [provider, setProvider] = useState('GMAIL');
  const [clientName, setClientName] = useState('Alex Rivera (CEO)');
  const [emailAddress, setEmailAddress] = useState('alex.rivera@apexventures.io');
  const [step, setStep] = useState('FORM'); // FORM | SYNCING | DONE
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleConnect = async (e) => {
    e.preventDefault();
    setError(null);
    setStep('SYNCING');

    try {
      await apiRequest('/accounts/connect', {
        method: 'POST',
        body: {
          provider,
          clientName,
          emailAddress,
          useSampleData: true,
        },
      });
      await refreshAccounts();
      setStep('DONE');
    } catch (err) {
      setError(err.message);
      setStep('FORM');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-modal-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600">
              <Mail className="w-5 h-5" />
            </div>
            <h2 id="connect-modal-title" className="text-lg font-semibold text-slate-900 dark:text-white">
              Connect Client Email Account
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'FORM' && (
          <form onSubmit={handleConnect} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Select Email Provider
              </label>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { id: 'GMAIL', label: 'Google Workspace', sub: 'Gmail OAuth 2.0' },
                  { id: 'OUTLOOK', label: 'Microsoft 365', sub: 'Outlook Graph API' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setProvider(item.id)}
                    className={`p-3 rounded-xl border text-left transition ${
                      provider === item.id
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 ring-2 ring-indigo-600/20'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div className="font-semibold text-sm text-slate-900 dark:text-white">{item.label}</div>
                    <div className="text-xs text-slate-500">{item.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Full Name & Title
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Client Email Address
              </label>
              <input
                type="email"
                required
                value={emailAddress}
                onChange={(e) => setEmailAddress(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex items-start gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-400">
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>
                Simulated OAuth mode enabled for prototype evaluation: connects immediately and seeds realistic executive email threads.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg shadow-xs"
              >
                Authorize & Sync Inbox
              </button>
            </div>
          </form>
        )}

        {step === 'SYNCING' && (
          <div className="py-8 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Connecting to {provider} & running AI Responsibility Triage...
            </p>
            <p className="text-xs text-slate-500">
              Analyzing conversation history to separate Assistant vs. Client replies.
            </p>
          </div>
        )}

        {step === 'DONE' && (
          <div className="py-6 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Inbox Connected & Classified!
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                {emailAddress} is now actively synced with AI Reply Responsibility rules.
              </p>
            </div>
            <button
              onClick={onClose}
              className="w-full py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg"
            >
              Go to Assistant Dashboard
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
```

#### `frontend/src/pages/OnboardingPage.jsx`
```jsx
import React, { useState } from 'react';
import { Sparkles, Rocket, MailCheck, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ResponsibilityBadge } from '../components/ui/ResponsibilityBadge';

export function OnboardingPage() {
  const { register, login, loading } = useAuth();
  const [mode, setMode] = useState('REGISTER'); // REGISTER | LOGIN
  const [name, setName] = useState('Elena Rostova (Executive PA)');
  const [email, setEmail] = useState('elena.pa@apexventures.io');
  const [password, setPassword] = useState('demo1234');
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      if (mode === 'REGISTER') {
        await register({ name, email, password, role: 'ASSISTANT', seedSampleInbox: true });
      } else {
        await login({ email, password });
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleInstantDemo = async () => {
    setError(null);
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    try {
      await register({
        name: 'Elena Rostova (Senior PA)',
        email: `elena.demo.${randomSuffix}@apexventures.io`,
        password: 'demoPassword123',
        role: 'ASSISTANT',
        seedSampleInbox: true,
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 grid grid-cols-1 lg:grid-cols-12">
      {/* Left Column: Product Vision & AI Triage Preview */}
      <div className="lg:col-span-5 bg-slate-900 text-white p-8 lg:p-12 flex flex-col justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-medium mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI-Powered Executive Email Delegation</span>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-white leading-tight">
            Never wonder who needs to reply to an email again.
          </h1>
          <p className="text-slate-400 text-sm mt-4 leading-relaxed">
            Built for Personal Assistants and their Clients. AI automatically classifies incoming threads by reply responsibility and shields your client from inbox noise.
          </p>
        </div>

        {/* Live Visual Preview Card */}
        <div className="my-8 bg-slate-800/90 border border-slate-700 rounded-xl p-4 space-y-3 shadow-lg">
          <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
            Automatic AI Responsibility Triage
          </div>
          <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Sarah Chen (Sequoia)</span>
              <ResponsibilityBadge responsibility="CLIENT_TO_REPLY" />
            </div>
            <p className="text-xs text-slate-300 font-medium">Series B Term Sheet — Board Seat Clause</p>
            <p className="text-xs text-slate-400">
              ✨ AI: Requires CEO governance sign-off; surfaced in Minimalist Client Portal.
            </p>
          </div>

          <div className="p-3 rounded-lg bg-slate-900/90 border border-slate-700/80 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-white">Marcus Vance</span>
              <ResponsibilityBadge responsibility="ASSISTANT_TO_REPLY" />
            </div>
            <p className="text-xs text-slate-300 font-medium">Rescheduling Q4 Advisory Sync</p>
            <p className="text-xs text-slate-400">
              ✨ AI: Routine calendar scheduling; assigned to Personal Assistant.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <MailCheck className="w-4 h-4 text-emerald-400" /> Gmail & Outlook Sync
          </span>
          <span className="flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-indigo-400" /> Human-Approved AI Replies
          </span>
        </div>
      </div>

      {/* Right Column: Onboarding Auth + 1-Click Demo Workspace */}
      <div className="lg:col-span-7 flex items-center justify-center p-6 sm:p-12">
        <div className="max-w-md w-full space-y-6">
          <div className="bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                  Evaluating the Prototype?
                </h2>
                <p className="text-xs text-indigo-700 dark:text-indigo-300 mt-1">
                  Launch a pre-configured Assistant + Client workspace with connected Gmail and realistic executive email threads in one click.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleInstantDemo}
              disabled={loading}
              className="mt-4 w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-50"
            >
              <Rocket className="w-4 h-4" />
              <span>{loading ? 'Provisioning Demo Workspace...' : 'Launch Instant Demo Workspace'}</span>
            </button>
          </div>

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-slate-200 dark:border-slate-800" />
            <span className="shrink mx-4 text-xs text-slate-400 uppercase">Or Sign In / Sign Up</span>
            <div className="grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          <form
            onSubmit={handleSubmit}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xs space-y-4"
          >
            <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs font-medium">
              <button
                type="button"
                onClick={() => setMode('REGISTER')}
                className={`flex-1 py-1.5 rounded-md transition ${
                  mode === 'REGISTER' ? 'bg-white dark:bg-slate-900 shadow-xs text-slate-900 dark:text-white' : 'text-slate-500'
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => setMode('LOGIN')}
                className={`flex-1 py-1.5 rounded-md transition ${
                  mode === 'LOGIN' ? 'bg-white dark:bg-slate-900 shadow-xs text-slate-900 dark:text-white' : 'text-slate-500'
                }`}
              >
                Sign In
              </button>
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {error}
              </div>
            )}

            {mode === 'REGISTER' && (
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Your Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-slate-900 text-white font-semibold text-xs transition"
            >
              {mode === 'REGISTER' ? 'Create Assistant Workspace' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
```

---

## 3. End-to-End Verification Steps for Slice 1

Before moving to **Slice 2 (AI Triage Engine, Executive Seed Pipeline & Assistant Command Center)**, run these exact verification checks:

### 3.1 Start the Backend & MongoDB
```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

### 3.2 Verify Slice 1 Endpoints via cURL

#### 1. Register & Auto-Connect Sample Gmail Account (`201 Created`)
```bash
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Elena Rostova",
    "email": "elena@apexventures.io",
    "password": "password123",
    "role": "ASSISTANT",
    "seedSampleInbox": true
  }'
```
* **Expected Response:** Returns `{ "success": true, "data": { "token": "<JWT>", "user": { "role": "ASSISTANT", ... }, "connectedAccounts": [ { "provider": "GMAIL", "emailAddress": "alex.rivera@apexventures.io", "syncStatus": { "state": "CONNECTED" } } ] } }`.

#### 2. Test Instant Role-Switching (`200 OK`)
```bash
curl -X POST http://localhost:5000/api/v1/auth/switch-role \
  -H "Authorization: Bearer <INSERT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"targetRole": "CLIENT"}'
```
* **Expected Response:** Returns a new JWT with `activeRole: "CLIENT"`.

#### 3. Connect an Additional Microsoft Outlook Account (`201 Created`)
```bash
curl -X POST http://localhost:5000/api/v1/accounts/connect \
  -H "Authorization: Bearer <INSERT_ASSISTANT_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "provider": "OUTLOOK",
    "emailAddress": "alex.board@microsoft365.com",
    "clientName": "Alex Rivera (Board Member)",
    "useSampleData": true
  }'
```

### 3.3 UI Verification Checklist
1. Open `http://localhost:5173`.
2. Click **"Launch Instant Demo Workspace"** on `OnboardingPage.jsx`.
3. Verify the sticky `<PrototypeRoleSwitcherBar />` appears at the top showing `alex.rivera@apexventures.io (GMAIL • Synced)`.
4. Click the **Assistant View $\leftrightarrow$ Client View** toggle in the top header and verify `user.role` switches instantaneously.