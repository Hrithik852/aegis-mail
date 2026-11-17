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
