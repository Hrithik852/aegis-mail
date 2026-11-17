const { GoogleGenAI } = require('@google/genai');
const env = require('./env.config');

let genAI = null;

const getGenAI = () => {
  if (!genAI && env.GEMINI_API_KEY) {
    try {
      genAI = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
    } catch (err) {
      console.warn('⚠️ Warning: Failed to initialize GoogleGenAI client:', err.message);
    }
  }
  return genAI;
};

// Structured JSON schema for AI triage output
const TRIAGE_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    replyResponsibility: {
      type: 'string',
      enum: ['ASSISTANT_TO_REPLY', 'CLIENT_TO_REPLY', 'NO_REPLY_NEEDED', 'NEEDS_REVIEW'],
      description: 'Who must reply to this conversation',
    },
    confidenceScore: {
      type: 'number',
      description: 'Confidence score from 0.0 to 1.0',
    },
    summary: {
      type: 'string',
      description: 'Concise 1-2 sentence executive summary of the thread',
    },
    keyPoints: {
      type: 'array',
      items: { type: 'string' },
      description: 'Up to 3 high-impact bullet points',
    },
    whyClientNeeded: {
      type: 'string',
      description: 'If CLIENT_TO_REPLY: Rationale explaining why the client specifically is needed',
    },
    reasoning: {
      type: 'string',
      description: 'Brief explanation of why the responsibility was assigned',
    },
    segments: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['ACTION_REQUIRED', 'WAITING_FOR_RESPONSE', 'MEETINGS_APPOINTMENTS', 'IMPORTANT', 'GENERAL'],
      },
      description: 'One or two relevant organizational categories',
    },
    extractedEvents: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          startTime: { type: 'string', description: 'ISO 8601 datetime' },
          endTime: { type: 'string', description: 'ISO 8601 datetime' },
          locationOrLink: { type: 'string' },
          confidence: { type: 'number' },
        },
        required: ['title', 'startTime'],
      },
      description: 'Extracted calendar meetings, appointments, or deadlines',
    },
  },
  required: ['replyResponsibility', 'confidenceScore', 'summary', 'reasoning', 'segments'],
};

const MODEL_NAME = 'gemini-2.5-flash';

module.exports = {
  getGenAI,
  TRIAGE_RESPONSE_SCHEMA,
  MODEL_NAME,
};
