/**
 * Prompts and message formatters for Gemini AI orchestration
 */

/**
 * Builds prompt for incoming email thread classification & triage
 */
const buildTriagePrompt = ({ clientName, subject, messages, priorClassification }) => {
  const historyText = messages
    .slice(-8)
    .map((m, i) => {
      const dateStr = m.receivedAt ? new Date(m.receivedAt).toLocaleString() : 'Recent';
      return `[Message ${i + 1} | ${dateStr}]
From: ${m.sender?.name || 'Unknown'} <${m.sender?.email || ''}>
To: ${(m.recipients || []).map((r) => `${r.name || ''} <${r.email}>`).join(', ')}
${(m.bodyPlain || '').substring(0, 800)}
---`;
    })
    .join('\n');

  const priorNotice = priorClassification
    ? `\nPRIOR HUMAN OVERRIDE CONTEXT:
This thread was previously manually classified by ${priorClassification.source} as "${priorClassification.responsibility}".
If the new incoming message does NOT fundamentally alter who is addressed or the nature of required action, uphold or consider setting replyResponsibility to "NEEDS_REVIEW". Do not silently override human intent unless crystal clear.`
    : '';

  return `You are an elite Executive Personal Assistant AI triage engine for ${clientName || 'the Client'}.
Analyze the email conversation below and return a structured JSON evaluation.

CORE OBJECTIVES:
1. Determine Reply Responsibility:
   - "ASSISTANT_TO_REPLY": Routine scheduling, calendar invitations, logistics, vendor follow-ups, confirmations, informational questions the PA can address.
   - "CLIENT_TO_REPLY": High-stakes approvals, board/investor matters, legal sign-offs, personal relationships, executive decisions requiring the Client's personal voice.
   - "NO_REPLY_NEEDED": Newsletters, automated system receipts, confirmations with no questions, unsolicited cold outreach, FYIs.
   - "NEEDS_REVIEW": Ambiguous requests, borderline authority, or confidence score < 0.70.

2. Enforce Confidence Threshold:
   - If confidence is below 0.70 (0.0 to 1.0), set replyResponsibility = "NEEDS_REVIEW".

3. Extract Context:
   - summary: Crisp 1-2 sentence overview.
   - keyPoints: Bullet points of action items.
   - whyClientNeeded: If CLIENT_TO_REPLY, state explicitly why the client must intervene.
   - reasoning: Why you assigned Assistant vs Client vs No Reply.
   - segments: Array containing 1-2 of: 'ACTION_REQUIRED', 'WAITING_FOR_RESPONSE', 'MEETINGS_APPOINTMENTS', 'IMPORTANT', 'GENERAL'.
   - extractedEvents: Any calendar dates/meetings (title, startTime in ISO format, endTime, locationOrLink).
${priorNotice}

SUBJECT: ${subject}

CONVERSATION THREAD:
${historyText}

Return only valid JSON matching the required schema.`;
};

/**
 * Builds prompt for Natural Language Inbox Q&A
 */
const buildInboxQueryPrompt = (query, threadSummaries) => {
  const context = (threadSummaries || [])
    .slice(0, 15)
    .map(
      (t) =>
        `- Subject: "${t.subject}" | Responsibility: ${t.replyResponsibility} | Category: ${(t.segments || []).join(', ')} | Status: ${t.status} | Summary: ${t.aiTriage?.summary || t.snippet || 'None'}`
    )
    .join('\n');

  return `You are the executive assistant's AI copilot.
Context of recent relevant email threads:
${context}

User question: "${query}"

Provide a crisp, direct, professional answer in 1-3 sentences. Reference specific email subjects when relevant.`;
};

/**
 * Builds prompt for drafting AI replies
 */
const buildReplyDraftPrompt = ({ subject, messages, tone = 'PROFESSIONAL', clientNote, instructions }) => {
  const historyText = messages
    .slice(-5)
    .map(
      (m) =>
        `From: ${m.sender?.name} <${m.sender?.email}>\n${(m.bodyPlain || '').substring(0, 600)}`
    )
    .join('\n---\n');

  return `You are an executive personal assistant drafting an email reply.
Subject: ${subject}
Desired Tone: ${tone}
${clientNote ? `Note/Instructions from Client: "${clientNote}"` : ''}
${instructions ? `Additional PA Instructions: "${instructions}"` : ''}

Recent messages:
${historyText}

Write a high-quality, professional, and ready-to-send reply. Do not include subject line or placeholders like [Your Name].`;
};

module.exports = {
  buildTriagePrompt,
  buildInboxQueryPrompt,
  buildReplyDraftPrompt,
};
