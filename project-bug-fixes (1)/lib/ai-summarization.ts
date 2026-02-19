import type { ChatMessage } from "./whatsapp-parser";
import type { ConversationSummary, UserSummary } from "./extended-types";

// Common topic indicators
const TOPIC_KEYWORDS: Record<string, string[]> = {
  work: [
    "meeting", "project", "deadline", "task", "work", "office", "team",
    "presentation", "report", "status", "progress", "schedule", "delivery"
  ],
  personal: [
    "weekend", "family", "home", "birthday", "anniversary", "vacation",
    "holiday", "friend", "personal", "life", "story", "experience"
  ],
  social: [
    "hangout", "party", "dinner", "movie", "drinks", "event", "gathering",
    "meet", "together", "fun", "enjoy", "night out", "plan"
  ],
  planning: [
    "plan", "schedule", "arrange", "organize", "time", "when", "where",
    "how", "setup", "prepare", "booking", "reserve", "confirmation"
  ],
  tech: [
    "code", "bug", "deploy", "server", "api", "database", "framework",
    "tool", "technology", "app", "software", "update", "version", "fix"
  ],
  finance: [
    "money", "cost", "price", "payment", "invoice", "bill", "budget",
    "expense", "salary", "rate", "charge", "transaction", "account"
  ],
};

/**
 * Extract key topics from messages
 */
export function extractTopics(messages: ChatMessage[]): string[] {
  const topicScores: Record<string, number> = {};

  for (const msg of messages) {
    const lower = msg.content.toLowerCase();

    for (const [topic, keywords] of Object.entries(TOPIC_KEYWORDS)) {
      for (const keyword of keywords) {
        if (lower.includes(keyword)) {
          topicScores[topic] = (topicScores[topic] || 0) + 1;
        }
      }
    }
  }

  return Object.entries(topicScores)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([topic]) => topic);
}

/**
 * Extract important decisions from conversation
 */
export function extractDecisions(messages: ChatMessage[]): string[] {
  const decisions: string[] = [];

  const decisionPatterns = [
    /decided to (.+?)[\.\,\n]/i,
    /we agreed to (.+?)[\.\,\n]/i,
    /let's (.+?)[\.\,\n]/i,
    /we should (.+?)[\.\,\n]/i,
    /approved (.+?)[\.\,\n]/i,
    /will (.+?)[\.\,\n]/i,
  ];

  for (const msg of messages) {
    for (const pattern of decisionPatterns) {
      const match = msg.content.match(pattern);
      if (match && match[1]) {
        const decision = match[1].trim();
        if (decision.length > 5 && decision.length < 150) {
          decisions.push(decision);
        }
      }
    }
  }

  return Array.from(new Set(decisions)).slice(0, 10);
}

/**
 * Extract announcements
 */
export function extractAnnouncements(messages: ChatMessage[]): string[] {
  const announcements: string[] = [];

  const announcementPatterns = [
    /announce(?:ment)?[\s:]*(.+?)[\.\n]/i,
    /attention[\s:]*(.+?)[\.\n]/i,
    /important[\s:]*(.+?)[\.\n]/i,
    /everyone[\s:]*(.+?)[\.\n]/i,
    /please note[\s:]*(.+?)[\.\n]/i,
    /reminder[\s:]*(.+?)[\.\n]/i,
  ];

  for (const msg of messages) {
    for (const pattern of announcementPatterns) {
      const match = msg.content.match(pattern);
      if (match && match[1]) {
        const announcement = match[1].trim();
        if (announcement.length > 5 && announcement.length < 150) {
          announcements.push(announcement);
        }
      }
    }
  }

  return Array.from(new Set(announcements)).slice(0, 5);
}

/**
 * Detect conflict areas or negative interactions
 */
export function detectConflictAreas(messages: ChatMessage[]): string[] {
  const conflicts: string[] = [];
  const conflictIndicators = [
    "disagree", "argument", "conflict", "problem", "issue", "wrong",
    "mistake", "error", "failed", "broken", "not working", "upset"
  ];

  for (const msg of messages) {
    const lower = msg.content.toLowerCase();
    if (conflictIndicators.some((indicator) => lower.includes(indicator))) {
      if (msg.content.length < 200) {
        conflicts.push(msg.content.trim());
      }
    }
  }

  return conflicts.slice(0, 5);
}

/**
 * Extract conversation highlights
 */
export function extractHighlights(messages: ChatMessage[]): string[] {
  const highlights: string[] = [];
  const positiveIndicators = [
    "congratulations", "awesome", "amazing", "great job", "perfect",
    "wonderful", "excellent", "well done", "brilliant", "success",
    "achieved", "accomplished", "complete"
  ];

  for (const msg of messages) {
    const lower = msg.content.toLowerCase();
    if (positiveIndicators.some((indicator) => lower.includes(indicator))) {
      if (msg.content.length < 200) {
        highlights.push(msg.content.trim());
      }
    }
  }

  return highlights.slice(0, 5);
}

/**
 * Create a conversation summary
 */
export function summarizeConversation(messages: ChatMessage[]): ConversationSummary {
  const topics = extractTopics(messages);
  const decisions = extractDecisions(messages);
  const announcements = extractAnnouncements(messages);
  const conflicts = detectConflictAreas(messages);
  const highlights = extractHighlights(messages);

  // Generate overall summary
  const overall = `Group discussion with ${new Set(messages.map((m) => m.sender)).size} participants over ${
    (messages[messages.length - 1].timestamp.getTime() - messages[0].timestamp.getTime()) / (1000 * 60 * 60 * 24)
  } days. Main topics: ${topics.join(", ")}. Key decisions: ${decisions.length} made. Tone: generally ${
    highlights.length > conflicts.length ? "positive" : "mixed"
  }.`;

  // Build key topics with sentiment
  const keyTopics = topics.map((topic) => {
    const topicMessages = messages.filter((m) =>
      TOPIC_KEYWORDS[topic]?.some((kw) => m.content.toLowerCase().includes(kw))
    );
    const positive = topicMessages.filter((m) =>
      m.content.match(/great|good|awesome|excellent|perfect/i)
    ).length;
    const negative = topicMessages.filter((m) =>
      m.content.match(/bad|issue|problem|wrong|error/i)
    ).length;

    const sentiment =
      positive > negative ? "positive" : negative > positive ? "negative" : "neutral";

    return {
      topic,
      sentiment,
      messageCount: topicMessages.length,
    };
  });

  // Create timeline
  const timeline: Array<{ date: string; event: string }> = [];
  if (announcements.length > 0) {
    timeline.push({
      date: new Date(messages[0].timestamp).toLocaleDateString(),
      event: `${announcements.length} announcements made`,
    });
  }
  if (decisions.length > 0) {
    timeline.push({
      date: new Date(messages[messages.length / 2].timestamp).toLocaleDateString(),
      event: `${decisions.length} key decisions made`,
    });
  }

  return {
    overall,
    keyTopics,
    importantDecisions: decisions,
    announcements,
    conflictAreas: conflicts,
    highlights,
    timeline,
  };
}

/**
 * Create user-level summary
 */
export function summarizeUser(
  messages: ChatMessage[],
  userName: string
): UserSummary {
  const userMessages = messages.filter((m) => m.sender === userName);
  const topics = extractTopics(userMessages);

  // Determine user role
  const messagePercentage = (userMessages.length / messages.length) * 100;
  let role: UserSummary["role"];

  if (messagePercentage > 25) {
    role = "leader";
  } else if (messagePercentage > 10) {
    role = "active_participant";
  } else if (messagePercentage > 1) {
    role = "occasional";
  } else {
    role = "silent";
  }

  // Sentiment trend
  const sentiments = userMessages.map((msg) => {
    const lower = msg.content.toLowerCase();
    if (lower.match(/happy|great|awesome|love/i)) return "positive";
    if (lower.match(/sad|bad|hate|angry/i)) return "negative";
    return "neutral";
  });
  const positive = sentiments.filter((s) => s === "positive").length;
  const negative = sentiments.filter((s) => s === "negative").length;

  const sentimentTrend =
    positive > negative ? "positive" : negative > positive ? "negative" : "neutral";

  // Extract notable quotes (longest, most relevant messages)
  const notableQuotes = userMessages
    .filter((m) => m.content.length > 50)
    .sort((a, b) => b.content.length - a.content.length)
    .slice(0, 3)
    .map((m) => m.content);

  return {
    userId: userName,
    userName,
    mainTopics: topics,
    sentimentTrend: sentimentTrend as any,
    role,
    keyContributions: extractDecisions(userMessages),
    notableQuotes,
  };
}

/**
 * Batch create user summaries
 */
export function summarizeAllUsers(messages: ChatMessage[]): UserSummary[] {
  const uniqueUsers = Array.from(new Set(messages.map((m) => m.sender)));
  return uniqueUsers.map((user) => summarizeUser(messages, user));
}
