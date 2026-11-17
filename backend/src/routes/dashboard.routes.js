const express = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');
const dashboardController = require('../controllers/dashboard.controller');

const router = express.Router();

router.use(authenticate);

// Assistant Dashboard metrics
router.get('/metrics', requireRole(['ASSISTANT']), dashboardController.getMetrics);

module.exports = router;

