import type { EmotionScores } from "./whatsapp-parser";

// AI-powered sentiment analysis with confidence scores
export interface SentimentAnalysis {
  emotion: keyof EmotionScores;
  confidence: number; // 0-100
  intensity: number; // 0-100 (how strong the emotion is)
  nuance?: string; // e.g., "sarcastic", "ironic", "rhetorical"
  reasoning?: string; // Why this emotion was detected
}

// Toxicity detection with severity levels
export interface ToxicityAnalysis {
  isToxic: boolean;
  severity: "none" | "mild" | "moderate" | "severe";
  score: number; // 0-100
  toxicityType?: "harassment" | "hate_speech" | "profanity" | "threats" | "spam";
  confidence: number; // 0-100
  flaggedContent?: string[]; // Specific toxic phrases/words
}

// Spam and abuse detection
export interface SpamAnalysis {
  isSpam: boolean;
  spamType?: "phishing" | "promotion" | "mass_forward" | "bot_message" | "scam";
  score: number; // 0-100
  suspiciousPatterns: string[];
  confidence: number; // 0-100
}

// Message-level AI enrichment
export interface AIEnrichedMessage {
  messageId: string;
  sentiment?: SentimentAnalysis;
  toxicity?: ToxicityAnalysis;
  spam?: SpamAnalysis;
  keywords?: string[];
  topics?: string[];
  isSensitive?: boolean;
}

// User behavior anomaly detection
export interface AnomalyIndicators {
  userId: string;
  userName: string;
  anomalies: {
    type: "sudden_activity_spike" | "sudden_inactivity" | "language_change" | "time_pattern_change" | "coordinated_behavior";
    score: number; // 0-100
    description: string;
    timestamp?: Date;
  }[];
  riskLevel: "low" | "medium" | "high";
  overallAnomalyScore: number; // 0-100
}

// Trend analysis
export interface Trend {
  id: string;
  topic: string;
  sentiment: string;
  frequency: number;
  startDate: Date;
  endDate: Date;
  trajectory: "increasing" | "decreasing" | "stable";
  relatedUsers: string[];
  keyPhrases: string[];
}

// Group conversation summary
export interface ConversationSummary {
  overall: string; // Executive summary of the conversation
  keyTopics: Array<{
    topic: string;
    sentiment: string;
    messageCount: number;
  }>;
  importantDecisions: string[];
  announcements: string[];
  conflictAreas: string[];
  highlights: string[];
  timeline: Array<{
    date: string;
    event: string;
  }>;
}

// User-level summary
export interface UserSummary {
  userId: string;
  userName: string;
  mainTopics: string[];
  sentimentTrend: "positive" | "negative" | "neutral" | "mixed";
  role: "leader" | "active_participant" | "passive" | "occasional" | "silent";
  keyContributions: string[];
  notableQuotes: string[];
}

// Enhanced analysis result with AI insights
export interface AIAnalysisResult {
  conversationSummary?: ConversationSummary;
  userSummaries?: UserSummary[];
  trends?: Trend[];
  anomalies?: AnomalyIndicators[];
  enrichedMessages?: AIEnrichedMessage[];
  overallHealthScore: number; // 0-100, factoring in all metrics
  overallSentiment: string;
  riskAssessment: {
    toxicityRisk: number;
    spamRisk: number;
    anomalyRisk: number;
    overallRisk: number;
  };
}
