const express = require('express');
const { z } = require('zod');
const validate = require('../middlewares/validate.middleware');
const { authenticate } = require('../middlewares/auth.middleware');
const { requireRole } = require('../middlewares/rbac.middleware');
const threadController = require('../controllers/thread.controller');

const router = express.Router();

const classifySchema = z.object({
  body: z.object({
    replyResponsibility: z.enum([
      'ASSISTANT_TO_REPLY',
      'CLIENT_TO_REPLY',
      'NO_REPLY_NEEDED',
      'NEEDS_REVIEW',
    ]),
    segments: z
      .array(
        z.enum([
          'ACTION_REQUIRED',
          'WAITING_FOR_RESPONSE',
          'MEETINGS_APPOINTMENTS',
          'IMPORTANT',
          'GENERAL',
        ])
      )
      .optional(),
    reasonNote: z.string().optional(),
  }),
});

const statusSchema = z.object({
  body: z.object({
    isUnread: z.boolean().optional(),
    isImportant: z.boolean().optional(),
    status: z.enum(['ACTIVE', 'COMPLETED', 'ARCHIVED']).optional(),
  }),
});

router.use(authenticate);

// List threads (Assistant view)
router.get('/', requireRole(['ASSISTANT']), threadController.getThreads);

// Thread detail (both Assistant & Client can view)
router.get('/:id', threadController.getThread);

// Manual classification override (Assistant only)
router.patch(
  '/:id/classify',
  requireRole(['ASSISTANT']),
  validate(classifySchema),
  threadController.classifyThread
);

// Update status / flags (Assistant only)
router.patch(
  '/:id/status',
  requireRole(['ASSISTANT']),
  validate(statusSchema),
  threadController.updateThreadStatus
);

// Trigger AI re-analysis (Assistant only)
router.post('/:id/reanalyze', requireRole(['ASSISTANT']), threadController.reanalyze);

// AI Reply Drafting & Sending
const { draftThreadReply, sendThreadReply } = require('../controllers/ai.controller');
router.post('/:id/draft-reply', draftThreadReply);
router.post('/:id/reply', sendThreadReply);

module.exports = router;
