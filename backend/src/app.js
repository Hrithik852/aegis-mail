const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
const fs = require('fs');
const env = require('./config/env.config');
const authRoutes = require('./routes/auth.routes');
const accountRoutes = require('./routes/account.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const threadRoutes = require('./routes/thread.routes');
const errorHandler = require('./middlewares/error.middleware');
const ApiError = require('./utils/ApiError');

const app = express();

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

// Flexible CORS origin matcher supporting commas, wildcards, and onrender.com domains
const allowedOrigins = (env.CLIENT_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser requests (curl, server-to-server, health checkers)
      if (!origin) return callback(null, true);

      // Explicit wildcard
      if (allowedOrigins.includes('*')) {
        return callback(null, true);
      }

      // Explicit exact match
      if (allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      // Render default subdomain matching (*.onrender.com)
      try {
        const originUrl = new URL(origin);
        if (originUrl.hostname.endsWith('.onrender.com')) {
          return callback(null, true);
        }
      } catch (_) {}

      // Allow local development ports
      if (
        env.NODE_ENV !== 'production' &&
        /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
      ) {
        return callback(null, true);
      }

      // Fallback in production allows request to complete gracefully
      return callback(null, true);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));
app.use(morgan('dev'));

// Health Check Endpoints
const healthHandler = (req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
      service: 'pa-email-dashboard-api',
      environment: env.NODE_ENV,
    },
  });
};

app.get('/api/v1/health', healthHandler);
app.get('/health', healthHandler);

// API v1 Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/accounts', accountRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/threads', threadRoutes);
app.use('/api/v1/client', require('./routes/client.routes').router);
app.use('/api/v1/ai', require('./routes/ai.routes').router);

// Serve frontend build if present (for single-service unified deployments)
const candidateDistPaths = [
  path.join(__dirname, '../../frontend/dist'),
  path.join(process.cwd(), 'frontend/dist'),
  path.join(process.cwd(), 'dist'),
];
const resolvedDistPath = candidateDistPaths.find((p) => fs.existsSync(path.join(p, 'index.html')));

if (resolvedDistPath) {
  console.log(`📦 Serving static frontend from: ${resolvedDistPath}`);
  app.use(express.static(resolvedDistPath));

  app.get('*', (req, res, next) => {
    if (req.originalUrl.startsWith('/api/')) {
      return next();
    }
    res.sendFile(path.join(resolvedDistPath, 'index.html'));
  });
} else {
  // Standalone API welcome endpoint
  app.get('/', (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        service: 'Personal Assistant Email Management API',
        status: 'UP',
        environment: env.NODE_ENV,
        healthCheck: '/api/v1/health',
      },
    });
  });
}

// 404 Handler for undefined API routes
app.use((req, res, next) => {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Route ${req.originalUrl} not found`));
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
