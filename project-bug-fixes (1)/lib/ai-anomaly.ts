import type { ChatMessage } from "./whatsapp-parser";
import type { AnomalyIndicators } from "./extended-types";
import { identifyUserToxicityPatterns } from "./ai-toxicity";
import { identifyUserSpamPatterns } from "./ai-spam";

/**
 * Detect sudden activity spikes in user behavior
 */
export function detectActivitySpikes(
  messages: ChatMessage[],
  windowSize: number = 7 // days
): Record<string, { messagesBefore: number; messagesAfter: number; spike: number }> {
  const now = new Date();
  const userActivity: Record<string, { dates: Date[] }> = {};

  // Collect message dates per user
  for (const msg of messages) {
    if (!userActivity[msg.sender]) {
      userActivity[msg.sender] = { dates: [] };
    }
    userActivity[msg.sender].dates.push(msg.timestamp);
  }

  const spikes: Record<
    string,
    { messagesBefore: number; messagesAfter: number; spike: number }
  > = {};

  // Analyze each user
  for (const [user, activity] of Object.entries(userActivity)) {
    const midpoint = Math.floor(activity.dates.length / 2);

    const messagesBefore = activity.dates.filter(
      (d) => d.getTime() < activity.dates[midpoint].getTime()
    ).length;

    const messagesAfter = activity.dates.filter(
      (d) => d.getTime() >= activity.dates[midpoint].getTime()
    ).length;

    const spike = messagesAfter - messagesBefore;

    if (Math.abs(spike) > 5) {
      spikes[user] = {
        messagesBefore,
        messagesAfter,
        spike,
      };
    }
  }

  return spikes;
}

/**
 * Detect sudden inactivity
 */
export function detectInactivityPeriods(
  messages: ChatMessage[],
  threshold: number = 7 // days
): Record<string, { lastActive: Date; inactiveDays: number }> {
  const now = new Date();
  const userLastActive: Record<string, Date> = {};

  for (const msg of messages) {
    if (
      !userLastActive[msg.sender] ||
      msg.timestamp > userLastActive[msg.sender]
    ) {
      userLastActive[msg.sender] = msg.timestamp;
    }
  }

  const inactiveUsers: Record<
    string,
    { lastActive: Date; inactiveDays: number }
  > = {};

  for (const [user, lastDate] of Object.entries(userLastActive)) {
    const daysInactive = Math.floor(
      (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysInactive > threshold) {
      inactiveUsers[user] = {
        lastActive: lastDate,
        inactiveDays: daysInactive,
      };
    }
  }

  return inactiveUsers;
}

/**
 * Detect unusual language or messaging patterns
 */
export function detectLanguageChanges(
  messages: ChatMessage[]
): Record<string, { previousLanguage: string; currentLanguage: string; changeScore: number }> {
  const userMessages: Record<string, ChatMessage[]> = {};

  // Group messages by user
  for (const msg of messages) {
    if (!userMessages[msg.sender]) {
      userMessages[msg.sender] = [];
    }
    userMessages[msg.sender].push(msg);
  }

  const languageChanges: Record<
    string,
    { previousLanguage: string; currentLanguage: string; changeScore: number }
  > = {};

  for (const [user, msgs] of Object.entries(userMessages)) {
    if (msgs.length < 20) continue;

    const midpoint = Math.floor(msgs.length / 2);
    const beforeMessages = msgs.slice(0, midpoint).map((m) => m.content);
    const afterMessages = msgs.slice(midpoint).map((m) => m.content);

    const beforeLanguage = detectLanguageType(beforeMessages.join(" "));
    const afterLanguage = detectLanguageType(afterMessages.join(" "));

    if (beforeLanguage !== afterLanguage) {
      const changeScore = calculateLanguageChangeScore(
        beforeMessages.join(" "),
        afterMessages.join(" ")
      );

      if (changeScore > 0.3) {
        languageChanges[user] = {
          previousLanguage: beforeLanguage,
          currentLanguage: afterLanguage,
          changeScore,
        };
      }
    }
  }

  return languageChanges;
}

/**
 * Detect time pattern changes (e.g., usually active at night, suddenly active in morning)
 */
export function detectTimePatternChanges(
  messages: ChatMessage[]
): Record<string, { typicalHour: number; deviations: number[] }> {
  const userHours: Record<string, number[]> = {};

  for (const msg of messages) {
    if (!userHours[msg.sender]) {
      userHours[msg.sender] = [];
    }
    userHours[msg.sender].push(msg.timestamp.getHours());
  }

  const timeChanges: Record<string, { typicalHour: number; deviations: number[] }> = {};

  for (const [user, hours] of Object.entries(userHours)) {
    if (hours.length < 10) continue;

    // Find most common hour
    const hourCounts: Record<number, number> = {};
    for (const hour of hours) {
      hourCounts[hour] = (hourCounts[hour] || 0) + 1;
    }

    const typicalHour = Object.entries(hourCounts).sort(
      ([, a], [, b]) => b - a
    )[0]?.[0];

    if (typicalHour !== undefined) {
      const deviations = hours.filter(
        (h) => Math.abs(h - parseInt(typicalHour)) > 6
      );

      if (deviations.length > hours.length * 0.3) {
        timeChanges[user] = {
          typicalHour: parseInt(typicalHour),
          deviations,
        };
      }
    }
  }

  return timeChanges;
}

/**
 * Detect coordinated behavior (multiple users sending similar messages at same time)
 */
export function detectCoordinatedBehavior(
  messages: ChatMessage[]
): Array<{ users: string[]; pattern: string; messageCount: number }> {
  const timeWindows: Record<
    string,
    Array<{ sender: string; content: string }>
  > = {};

  // Group messages by 5-minute windows
  for (const msg of messages) {
    const windowTime = Math.floor(msg.timestamp.getTime() / (5 * 60 * 1000));
    const windowKey = `${windowTime}`;

    if (!timeWindows[windowKey]) {
      timeWindows[windowKey] = [];
    }

    timeWindows[windowKey].push({
      sender: msg.sender,
      content: msg.content,
    });
  }

  const coordinated: Array<{
    users: string[];
    pattern: string;
    messageCount: number;
  }> = [];

  // Find windows with suspicious behavior
  for (const window of Object.values(timeWindows)) {
    if (window.length > 3) {
      const users = Array.from(new Set(window.map((m) => m.sender)));

      // Check for similar content
      const contentSimilarity = calculateContentSimilarity(
        window.map((m) => m.content)
      );

      if (contentSimilarity > 0.5) {
        coordinated.push({
          users,
          pattern: "similar content burst",
          messageCount: window.length,
        });
      }
    }
  }

  return coordinated;
}

/**
 * Comprehensive anomaly detection for a user
 */
export function analyzeUserAnomalies(
  allMessages: ChatMessage[],
  userName: string
): AnomalyIndicators {
  const userMessages = allMessages.filter((m) => m.sender === userName);

  const anomalies: AnomalyIndicators["anomalies"] = [];
  let riskLevel: AnomalyIndicators["riskLevel"] = "low";
  let anomalyScore = 0;

  // Check activity spikes
  const spikes = detectActivitySpikes(allMessages);
  if (spikes[userName] && Math.abs(spikes[userName].spike) > 10) {
    anomalies.push({
      type: "sudden_activity_spike",
      score: Math.min(100, Math.abs(spikes[userName].spike) * 5),
      description: `${Math.abs(spikes[userName].spike)} message change detected`,
    });
    anomalyScore += 20;
  }

  // Check toxicity patterns
  const toxicityPatterns = identifyUserToxicityPatterns(userMessages);
  if (toxicityPatterns[userName]?.severity.includes("severe")) {
    anomalies.push({
      type: "sudden_activity_spike", // behavior change
      score: 50,
      description: "Sudden increase in toxic language detected",
    });
    anomalyScore += 25;
  }

  // Check spam patterns
  const spamPatterns = identifyUserSpamPatterns(userMessages);
  if (spamPatterns[userName]?.spamCount > userMessages.length * 0.3) {
    anomalies.push({
      type: "bot_message", // likely bot or spam bot
      score: 70,
      description: "High spam message ratio detected",
    });
    anomalyScore += 30;
  }

  // Check language changes
  const languageChanges = detectLanguageChanges(allMessages);
  if (languageChanges[userName]) {
    anomalies.push({
      type: "language_change",
      score: Math.round(languageChanges[userName].changeScore * 100),
      description: `Language shifted from ${languageChanges[userName].previousLanguage} to ${languageChanges[userName].currentLanguage}`,
    });
    anomalyScore += 15;
  }

  // Check time pattern changes
  const timeChanges = detectTimePatternChanges(allMessages);
  if (timeChanges[userName]?.deviations.length ?? 0 > 5) {
    anomalies.push({
      type: "time_pattern_change",
      score: 40,
      description: "Unusual messaging times detected",
    });
    anomalyScore += 15;
  }

  // Determine risk level
  if (anomalyScore > 70) {
    riskLevel = "high";
  } else if (anomalyScore > 40) {
    riskLevel = "medium";
  }

  return {
    userId: userName,
    userName,
    anomalies,
    riskLevel,
    overallAnomalyScore: Math.round(Math.min(100, anomalyScore)),
  };
}

// Helper functions
function detectLanguageType(text: string): string {
  const emojiCount = (text.match(/[\p{Emoji}]/gu) || []).length;
  const capitalRatio = (text.match(/[A-Z]/g) || []).length / text.length;
  const punctuationRatio = (text.match(/[.,!?]/g) || []).length / text.length;

  if (emojiCount / text.length > 0.1) return "emoji-heavy";
  if (capitalRatio > 0.3) return "formal-heavy";
  if (punctuationRatio > 0.1) return "formal";
  if (text.match(/[a-z]{1,3}(?:\s|$)/g)) return "casual-short";
  return "casual";
}

function calculateLanguageChangeScore(before: string, after: string): number {
  const beforeType = detectLanguageType(before);
  const afterType = detectLanguageType(after);

  if (beforeType === afterType) return 0;

  // Scoring based on change severity
  const changeMap: Record<string, number> = {
    "casual-formal": 0.7,
    "formal-casual": 0.6,
    "casual-emoji-heavy": 0.5,
    "emoji-heavy-casual": 0.5,
  };

  const key = `${beforeType}-${afterType}`;
  return changeMap[key] || 0.3;
}

function calculateContentSimilarity(contents: string[]): number {
  if (contents.length < 2) return 0;

  let similarityScore = 0;

  for (let i = 0; i < contents.length - 1; i++) {
    for (let j = i + 1; j < contents.length; j++) {
      const common = contents[i]
        .split(" ")
        .filter((word) => contents[j].includes(word)).length;
      const total = Math.max(
        contents[i].split(" ").length,
        contents[j].split(" ").length
      );

      similarityScore += common / total;
    }
  }

  return similarityScore / (contents.length * (contents.length - 1) / 2);
}
