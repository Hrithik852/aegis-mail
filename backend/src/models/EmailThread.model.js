const mongoose = require('mongoose');
const { Schema } = mongoose;

const ExtractedEventSchema = new Schema(
  {
    title: { type: String, required: true },
    startTime: { type: Date, required: true },
    endTime: { type: Date },
    locationOrLink: { type: String },
    confidence: { type: Number, min: 0, max: 1 },
  },
  { _id: false }
);

const EmailThreadSchema = new Schema(
  {
    workspaceId: { type: Schema.Types.ObjectId, required: true },
    accountId: { type: Schema.Types.ObjectId, ref: 'ConnectedAccount' },
    externalThreadId: {
      type: String,
      default: () => `ext-${new mongoose.Types.ObjectId().toString()}`,
    },
    subject: { type: String, required: true, trim: true },
    snippet: { type: String, trim: true },

    participants: [
      {
        name: { type: String, trim: true },
        email: { type: String, required: true, lowercase: true },
        roleInThread: {
          type: String,
          enum: ['SENDER', 'RECIPIENT', 'CC'],
          default: 'SENDER',
        },
        role: { type: String, default: 'SENDER' },
      },
    ],

    lastMessageAt: { type: Date, default: Date.now },
    messageCount: { type: Number, default: 1, min: 1 },

    // Core Triage & Workflow Flags
    isUnread: { type: Boolean, default: true },
    isImportant: { type: Boolean, default: false },
    isStarred: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['ACTIVE', 'OPEN', 'COMPLETED', 'RESOLVED', 'ARCHIVED'],
      default: 'ACTIVE',
    },

    // Primary Responsibility Classification
    replyResponsibility: {
      type: String,
      enum: ['ASSISTANT_TO_REPLY', 'CLIENT_TO_REPLY', 'NO_REPLY_NEEDED', 'NEEDS_REVIEW'],
      default: 'NEEDS_REVIEW',
    },
    classificationSource: {
      type: String,
      enum: ['AI', 'MANUAL_ASSISTANT', 'MANUAL_CLIENT'],
      default: 'AI',
    },

    // Secondary Organization Segments
    segments: [
      {
        type: String,
        enum: [
          'ACTION_REQUIRED',
          'WAITING_FOR_RESPONSE',
          'MEETINGS_APPOINTMENTS',
          'IMPORTANT',
          'GENERAL',
        ],
      },
    ],

    // Embedded AI Intelligence Subdocument
    aiTriage: {
      confidenceScore: { type: Number, default: 0 },
      confidence: { type: Number },
      summary: { type: String, default: '' },
      keyPoints: [{ type: String }],
      whyClientNeeded: { type: String, default: null },
      reasoning: { type: String, default: '' },
      segments: [{ type: String }],
      extractedEvents: [ExtractedEventSchema],
      extractedEvent: ExtractedEventSchema,
      responsibility: { type: String },
      lastAnalyzedAt: { type: Date },
    },

    // Client-to-Assistant Handoff State
    clientResolution: {
      actionState: {
        type: String,
        enum: ['PENDING', 'MARKED_HANDLED_BY_CLIENT', 'DELEGATED_TO_ASSISTANT', 'MARK_HANDLED'],
        default: 'PENDING',
      },
      action: { type: String },
      clientNote: { type: String, trim: true, default: null },
      note: { type: String, trim: true },
      resolvedAt: { type: Date },
      delegatedAt: { type: Date },
      updatedAt: { type: Date },
    },
  },
  { timestamps: true }
);

EmailThreadSchema.pre('validate', function (next) {
  if (this.aiTriage?.responsibility && !this.replyResponsibility) {
    this.replyResponsibility = this.aiTriage.responsibility;
  }
  if (this.replyResponsibility && this.aiTriage && !this.aiTriage.responsibility) {
    this.aiTriage.responsibility = this.replyResponsibility;
  }
  if (this.isStarred && !this.isImportant) {
    this.isImportant = true;
  }
  if (this.isImportant && !this.isStarred) {
    this.isStarred = true;
  }
  next();
});

// Compound Indexes for High-Frequency Dashboard & Client Queries
// 1. Assistant Dashboard Filtering by Segment/Responsibility + Chronological Sort
EmailThreadSchema.index({
  workspaceId: 1,
  status: 1,
  replyResponsibility: 1,
  lastMessageAt: -1,
});

// 2. Segment Multi-Key Index for Category Tabs
EmailThreadSchema.index({
  workspaceId: 1,
  status: 1,
  segments: 1,
  lastMessageAt: -1,
});

// 3. Full-Text Search Index across Subject, Snippet, AI Summary, and Participants
EmailThreadSchema.index(
  {
    subject: 'text',
    snippet: 'text',
    'aiTriage.summary': 'text',
    'participants.name': 'text',
    'participants.email': 'text',
  },
  { weights: { subject: 10, 'participants.name': 6, 'aiTriage.summary': 4, snippet: 2 } }
);

module.exports = mongoose.model('EmailThread', EmailThreadSchema);
