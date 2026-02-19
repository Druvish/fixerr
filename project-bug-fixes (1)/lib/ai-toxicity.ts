import type { ToxicityAnalysis } from "./extended-types";

// Toxicity keyword categories
const TOXICITY_KEYWORDS = {
  harassment: [
    "stupid", "idiot", "dumb", "loser", "pathetic", "worthless", "useless",
    "fool", "trash", "garbage", "worthless", "incompetent"
  ],
  hate_speech: [
    "hate", "despise", "disgust", "vile", "abhor"
  ],
  profanity: [
    "damn", "hell", "crap", "shit", "fuck", "ass", "bitch", "bastard"
  ],
  threats: [
    "kill", "die", "threat", "attack", "harm", "hurt", "destroy",
    "beat", "punch", "stab", "shoot"
  ],
  spam: [
    "click here", "buy now", "limited time", "act now", "urgent",
    "free money", "guaranteed", "call now", "don't miss", "risk free"
  ]
};

// Context indicators that might reduce toxicity
const MITIGATING_WORDS = [
  "sorry", "apologize", "didn't mean", "just joking", "just kidding",
  "sarcasm", "ironically", "not really", "not serious", "just teasing"
];

/**
 * AI-powered toxicity detection
 * Falls back to keyword-based detection if API unavailable
 */
export async function analyzeToxicityWithAI(
  content: string,
  useAI: boolean = false
): Promise<ToxicityAnalysis> {
  if (useAI) {
    try {
      const response = await fetch("/api/analyze/toxicity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        console.warn("AI toxicity API failed, falling back to keyword analysis");
        return analyzeToxicityKeyword(content);
      }

      return await response.json();
    } catch (error) {
      console.warn("AI toxicity API error:", error);
      return analyzeToxicityKeyword(content);
    }
  }

  return analyzeToxicityKeyword(content);
}

/**
 * Keyword-based toxicity detection (works offline)
 */
export function analyzeToxicityKeyword(content: string): ToxicityAnalysis {
  const lowerContent = content.toLowerCase();
  const words = lowerContent.split(/\s+/);

  let toxicScore = 0;
  const flaggedContent: string[] = [];
  let toxicityType: ToxicityAnalysis["toxicityType"];

  // Check for mitigating factors
  const hasMitigatingFactor = MITIGATING_WORDS.some((word) =>
    lowerContent.includes(word)
  );

  // Score each category
  for (const [category, keywords] of Object.entries(TOXICITY_KEYWORDS)) {
    for (const word of words) {
      for (const keyword of keywords) {
        if (word.includes(keyword)) {
          const score = hasMitigatingFactor ? 0.3 : 1;
          toxicScore += score * 10;
          flaggedContent.push(keyword);

          if (!toxicityType) {
            toxicityType = category as ToxicityAnalysis["toxicityType"];
          }
        }
      }
    }
  }

  // Normalize to 0-100
  toxicScore = Math.min(100, toxicScore);

  // Determine severity
  let severity: ToxicityAnalysis["severity"];
  if (toxicScore === 0) {
    severity = "none";
  } else if (toxicScore < 25) {
    severity = "mild";
  } else if (toxicScore < 60) {
    severity = "moderate";
  } else {
    severity = "severe";
  }

  // Dedup flagged content
  const uniqueFlaggedContent = Array.from(new Set(flaggedContent));

  // Confidence based on number of flagged items
  const confidence = Math.min(100, uniqueFlaggedContent.length * 20);

  return {
    isToxic: toxicScore > 20,
    severity,
    score: Math.round(toxicScore),
    toxicityType,
    confidence: Math.round(confidence),
    flaggedContent: uniqueFlaggedContent,
  };
}

/**
 * Batch toxicity analysis
 */
export async function batchAnalyzeToxicity(
  messages: string[],
  useAI: boolean = false
): Promise<ToxicityAnalysis[]> {
  if (useAI) {
    try {
      const response = await fetch("/api/analyze/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, type: "toxicity" }),
      });

      if (!response.ok) {
        console.warn("Batch toxicity API failed, falling back to local analysis");
        return messages.map((msg) => analyzeToxicityKeyword(msg));
      }

      return await response.json();
    } catch (error) {
      console.warn("Batch toxicity API error:", error);
      return messages.map((msg) => analyzeToxicityKeyword(msg));
    }
  }

  return messages.map((msg) => analyzeToxicityKeyword(msg));
}

/**
 * Identify per-user toxicity patterns
 */
export function identifyUserToxicityPatterns(
  messages: Array<{ sender: string; content: string }>
): Record<string, { totalToxicity: number; count: number; severity: string[] }> {
  const patterns: Record<
    string,
    { totalToxicity: number; count: number; severity: string[] }
  > = {};

  for (const msg of messages) {
    const toxicity = analyzeToxicityKeyword(msg.content);

    if (!patterns[msg.sender]) {
      patterns[msg.sender] = { totalToxicity: 0, count: 0, severity: [] };
    }

    patterns[msg.sender].totalToxicity += toxicity.score;
    patterns[msg.sender].count++;
    patterns[msg.sender].severity.push(toxicity.severity);
  }

  return patterns;
}
