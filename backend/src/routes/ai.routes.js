const express = require('express');
const router = express.Router();
const {
  askInboxCopilot,
  simulateEmail,
  draftThreadReply,
  sendThreadReply
} = require('../controllers/ai.controller');
const { protect, authenticate } = require('../middlewares/auth.middleware');

router.use(protect || authenticate);

// Copilot Q&A & Live Email Simulator
router.post('/ask', askInboxCopilot);
router.post('/simulate-email', simulateEmail);

// Thread Reply Drafting & Sending aliases
router.post('/threads/:id/draft-reply', draftThreadReply);
router.post('/threads/:id/reply', sendThreadReply);

router.router = router;
module.exports = router;
