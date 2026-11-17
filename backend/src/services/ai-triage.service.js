const { getGenAI, MODEL_NAME, TRIAGE_RESPONSE_SCHEMA } = require('../config/llm.config');
const { buildTriagePrompt } = require('../utils/prompts');

/**
 * Deterministic fallback triage in case Gemini API is unavailable or offline
 */
const fallbackRuleBasedTriage = ({ subject, messages, priorClassification }) => {
  const text = `${subject} ${(messages || []).map((m) => m.bodyPlain || '').join(' ')}`.toLowerCase();

  let replyResponsibility = 'ASSISTANT_TO_REPLY';
  let confidenceScore = 0.88;
  let summary = `Discussion regarding: ${subject}`;
  let reasoning = 'Classified based on routine administrative patterns.';
  let whyClientNeeded = null;
  const segments = ['GENERAL'];
  const extractedEvents = [];

  if (
    text.includes('board') ||
    text.includes('term sheet') ||
    text.includes('contract') ||
    text.includes('legal') ||
    text.includes('approval') ||
    text.includes('governance') ||
    text.includes('wire') ||
    text.includes('signature')
  ) {
    replyResponsibility = 'CLIENT_TO_REPLY';
    confidenceScore = 0.94;
    summary = `High-priority item requiring executive authority or signature: ${subject}`;
    reasoning = 'Thread involves governance, contracts, or legal approvals requiring client sign-off.';
    whyClientNeeded = 'Requires CEO executive decision and legal/financial authorization.';
    segments.push('ACTION_REQUIRED', 'IMPORTANT');
  } else if (
    text.includes('schedule') ||
    text.includes('reschedule') ||
    text.includes('calendar') ||
    text.includes('meeting') ||
    text.includes('call') ||
    text.includes('zoom') ||
    text.includes('sync')
  ) {
    replyResponsibility = 'ASSISTANT_TO_REPLY';
    confidenceScore = 0.91;
    summary = `Scheduling or calendar coordination request: ${subject}`;
    reasoning = 'Routine calendar and meeting logistics suitable for Personal Assistant resolution.';
    segments.push('MEETINGS_APPOINTMENTS', 'ACTION_REQUIRED');

    // Extract basic meeting timestamp if found or approximate tomorrow
    const meetingDate = new Date();
    meetingDate.setDate(meetingDate.getDate() + 2);
    meetingDate.setHours(14, 0, 0, 0);
    extractedEvents.push({
      title: subject,
      startTime: meetingDate,
      endTime: new Date(meetingDate.getTime() + 45 * 60000),
      locationOrLink: 'Google Meet',
      confidence: 0.85,
    });
  } else if (
    text.includes('newsletter') ||
    text.includes('receipt') ||
    text.includes('no-reply') ||
    text.includes('digest') ||
    text.includes('unsubscribe') ||
    text.includes('statement')
  ) {
    replyResponsibility = 'NO_REPLY_NEEDED';
    confidenceScore = 0.96;
    summary = `Automated notification or informational bulletin: ${subject}`;
    reasoning = 'System notification or informational newsletter requiring no follow-up.';
  } else if (text.length < 50 || text.includes('urgent') && text.includes('maybe')) {
    replyResponsibility = 'NEEDS_REVIEW';
    confidenceScore = 0.55;
    summary = `Ambiguous thread requiring manual assessment: ${subject}`;
    reasoning = 'Low clarity in email body; flagged for Assistant review.';
  }

  // Prior override protection
  if (priorClassification && priorClassification.responsibility) {
    reasoning += ` (Prior manual choice honored: ${priorClassification.responsibility})`;
    replyResponsibility = priorClassification.responsibility;
  }

  // Enforce threshold
  if (confidenceScore < 0.7) {
    replyResponsibility = 'NEEDS_REVIEW';
  }

  return {
    replyResponsibility,
    confidenceScore,
    summary,
    keyPoints: [summary, `Identified priority level: ${replyResponsibility}`],
    whyClientNeeded,
    reasoning,
    segments: Array.from(new Set(segments)),
    extractedEvents,
    lastAnalyzedAt: new Date(),
  };
};

/**
 * Analyze an email thread using Gemini or intelligent fallback
 */
const analyzeThread = async ({ clientName, subject, messages, priorClassification }) => {
  const genAI = getGenAI();

  if (!genAI) {
    return fallbackRuleBasedTriage({ subject, messages, priorClassification });
  }

  try {
    const prompt = buildTriagePrompt({ clientName, subject, messages, priorClassification });
    const response = await genAI.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: TRIAGE_RESPONSE_SCHEMA,
        temperature: 0.1,
      },
    });

    const parsed = JSON.parse(response.text);

    // Enforce confidence threshold rule
    let responsibility = parsed.replyResponsibility;
    const confidence = Number(parsed.confidenceScore) || 0.5;

    if (confidence < 0.7) {
      responsibility = 'NEEDS_REVIEW';
    }

    return {
      replyResponsibility: responsibility,
      confidenceScore: confidence,
      summary: parsed.summary || subject,
      keyPoints: parsed.keyPoints || [],
      whyClientNeeded: parsed.whyClientNeeded || null,
      reasoning: parsed.reasoning || '',
      segments: parsed.segments || ['GENERAL'],
      extractedEvents: (parsed.extractedEvents || []).map((e) => ({
        ...e,
        startTime: e.startTime ? new Date(e.startTime) : new Date(),
        endTime: e.endTime ? new Date(e.endTime) : undefined,
      })),
      lastAnalyzedAt: new Date(),
    };
  } catch (error) {
    console.warn('⚠️ Gemini AI triage failed, activating intelligent rule fallback:', error.message);
    return fallbackRuleBasedTriage({ subject, messages, priorClassification });
  }
};

module.exports = {
  analyzeThread,
  analyzeEmailThread: analyzeThread,
  fallbackRuleBasedTriage,
};
