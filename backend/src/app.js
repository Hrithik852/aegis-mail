const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env.config');
const authRoutes = require('./routes/auth.routes');
const accountRoutes = require('./routes/account.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const threadRoutes = require('./routes/thread.routes');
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

// API v1 Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/accounts', accountRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/threads', threadRoutes);
app.use('/api/v1/client', require('./routes/client.routes').router);
app.use('/api/v1/ai', require('./routes/ai.routes').router);
// 404 Handler
app.use((req, res, next) => {
  next(new ApiError(404, 'ROUTE_NOT_FOUND', `Route ${req.originalUrl} not found`));
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
