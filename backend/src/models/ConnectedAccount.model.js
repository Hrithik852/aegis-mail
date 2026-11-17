const mongoose = require('mongoose');
const { Schema } = mongoose;

const ConnectedAccountSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true, index: true },
    connectedByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    clientName: { type: String, required: true, trim: true },
    emailAddress: { type: String, required: true, lowercase: true, trim: true },
    provider: {
      type: String,
      enum: ['GMAIL', 'OUTLOOK', 'SIMULATED'],
      required: true,
    },
    syncStatus: {
      state: {
        type: String,
        enum: ['CONNECTED', 'SYNCING', 'ERROR', 'DISCONNECTED'],
        default: 'CONNECTED',
      },
      lastSyncedAt: { type: Date, default: Date.now },
      errorMessage: { type: String, default: null },
    },
    isSimulated: { type: Boolean, default: true },
  },
  { timestamps: true }
);

ConnectedAccountSchema.index({ workspaceId: 1, emailAddress: 1 }, { unique: true });

module.exports = mongoose.model('ConnectedAccount', ConnectedAccountSchema);
