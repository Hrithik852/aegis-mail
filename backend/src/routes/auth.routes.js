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
