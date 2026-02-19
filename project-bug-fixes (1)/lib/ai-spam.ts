import type { SpamAnalysis } from "./extended-types";

// Spam patterns and indicators
const SPAM_INDICATORS = {
  phishing: [
    "confirm your account", "verify your identity", "update payment",
    "click here immediately", "urgent action required", "suspended account",
    "unusual activity", "security alert", "confirm credentials"
  ],
  promotion: [
    "buy now", "limited offer", "click here", "special price", "discount",
    "free", "deal", "offer", "sale", "promotion", "get yours", "act now",
    "don't miss", "ends soon", "limited time"
  ],
  mass_forward: [
    "fw:", "fwd:", "forward", "forwarded", "please forward", "share this",
    "send to everyone", "spread the word", "viral", "please share"
  ],
  bot_message: [
    "bot:", "beep boop", "I'm a bot", "automated", "system notification",
    "scheduled message", "reminder:", "notification:"
  ],
  scam: [
    "easy money", "quick cash", "guaranteed income", "make $", "work from home",
    "no experience needed", "get rich quick", "earn while you sleep", "pyramid"
  ]
};

// Legitimate forwarding patterns that shouldn't count as spam
const LEGITIMATE_FORWARDS = [
  "just wanted to share", "thought you'd like", "found this interesting",
  "check this out", "cool article", "helpful resource"
];

/**
 * AI-powered spam detection
 */
export async function analyzeSpamWithAI(
  content: string,
  useAI: boolean = false
): Promise<SpamAnalysis> {
  if (useAI) {
    try {
      const response = await fetch("/api/analyze/spam", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        console.warn("AI spam API failed, falling back to keyword analysis");
        return analyzeSpamKeyword(content);
      }

      return await response.json();
    } catch (error) {
      console.warn("AI spam API error:", error);
      return analyzeSpamKeyword(content);
    }
  }

  return analyzeSpamKeyword(content);
}

/**
 * Keyword-based spam detection (works offline)
 */
export function analyzeSpamKeyword(content: string): SpamAnalysis {
  const lowerContent = content.toLowerCase();
  const words = lowerContent.split(/\s+/);

  let spamScore = 0;
  const suspiciousPatterns: string[] = [];
  let spamType: SpamAnalysis["spamType"];

  // Check for legitimate forwarding indicators
  const hasLegitimateContext = LEGITIMATE_FORWARDS.some((phrase) =>
    lowerContent.includes(phrase)
  );

  // Score each spam category
  for (const [category, indicators] of Object.entries(SPAM_INDICATORS)) {
    for (const indicator of indicators) {
      if (lowerContent.includes(indicator)) {
        let categoryScore = 15;

        // Adjust score based on context
        if (hasLegitimateContext && category === "mass_forward") {
          categoryScore = 5;
        }

        spamScore += categoryScore;
        suspiciousPatterns.push(indicator);

        if (!spamType) {
          spamType = category as SpamAnalysis["spamType"];
        }
      }
    }
  }

  // Check for URL density
  const urlPattern = /https?:\/\/[^\s]+|www\.[^\s]+/gi;
  const urls = content.match(urlPattern) || [];
  const urlDensity = urls.length / Math.max(words.length, 1);
  if (urlDensity > 0.1) {
    spamScore += 20;
    if (!spamType) spamType = "promotion";
  }

  // Check for suspicious characters/patterns
  if (content.match(/(.)\1{4,}/g)) {
    // Repeated characters
    spamScore += 10;
  }

  if (content.length > 10 && content === content.toUpperCase() && /[A-Z]/.test(content)) {
    // All caps message
    spamScore += 10;
  }

  // Check for multiple exclamation/question marks
  const exclamationMarks = (content.match(/!/g) || []).length;
  if (exclamationMarks > 3) {
    spamScore += 15;
  }

  // Normalize to 0-100
  spamScore = Math.min(100, spamScore);

  // Remove duplicate patterns
  const uniquePatterns = Array.from(new Set(suspiciousPatterns));

  // Confidence based on evidence
  const confidence = Math.min(100, uniquePatterns.length * 20);

  return {
    isSpam: spamScore > 30,
    spamType,
    score: Math.round(spamScore),
    suspiciousPatterns: uniquePatterns,
    confidence: Math.round(confidence),
  };
}

/**
 * Batch spam analysis
 */
export async function batchAnalyzeSpam(
  messages: string[],
  useAI: boolean = false
): Promise<SpamAnalysis[]> {
  if (useAI) {
    try {
      const response = await fetch("/api/analyze/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, type: "spam" }),
      });

      if (!response.ok) {
        console.warn("Batch spam API failed, falling back to local analysis");
        return messages.map((msg) => analyzeSpamKeyword(msg));
      }

      return await response.json();
    } catch (error) {
      console.warn("Batch spam API error:", error);
      return messages.map((msg) => analyzeSpamKeyword(msg));
    }
  }

  return messages.map((msg) => analyzeSpamKeyword(msg));
}

/**
 * Detect coordinated spam patterns
 */
export function detectCoordinatedSpam(
  messages: Array<{ sender: string; content: string; timestamp: Date }>
): { spammers: string[]; pattern: string; confidence: number } | null {
  const senderSpamCounts: Record<string, number> = {};
  const similarMessages = new Map<string, string[]>();

  // Score spam for each message
  for (const msg of messages) {
    const spam = analyzeSpamKeyword(msg.content);
    if (spam.isSpam) {
      senderSpamCounts[msg.sender] = (senderSpamCounts[msg.sender] || 0) + 1;

      // Group similar spam patterns
      if (spam.spamType) {
        if (!similarMessages.has(spam.spamType)) {
          similarMessages.set(spam.spamType, []);
        }
        similarMessages.get(spam.spamType)!.push(msg.sender);
      }
    }
  }

  // Find coordinated spam (multiple senders with same pattern)
  let maxPattern: string | null = null;
  let maxSenders: Set<string> = new Set();

  for (const [pattern, senders] of similarMessages.entries()) {
    const uniqueSenders = new Set(senders);
    if (uniqueSenders.size > 2) {
      if (uniqueSenders.size > maxSenders.size) {
        maxPattern = pattern;
        maxSenders = uniqueSenders;
      }
    }
  }

  if (maxPattern && maxSenders.size > 2) {
    return {
      spammers: Array.from(maxSenders),
      pattern: maxPattern,
      confidence: Math.min(100, maxSenders.size * 25),
    };
  }

  return null;
}

/**
 * Identify user spam patterns
 */
export function identifyUserSpamPatterns(
  messages: Array<{ sender: string; content: string }>
): Record<string, { spamCount: number; totalSpamScore: number; types: Set<string> }> {
  const patterns: Record<
    string,
    { spamCount: number; totalSpamScore: number; types: Set<string> }
  > = {};

  for (const msg of messages) {
    const spam = analyzeSpamKeyword(msg.content);

    if (!patterns[msg.sender]) {
      patterns[msg.sender] = { spamCount: 0, totalSpamScore: 0, types: new Set() };
    }

    if (spam.isSpam) {
      patterns[msg.sender].spamCount++;
    }
    patterns[msg.sender].totalSpamScore += spam.score;
    if (spam.spamType) {
      patterns[msg.sender].types.add(spam.spamType);
    }
  }

  return patterns;
}
