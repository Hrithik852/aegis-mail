const mongoose = require('mongoose');
const { Schema } = mongoose;

const EmailMessageSchema = new Schema(
  {
    threadId: {
      type: Schema.Types.ObjectId,
      ref: 'EmailThread',
      required: true,
      index: true,
    },
    workspaceId: { type: Schema.Types.ObjectId, required: true },
    sender: {
      name: { type: String, required: true },
      email: { type: String, required: true, lowercase: true },
    },
    recipients: [
      {
        name: { type: String },
        email: { type: String, required: true, lowercase: true },
        type: { type: String, enum: ['TO', 'CC', 'BCC'], default: 'TO' },
      },
    ],
    bodyPlain: { type: String, required: true },
    body: { type: String },
    bodyHtml: { type: String },
    senderName: { type: String },
    senderEmail: { type: String },
    sentAt: { type: Date },
    isFromClientOrAssistant: { type: Boolean, default: false },
    sentByRole: {
      type: String,
      enum: ['EXTERNAL', 'ASSISTANT', 'CLIENT'],
      default: 'EXTERNAL',
    },
    receivedAt: { type: Date, default: Date.now, index: true },
  },
  { timestamps: true }
);

EmailMessageSchema.pre('validate', function (next) {
  if (!this.sender) {
    this.sender = {};
  }
  if (!this.sender.name && this.senderName) {
    this.sender.name = this.senderName;
  }
  if (!this.sender.email && this.senderEmail) {
    this.sender.email = this.senderEmail;
  }
  if (!this.senderName && this.sender?.name) {
    this.senderName = this.sender.name;
  }
  if (!this.senderEmail && this.sender?.email) {
    this.senderEmail = this.sender.email;
  }
  if (!this.bodyPlain && this.body) {
    this.bodyPlain = this.body;
  }
  if (!this.body && this.bodyPlain) {
    this.body = this.bodyPlain;
  }
  if (!this.sentAt && this.receivedAt) {
    this.sentAt = this.receivedAt;
  }
  if (!this.receivedAt && this.sentAt) {
    this.receivedAt = this.sentAt;
  }
  next();
});

EmailMessageSchema.index({ threadId: 1, receivedAt: 1 });

module.exports = mongoose.model('EmailMessage', EmailMessageSchema);
