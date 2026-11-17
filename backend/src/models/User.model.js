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
