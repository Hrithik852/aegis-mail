const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env.config');
const User = require('../models/User.model');
const ConnectedAccount = require('../models/ConnectedAccount.model');
const ApiError = require('../utils/ApiError');
const { seedWorkspaceInbox } = require('./seed.service');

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

    // Populate realistic executive email threads & messages for immediate evaluation
    try {
      await seedWorkspaceInbox({
        workspaceId,
        accountId: defaultAccount._id,
        clientName: defaultAccount.clientName,
      });
    } catch (seedErr) {
      console.warn('⚠️ Non-fatal error during sample thread seeding:', seedErr.message);
    }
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
