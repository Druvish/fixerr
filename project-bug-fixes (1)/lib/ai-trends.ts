import type { ChatMessage } from "./whatsapp-parser";
import type { Trend } from "./extended-types";
import { analyzeSentimentKeyword } from "./ai-sentiment";

// Topic keywords for trend detection
const TREND_KEYWORDS: Record<string, string[]> = {
  work_projects: [
    "project", "deadline", "delivery", "sprint", "release", "deploy",
    "development", "testing", "bug", "feature", "task", "milestone"
  ],
  personal_events: [
    "birthday", "anniversary", "wedding", "vacation", "trip", "holiday",
    "celebration", "party", "graduation", "promotion", "new job"
  ],
  technology: [
    "api", "database", "server", "cloud", "ai", "machine learning",
    "react", "node", "python", "javascript", "code", "development"
  ],
  social_events: [
    "dinner", "lunch", "coffee", "drinks", "movie", "games",
    "hangout", "meet", "gathering", "event", "concert", "show"
  ],
  health_fitness: [
    "gym", "exercise", "workout", "running", "sports", "healthy",
    "diet", "weight", "fitness", "training", "marathon", "yoga"
  ],
  education: [
    "course", "learning", "study", "exam", "certification", "degree",
    "school", "university", "college", "training", "workshop"
  ],
};

/**
 * Detect trends in conversation topics
 */
export function detectTrends(messages: ChatMessage[]): Trend[] {
  const trends: Map<string, Trend> = new Map();
  const windowSize = Math.ceil(messages.length / 10); // 10 time windows

  // Group messages into time windows
  const windows: ChatMessage[][] = [];
  for (let i = 0; i < messages.length; i += windowSize) {
    windows.push(messages.slice(i, i + windowSize));
  }

  // Analyze each window for topics
  for (let windowIndex = 0; windowIndex < windows.length; windowIndex++) {
    const window = windows[windowIndex];

    for (const [topic, keywords] of Object.entries(TREND_KEYWORDS)) {
      const topicMessages = window.filter((msg) =>
        keywords.some((kw) => msg.content.toLowerCase().includes(kw))
      );

      if (topicMessages.length === 0) continue;

      const trendId = `${topic}-${windowIndex}`;

      // Analyze sentiment for this topic in this window
      const sentiments = topicMessages.map((msg) =>
        analyzeSentimentKeyword(msg.content)
      );
      const avgSentiment = sentiments.reduce((sum, s) => sum + s.intensity, 0) / sentiments.length;

      const dominantEmotion = sentiments.reduce(
        (acc, curr) => (acc.confidence > curr.confidence ? acc : curr),
        sentiments[0]
      ).emotion;

      const trend: Trend = {
        id: trendId,
        topic,
        sentiment: dominantEmotion,
        frequency: topicMessages.length,
        startDate: window[0].timestamp,
        endDate: window[window.length - 1].timestamp,
        trajectory: "stable", // Will be calculated later
        relatedUsers: Array.from(new Set(topicMessages.map((m) => m.sender))),
        keyPhrases: extractKeyPhrases(topicMessages),
      };

      trends.set(trendId, trend);
    }
  }

  // Calculate trajectories
  const trendsByName = new Map<string, Trend[]>();
  for (const trend of trends.values()) {
    const name = trend.topic;
    if (!trendsByName.has(name)) {
      trendsByName.set(name, []);
    }
    trendsByName.get(name)!.push(trend);
  }

  // Sort by date and determine trajectory
  for (const [name, trendList] of trendsByName.entries()) {
    trendList.sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

    for (let i = 0; i < trendList.length; i++) {
      const trend = trendList[i];
      if (i === 0) {
        trend.trajectory = "stable";
      } else {
        const prevFrequency = trendList[i - 1].frequency;
        const currFrequency = trend.frequency;

        if (currFrequency > prevFrequency * 1.5) {
          trend.trajectory = "increasing";
        } else if (currFrequency < prevFrequency * 0.67) {
          trend.trajectory = "decreasing";
        } else {
          trend.trajectory = "stable";
        }
      }
    }
  }

  // Return top trends
  return Array.from(trends.values())
    .sort((a, b) => b.frequency - a.frequency)
    .slice(0, 10);
}

/**
 * Track sentiment over time for a specific topic
 */
export function trackSentimentTrend(
  messages: ChatMessage[],
  topic: string
): Array<{
  date: string;
  sentiment: string;
  frequency: number;
  avgIntensity: number;
}> {
  const keywords = TREND_KEYWORDS[topic] || [];
  const topicMessages = messages.filter((msg) =>
    keywords.some((kw) => msg.content.toLowerCase().includes(kw))
  );

  // Group by date
  const dateGroups: Record<
    string,
    Array<{ sentiment: string; intensity: number }>
  > = {};

  for (const msg of topicMessages) {
    const dateKey = msg.timestamp.toISOString().split("T")[0];

    if (!dateGroups[dateKey]) {
      dateGroups[dateKey] = [];
    }

    const analysis = analyzeSentimentKeyword(msg.content);
    dateGroups[dateKey].push({
      sentiment: analysis.emotion,
      intensity: analysis.intensity,
    });
  }

  // Calculate trends per date
  return Object.entries(dateGroups)
    .map(([date, sentiments]) => {
      const dominant = sentiments.reduce((acc, curr) => {
        const accCount = sentiments.filter((s) => s.sentiment === acc.sentiment)
          .length;
        const currCount = sentiments.filter((s) => s.sentiment === curr.sentiment)
          .length;
        return currCount > accCount ? curr : acc;
      });

      const avgIntensity =
        sentiments.reduce((sum, s) => sum + s.intensity, 0) / sentiments.length;

      return {
        date,
        sentiment: dominant.sentiment,
        frequency: sentiments.length,
        avgIntensity,
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Detect community events from messages
 */
export function detectCommunityEvents(messages: ChatMessage[]): Array<{
  date: string;
  eventType: string;
  description: string;
  participantCount: number;
}> {
  const events: Array<{
    date: string;
    eventType: string;
    description: string;
    participantCount: number;
  }> = [];

  // Event patterns
  const eventPatterns: Record<string, RegExp> = {
    celebration: /celebrat|congratulation|happy|congrat|anniversary|birthday/i,
    conflict: /argument|disagree|problem|issue|conflict|upset|angry/i,
    planning: /plan|schedule|arrange|book|meeting|when|where|time/i,
    announcement: /announc|attention|important|alert|notice|reminder/i,
    milestone: /achieved|completed|finished|success|accomplished|delivered/i,
  };

  // Group messages by date
  const dateGroups: Record<string, ChatMessage[]> = {};
  for (const msg of messages) {
    const dateKey = msg.timestamp.toISOString().split("T")[0];
    if (!dateGroups[dateKey]) {
      dateGroups[dateKey] = [];
    }
    dateGroups[dateKey].push(msg);
  }

  // Detect events
  for (const [date, dayMessages] of Object.entries(dateGroups)) {
    for (const [eventType, pattern] of Object.entries(eventPatterns)) {
      const matchingMessages = dayMessages.filter((msg) =>
        pattern.test(msg.content)
      );

      if (matchingMessages.length > 2) {
        const description = `${eventType}: ${matchingMessages.length} related messages`;
        const participants = new Set(matchingMessages.map((m) => m.sender));

        events.push({
          date,
          eventType,
          description,
          participantCount: participants.size,
        });

        break; // Only one event type per day
      }
    }
  }

  return events;
}

/**
 * Track group evolution over time
 */
export function trackGroupEvolution(messages: ChatMessage[]): Array<{
  period: string;
  participantCount: number;
  messageCount: number;
  avgMessagesPerUser: number;
  dominantTopic: string;
  healthScore: number;
}> {
  const monthGroups: Record<string, ChatMessage[]> = {};

  // Group by month
  for (const msg of messages) {
    const monthKey = msg.timestamp.toISOString().slice(0, 7); // YYYY-MM
    if (!monthGroups[monthKey]) {
      monthGroups[monthKey] = [];
    }
    monthGroups[monthKey].push(msg);
  }

  return Object.entries(monthGroups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([period, msgs]) => {
      const participants = new Set(msgs.map((m) => m.sender));
      const topics = detectTrends(msgs);
      const dominantTopic = topics[0]?.topic || "general";

      // Simple health score based on sentiment
      const sentiments = msgs.map((m) => analyzeSentimentKeyword(m.content));
      const avgIntensity =
        sentiments.reduce((sum, s) => sum + s.intensity, 0) / sentiments.length;
      const healthScore = Math.round(100 - avgIntensity / 2);

      return {
        period,
        participantCount: participants.size,
        messageCount: msgs.length,
        avgMessagesPerUser: msgs.length / participants.size,
        dominantTopic,
        healthScore,
      };
    });
}

// Helper function to extract key phrases
function extractKeyPhrases(messages: ChatMessage[]): string[] {
  const phrases: Record<string, number> = {};

  for (const msg of messages) {
    const words = msg.content.split(/\s+/);

    // Extract 2-word phrases
    for (let i = 0; i < words.length - 1; i++) {
      const phrase = `${words[i]} ${words[i + 1]}`;
      if (phrase.length > 5 && !phrase.match(/^\w\s\w$/)) {
        phrases[phrase] = (phrases[phrase] || 0) + 1;
      }
    }
  }

  return Object.entries(phrases)
    .filter(([, count]) => count > 1)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([phrase]) => phrase);
}
