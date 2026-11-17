const express = require('express');
const router = express.Router();
const { getClientThreads, handleClientAction } = require('../controllers/client.controller');
const { protect, authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');

router.use(protect || authenticate);
router.use(requireRole(['CLIENT', 'ASSISTANT']));

router.get('/threads', getClientThreads);
router.patch('/threads/:id/action', handleClientAction);

router.router = router;
module.exports = router;
