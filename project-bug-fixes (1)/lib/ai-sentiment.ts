import type { SentimentAnalysis } from "./extended-types";

// Fallback keyword-based sentiment when AI is not available
const SENTIMENT_KEYWORDS = {
  joy: [
    "happy", "glad", "great", "awesome", "amazing", "wonderful", "fantastic",
    "excellent", "love", "lol", "haha", "hehe", "lmao", "rofl", "yay",
    "hooray", "celebrate", "congrats", "congratulations", "best", "perfect",
    "nice", "cool", "fun", "exciting", "thrilled", "delighted", "cheerful",
    "blessed", "grateful", "thankful", "thanks", "thank you", "appreciate",
    "brilliant", "marvelous", "superb", "outstanding"
  ],
  sadness: [
    "sad", "sorry", "miss", "unfortunately", "unhappy", "depressed",
    "disappointed", "heartbroken", "crying", "tears", "lonely", "lost",
    "grief", "mourning", "sorrow", "regret", "painful", "hurt", "suffer",
    "tragic", "miserable", "gloomy", "hopeless", "devastated", "down",
    "melancholy", "sombre", "dismayed"
  ],
  anger: [
    "angry", "furious", "hate", "stupid", "idiot", "annoying", "annoyed",
    "frustrated", "mad", "pissed", "rage", "terrible", "worst", "disgusting",
    "pathetic", "ridiculous", "outrageous", "unacceptable", "nonsense",
    "fed up", "sick of", "upset", "irritated", "livid", "livid", "incensed"
  ],
  fear: [
    "afraid", "scared", "worried", "anxious", "nervous", "panic",
    "terrified", "frightened", "horror", "dread", "concern", "alarmed",
    "uneasy", "tense", "stress", "stressed", "paranoid", "phobia",
    "creepy", "scary", "dangerous", "threat", "apprehensive"
  ],
  surprise: [
    "wow", "omg", "oh my", "surprised", "shocked", "unexpected",
    "unbelievable", "incredible", "astonishing", "stunning", "really",
    "seriously", "no way", "what", "whoa", "damn", "holy",
    "mind blown", "insane", "crazy", "amazing"
  ],
  love: [
    "love", "adore", "darling", "sweetheart", "babe", "baby",
    "honey", "dear", "kiss", "hug", "miss you", "care",
    "heart", "romantic", "beautiful", "gorgeous", "cutie",
    "soulmate", "forever", "affection", "devotion"
  ]
};

// Negation words that reverse sentiment
const NEGATION_WORDS = ["not", "no", "never", "cannot", "can't", "don't", "isn't", "aren't", "wasn't"];

// Intensifier words that increase sentiment strength
const INTENSIFIERS = ["very", "really", "so", "extremely", "incredibly", "absolutely", "definitely", "clearly"];

/**
 * AI-powered sentiment analysis using Claude/Groq via API
 * Falls back to keyword-based analysis if API is unavailable
 */
export async function analyzeSentimentWithAI(
  content: string,
  useAI: boolean = false
): Promise<SentimentAnalysis> {
  if (useAI) {
    try {
      const response = await fetch("/api/analyze/sentiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        console.warn("AI sentiment API failed, falling back to keyword analysis");
        return analyzeSentimentKeyword(content);
      }

      return await response.json();
    } catch (error) {
      console.warn("AI sentiment API error:", error);
      return analyzeSentimentKeyword(content);
    }
  }

  return analyzeSentimentKeyword(content);
}

/**
 * Keyword-based sentiment analysis (works offline)
 */
export function analyzeSentimentKeyword(content: string): SentimentAnalysis {
  const lowerContent = content.toLowerCase();
  const words = lowerContent.split(/\s+/);

  const scores: Record<string, number> = {
    joy: 0,
    sadness: 0,
    anger: 0,
    fear: 0,
    surprise: 0,
    love: 0,
  };

  let totalEmotionalWords = 0;

  for (const word of words) {
    for (const [emotion, keywords] of Object.entries(SENTIMENT_KEYWORDS)) {
      for (const keyword of keywords) {
        if (word.includes(keyword)) {
          // Check for negation
          const wordIndex = words.indexOf(word);
          let hasNegation = false;
          for (let i = Math.max(0, wordIndex - 3); i < wordIndex; i++) {
            if (NEGATION_WORDS.includes(words[i])) {
              hasNegation = true;
              break;
            }
          }

          // Check for intensifiers
          let intensity = 1;
          for (let i = Math.max(0, wordIndex - 2); i < wordIndex; i++) {
            if (INTENSIFIERS.includes(words[i])) {
              intensity = 1.5;
              break;
            }
          }

          if (hasNegation) {
            // Reverse sentiment
            for (const otherEmotion of Object.keys(scores)) {
              if (otherEmotion !== emotion) {
                scores[otherEmotion] += 0.5 * intensity;
              }
            }
          } else {
            scores[emotion] += intensity;
            totalEmotionalWords++;
          }

          break;
        }
      }
    }
  }

  // Determine dominant emotion
  const sortedEmotions = Object.entries(scores).sort(([, a], [, b]) => b - a);
  const dominantEmotion = (sortedEmotions[0]?.[0] || "surprise") as keyof typeof scores;
  const dominantScore = sortedEmotions[0]?.[1] || 0;

  // Calculate confidence (0-100)
  const confidence = Math.min(100, (totalEmotionalWords / Math.max(words.length, 1)) * 100 * 2);

  // Calculate intensity (0-100) based on concentration of emotional words
  const intensity = Math.min(100, dominantScore * 15);

  // Detect nuance
  let nuance: string | undefined;
  if (content.includes("?") && dominantEmotion === "surprise") {
    nuance = "questioning";
  } else if (content === content.toUpperCase() && content.length > 5) {
    nuance = "emphatic";
  } else if (content.endsWith("...")) {
    nuance = "trailing";
  }

  return {
    emotion: dominantEmotion as keyof typeof SENTIMENT_KEYWORDS,
    confidence: Math.round(confidence),
    intensity: Math.round(intensity),
    nuance,
  };
}

/**
 * Batch sentiment analysis for multiple messages
 */
export async function batchAnalyzeSentiment(
  messages: string[],
  useAI: boolean = false
): Promise<SentimentAnalysis[]> {
  if (useAI) {
    try {
      const response = await fetch("/api/analyze/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages, type: "sentiment" }),
      });

      if (!response.ok) {
        console.warn("Batch sentiment API failed, falling back to local analysis");
        return messages.map((msg) => analyzeSentimentKeyword(msg));
      }

      return await response.json();
    } catch (error) {
      console.warn("Batch sentiment API error:", error);
      return messages.map((msg) => analyzeSentimentKeyword(msg));
    }
  }

  return messages.map((msg) => analyzeSentimentKeyword(msg));
}
