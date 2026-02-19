import {
  type ChatMessage,
  type UserStats,
  type EmotionScores,
  type HourlyActivity,
  type DailyActivity,
  type AnalysisResult,
} from "./whatsapp-parser";

// Emotion keyword dictionaries
const EMOTION_KEYWORDS: Record<keyof EmotionScores, string[]> = {
  joy: [
    "happy", "glad", "great", "awesome", "amazing", "wonderful", "fantastic",
    "excellent", "love", "lol", "haha", "hehe", "lmao", "rofl", "yay",
    "hooray", "celebrate", "congrats", "congratulations", "best", "perfect",
    "nice", "cool", "fun", "exciting", "thrilled", "delighted", "cheerful",
    "blessed", "grateful", "thankful", "thanks", "thank you", "appreciate"
  ],
  anger: [
    "angry", "furious", "hate", "stupid", "idiot", "annoying", "annoyed",
    "frustrated", "mad", "pissed", "rage", "terrible", "worst", "disgusting",
    "pathetic", "ridiculous", "outrageous", "unacceptable", "nonsense",
    "bullshit", "damn", "hell", "wtf", "shut up"
  ],
  sadness: [
    "sad", "sorry", "miss", "unfortunately", "unhappy", "depressed",
    "disappointed", "heartbroken", "crying", "tears", "lonely", "lost",
    "grief", "mourning", "sorrow", "regret", "painful", "hurt", "suffer",
    "tragic", "miserable", "gloomy", "hopeless"
  ],
  fear: [
    "afraid", "scared", "worried", "anxious", "nervous", "panic",
    "terrified", "frightened", "horror", "dread", "concern", "alarmed",
    "uneasy", "tense", "stress", "stressed", "paranoid", "phobia",
    "creepy", "scary", "dangerous", "threat"
  ],
  surprise: [
    "wow", "omg", "oh my", "surprised", "shocked", "unexpected",
    "unbelievable", "incredible", "astonishing", "stunning", "really",
    "seriously", "no way", "what", "whoa", "damn", "holy",
    "mind blown", "insane", "crazy"
  ],
  love: [
    "love", "adore", "darling", "sweetheart", "babe", "baby",
    "honey", "dear", "kiss", "hug", "miss you", "care",
    "heart", "romantic", "beautiful", "gorgeous", "cutie",
    "soulmate", "forever", "❤", "😍", "💕", "💗", "😘"
  ],
  neutral: [],
};

// Toxic/inappropriate keyword list
const TOXIC_KEYWORDS = [
  "stupid", "idiot", "dumb", "moron", "loser", "shut up",
  "hate", "ugly", "pathetic", "worthless", "useless",
  "fool", "trash", "garbage", "disgusting", "nasty",
  "creep", "freak", "weirdo", "psycho", "retard",
  "kill", "die", "threat", "abuse", "bully",
];

// Spam indicators
const SPAM_PATTERNS = [
  /https?:\/\/[^\s]+/gi, // URLs
  /www\.[^\s]+/gi,
  /forward/gi,
  /forwarded/gi,
  /click here/gi,
  /free/gi,
  /win/gi,
  /prize/gi,
  /offer/gi,
  /deal/gi,
  /discount/gi,
  /subscribe/gi,
  /join now/gi,
];

const EMOJI_REGEX = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{FE00}-\u{FE0F}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}\u{200D}\u{20E3}\u{FE0F}]/gu;

function countEmojis(text: string): number {
  const matches = text.match(EMOJI_REGEX);
  return matches ? matches.length : 0;
}

function extractEmojis(text: string): string[] {
  const matches = text.match(EMOJI_REGEX);
  return matches || [];
}

function isMediaMessage(content: string): boolean {
  const lower = content.toLowerCase();
  return (
    lower.includes("<media omitted>") ||
    lower.includes("image omitted") ||
    lower.includes("video omitted") ||
    lower.includes("audio omitted") ||
    lower.includes("sticker omitted") ||
    lower.includes("gif omitted") ||
    lower.includes("document omitted") ||
    lower.includes("contact card omitted") ||
    lower.includes(".jpg") ||
    lower.includes(".png") ||
    lower.includes(".mp4") ||
    lower.includes(".opus") ||
    lower.includes(".webp") ||
    lower === "null"
  );
}

function countLinks(content: string): number {
  const urlPattern = /https?:\/\/[^\s]+|www\.[^\s]+/gi;
  const matches = content.match(urlPattern);
  return matches ? matches.length : 0;
}

function analyzeEmotion(content: string): EmotionScores {
  const words = content.toLowerCase().split(/\s+/);
  const scores: EmotionScores = {
    joy: 0,
    anger: 0,
    sadness: 0,
    fear: 0,
    surprise: 0,
    love: 0,
    neutral: 0,
  };

  for (const word of words) {
    for (const [emotion, keywords] of Object.entries(EMOTION_KEYWORDS)) {
      if (emotion === "neutral") continue;
      if (keywords.some(kw => word.includes(kw) || content.toLowerCase().includes(kw))) {
        scores[emotion as keyof EmotionScores] += 1;
      }
    }
  }

  // Calculate total emotional words
  const totalEmotional = Object.values(scores).reduce((a, b) => a + b, 0);
  if (totalEmotional === 0) {
    scores.neutral = 1;
  }

  // Normalize to percentages
  const total = Object.values(scores).reduce((a, b) => a + b, 0);
  if (total > 0) {
    for (const key of Object.keys(scores)) {
      scores[key as keyof EmotionScores] = Math.round((scores[key as keyof EmotionScores] / total) * 100);
    }
  }

  return scores;
}

function analyzeToxicity(content: string): number {
  const words = content.toLowerCase().split(/\s+/);
  let toxicCount = 0;

  for (const word of words) {
    if (TOXIC_KEYWORDS.some(tw => word.includes(tw))) {
      toxicCount++;
    }
  }

  return Math.min(100, (toxicCount / Math.max(words.length, 1)) * 100 * 10);
}

function analyzeSpam(content: string): number {
  let spamCount = 0;

  for (const pattern of SPAM_PATTERNS) {
    const matches = content.match(pattern);
    if (matches) spamCount += matches.length;
  }

  // Check for repeated characters
  const repeatedChars = content.match(/(.)\1{4,}/g);
  if (repeatedChars) spamCount += repeatedChars.length * 2;

  // Check for all caps messages (more than 10 chars)
  if (content.length > 10 && content === content.toUpperCase() && /[A-Z]/.test(content)) {
    spamCount += 2;
  }

  const words = content.split(/\s+/).length;
  return Math.min(100, (spamCount / Math.max(words, 1)) * 100 * 5);
}

export function analyzeChat(messages: ChatMessage[]): AnalysisResult {
  if (messages.length === 0) {
    return createEmptyResult();
  }

  // Sort by timestamp
  const sorted = [...messages].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());

  // Basic stats
  const senderMap = new Map<string, ChatMessage[]>();
  const hourlyMap = new Map<number, number>();
  const dailyMap = new Map<string, number>();
  const emojiMap = new Map<string, number>();

  let totalWords = 0;
  let totalMedia = 0;
  let totalLinks = 0;

  for (const msg of sorted) {
    // Group by sender
    if (!senderMap.has(msg.sender)) {
      senderMap.set(msg.sender, []);
    }
    senderMap.get(msg.sender)!.push(msg);

    // Hourly activity
    const hour = msg.timestamp.getHours();
    hourlyMap.set(hour, (hourlyMap.get(hour) || 0) + 1);

    // Daily activity
    const dateKey = msg.timestamp.toISOString().split("T")[0];
    dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + 1);

    // Count words
    if (!isMediaMessage(msg.content)) {
      totalWords += msg.content.split(/\s+/).filter(w => w.length > 0).length;
    }

    // Count media
    if (isMediaMessage(msg.content)) {
      totalMedia++;
    }

    // Count links
    totalLinks += countLinks(msg.content);

    // Extract emojis
    const emojis = extractEmojis(msg.content);
    for (const emoji of emojis) {
      emojiMap.set(emoji, (emojiMap.get(emoji) || 0) + 1);
    }
  }

  // Per-user stats
  const userStats: UserStats[] = [];
  const allEmotions: EmotionScores = {
    joy: 0, anger: 0, sadness: 0, fear: 0, surprise: 0, love: 0, neutral: 0,
  };

  let totalToxicity = 0;
  let totalSpam = 0;

  for (const [sender, msgs] of senderMap) {
    const allContent = msgs.map(m => m.content).join(" ");
    const wordCount = allContent.split(/\s+/).filter(w => w.length > 0).length;
    const mediaCount = msgs.filter(m => isMediaMessage(m.content)).length;
    const linkCount = msgs.reduce((acc, m) => acc + countLinks(m.content), 0);
    const emojiCount = countEmojis(allContent);
    const emotionScores = analyzeEmotion(allContent);
    const toxicityScore = analyzeToxicity(allContent);
    const spamScore = analyzeSpam(allContent);

    // Accumulate overall emotions
    for (const key of Object.keys(allEmotions)) {
      allEmotions[key as keyof EmotionScores] += emotionScores[key as keyof EmotionScores];
    }

    totalToxicity += toxicityScore;
    totalSpam += spamScore;

    userStats.push({
      name: sender,
      messageCount: msgs.length,
      wordCount,
      mediaCount,
      linkCount,
      avgMessageLength: Math.round(wordCount / Math.max(msgs.length - mediaCount, 1)),
      emojiCount,
      emotionScores,
      toxicityScore: Math.round(toxicityScore),
      spamScore: Math.round(spamScore),
    });
  }

  // Normalize overall emotions
  const emotionTotal = Object.values(allEmotions).reduce((a, b) => a + b, 0);
  if (emotionTotal > 0) {
    for (const key of Object.keys(allEmotions)) {
      allEmotions[key as keyof EmotionScores] = Math.round(
        (allEmotions[key as keyof EmotionScores] / emotionTotal) * 100
      );
    }
  }

  // Sort user stats by message count
  userStats.sort((a, b) => b.messageCount - a.messageCount);

  // Hourly activity
  const hourlyActivity: HourlyActivity[] = [];
  for (let i = 0; i < 24; i++) {
    hourlyActivity.push({ hour: i, count: hourlyMap.get(i) || 0 });
  }

  // Daily activity (last 30 days or all)
  const dailyActivity: DailyActivity[] = Array.from(dailyMap.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30);

  // Top emojis
  const topEmojis = Array.from(emojiMap.entries())
    .map(([emoji, count]) => ({ emoji, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  // Calculate health metrics
  const participantCount = senderMap.size;
  const avgToxicity = totalToxicity / Math.max(participantCount, 1);
  const avgSpam = totalSpam / Math.max(participantCount, 1);

  // Engagement: how evenly distributed are messages
  const avgMsgsPerUser = sorted.length / Math.max(participantCount, 1);
  const variance = userStats.reduce((acc, u) => acc + Math.pow(u.messageCount - avgMsgsPerUser, 2), 0) / Math.max(participantCount, 1);
  const stdDev = Math.sqrt(variance);
  const engagementScore = Math.max(0, Math.min(100, 100 - (stdDev / Math.max(avgMsgsPerUser, 1)) * 30));

  // Response rate: how many messages get a follow-up within 30 min
  let responses = 0;
  for (let i = 1; i < sorted.length; i++) {
    const timeDiff = sorted[i].timestamp.getTime() - sorted[i - 1].timestamp.getTime();
    if (timeDiff <= 30 * 60 * 1000 && sorted[i].sender !== sorted[i - 1].sender) {
      responses++;
    }
  }
  const responseRate = Math.round((responses / Math.max(sorted.length - 1, 1)) * 100);

  // Health score: combination of engagement, low toxicity, low spam, good response rate
  const healthScore = Math.round(
    Math.max(0, Math.min(100,
      (engagementScore * 0.3) +
      ((100 - Math.min(avgToxicity, 100)) * 0.25) +
      ((100 - Math.min(avgSpam, 100)) * 0.2) +
      (responseRate * 0.25)
    ))
  );

  return {
    totalMessages: sorted.length,
    totalParticipants: participantCount,
    totalWords,
    totalMedia,
    totalLinks,
    dateRange: {
      start: sorted[0].timestamp,
      end: sorted[sorted.length - 1].timestamp,
    },
    userStats,
    hourlyActivity,
    dailyActivity,
    topEmojis,
    overallEmotions: allEmotions,
    healthScore,
    toxicityLevel: Math.round(Math.min(avgToxicity, 100)),
    spamLevel: Math.round(Math.min(avgSpam, 100)),
    engagementScore: Math.round(engagementScore),
    responseRate,
  };
}

function createEmptyResult(): AnalysisResult {
  return {
    totalMessages: 0,
    totalParticipants: 0,
    totalWords: 0,
    totalMedia: 0,
    totalLinks: 0,
    dateRange: { start: new Date(), end: new Date() },
    userStats: [],
    hourlyActivity: Array.from({ length: 24 }, (_, i) => ({ hour: i, count: 0 })),
    dailyActivity: [],
    topEmojis: [],
    overallEmotions: { joy: 0, anger: 0, sadness: 0, fear: 0, surprise: 0, love: 0, neutral: 100 },
    healthScore: 0,
    toxicityLevel: 0,
    spamLevel: 0,
    engagementScore: 0,
    responseRate: 0,
  };
}
