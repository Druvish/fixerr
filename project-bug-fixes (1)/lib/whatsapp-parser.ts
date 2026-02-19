export interface ChatMessage {
  timestamp: Date;
  sender: string;
  content: string;
  isSystemMessage: boolean;
}

export interface UserStats {
  name: string;
  messageCount: number;
  wordCount: number;
  mediaCount: number;
  linkCount: number;
  avgMessageLength: number;
  emojiCount: number;
  emotionScores: EmotionScores;
  toxicityScore: number;
  spamScore: number;
}

export interface EmotionScores {
  joy: number;
  anger: number;
  sadness: number;
  fear: number;
  surprise: number;
  love: number;
  neutral: number;
}

export interface HourlyActivity {
  hour: number;
  count: number;
}

export interface DailyActivity {
  date: string;
  count: number;
}

export interface AnalysisResult {
  totalMessages: number;
  totalParticipants: number;
  totalWords: number;
  totalMedia: number;
  totalLinks: number;
  dateRange: { start: Date; end: Date };
  userStats: UserStats[];
  hourlyActivity: HourlyActivity[];
  dailyActivity: DailyActivity[];
  topEmojis: { emoji: string; count: number }[];
  overallEmotions: EmotionScores;
  healthScore: number;
  toxicityLevel: number;
  spamLevel: number;
  engagementScore: number;
  responseRate: number;
}

// WhatsApp chat export formats (enhanced for better global support):
// [DD/MM/YYYY, HH:MM:SS] Sender: Message
// DD/MM/YYYY, HH:MM - Sender: Message
// [MM/DD/YY, HH:MM:SS AM/PM] Sender: Message
// MM/DD/YY, HH:MM AM/PM - Sender: Message
// [DD.MM.YYYY, HH:MM:SS] Sender: Message (European format with dots)
// DD.MM.YYYY, HH:MM - Sender: Message
// YYYY-MM-DD, HH:MM:SS - Sender: Message (ISO format)

const MESSAGE_PATTERNS = [
  // [DD/MM/YYYY, HH:MM:SS] Sender: Message or [DD/MM/YYYY, HH:MM] Sender: Message
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]\s*([^:]+?):\s*(.*)/,
  // DD/MM/YYYY, HH:MM - Sender: Message or DD/MM/YYYY, HH:MM:SS - Sender: Message
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*-\s*([^:]+?):\s*(.*)/,
  // [DD.MM.YYYY, HH:MM:SS] Sender: Message (European format)
  /^\[(\d{1,2}\.\d{1,2}\.\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]\s*([^:]+?):\s*(.*)/,
  // DD.MM.YYYY, HH:MM - Sender: Message (European format)
  /^(\d{1,2}\.\d{1,2}\.\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*-\s*([^:]+?):\s*(.*)/,
  // YYYY-MM-DD, HH:MM:SS - Sender: Message (ISO format)
  /^(\d{4}-\d{2}-\d{2}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*-\s*([^:]+?):\s*(.*)/,
  // System messages with brackets
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]\s*(.*)/,
  // System messages without brackets
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*-\s*(.*)/,
];

const SYSTEM_KEYWORDS = [
  "added", "removed", "left", "changed", "created group",
  "joined using", "security code changed", "messages and calls are end-to-end encrypted",
  "changed the subject", "changed this group", "changed the group",
  "you were added", "you joined"
];

function parseDate(dateStr: string, timeStr: string): Date {
  const cleanTime = timeStr.trim();
  
  let day: number, month: number, year: number;

  // Handle ISO format (YYYY-MM-DD)
  const isoMatch = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    year = parseInt(isoMatch[1]);
    month = parseInt(isoMatch[2]) - 1;
    day = parseInt(isoMatch[3]);
  } else {
    // Handle slash or dot separated formats
    const separator = dateStr.includes(".") ? "." : "/";
    const parts = dateStr.split(separator);

    if (parts.length === 3) {
      const p0 = parseInt(parts[0]);
      const p1 = parseInt(parts[1]);
      year = parseInt(parts[2]);

      // Heuristic: if first number > 12, it's DD/MM/YYYY or DD.MM.YYYY
      if (p0 > 12) {
        day = p0;
        month = p1 - 1;
      } else if (p1 > 12) {
        // MM/DD/YYYY or MM.DD.YYYY
        month = p0 - 1;
        day = p1;
      } else {
        // Default to DD/MM/YYYY (most common globally)
        day = p0;
        month = p1 - 1;
      }

      if (year < 100) year += 2000;
    } else {
      return new Date();
    }
  }

  // Parse time with better error handling
  let hours = 0, minutes = 0, seconds = 0;
  const timeMatch = cleanTime.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([APap][Mm])?/);
  if (timeMatch) {
    hours = parseInt(timeMatch[1]);
    minutes = parseInt(timeMatch[2]);
    seconds = timeMatch[3] ? parseInt(timeMatch[3]) : 0;
    if (timeMatch[4]) {
      const ampm = timeMatch[4].toUpperCase();
      if (ampm === "PM" && hours !== 12) hours += 12;
      if (ampm === "AM" && hours === 12) hours = 0;
    }
  }

  // Validate date values
  if (month < 0 || month > 11 || day < 1 || day > 31) {
    return new Date();
  }

  return new Date(year, month, day, hours, minutes, seconds);
}

function isSystemMessage(content: string): boolean {
  const lower = content.toLowerCase();
  return SYSTEM_KEYWORDS.some(keyword => lower.includes(keyword));
}

export function parseWhatsAppChat(text: string): ChatMessage[] {
  const lines = text.split("\n");
  const messages: ChatMessage[] = [];
  let currentMessage: ChatMessage | null = null;

  for (const line of lines) {
    if (!line.trim()) continue;

    let matched = false;

    // Try user message patterns first (indices 0-4)
    for (let i = 0; i < 5; i++) {
      const match = line.match(MESSAGE_PATTERNS[i]);
      if (match) {
        if (currentMessage) messages.push(currentMessage);
        const timestamp = parseDate(match[1], match[2]);
        const sender = match[3].trim();
        const content = match[4] ? match[4].trim() : "";
        currentMessage = {
          timestamp,
          sender,
          content,
          isSystemMessage: false,
        };
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Try system message patterns (indices 5+)
      for (let i = 5; i < MESSAGE_PATTERNS.length; i++) {
        const match = line.match(MESSAGE_PATTERNS[i]);
        if (match) {
          if (currentMessage) messages.push(currentMessage);
          const timestamp = parseDate(match[1], match[2]);
          const content = match[3] ? match[3].trim() : "";
          const isSys = isSystemMessage(content);
          
          if (isSys) {
            currentMessage = {
              timestamp,
              sender: "System",
              content,
              isSystemMessage: true,
            };
          } else {
            // Might be a user message with colon in the pattern
            const colonIdx = content.indexOf(":");
            if (colonIdx > 0 && colonIdx < content.length - 1) {
              const potentialSender = content.substring(0, colonIdx).trim();
              // Validate sender name (shouldn't be too long, shouldn't contain line breaks)
              if (potentialSender.length > 0 && potentialSender.length < 100 && !potentialSender.includes("\n")) {
                currentMessage = {
                  timestamp,
                  sender: potentialSender,
                  content: content.substring(colonIdx + 1).trim(),
                  isSystemMessage: false,
                };
              } else {
                currentMessage = {
                  timestamp,
                  sender: "System",
                  content,
                  isSystemMessage: true,
                };
              }
            } else {
              currentMessage = {
                timestamp,
                sender: "System",
                content,
                isSystemMessage: true,
              };
            }
          }
          matched = true;
          break;
        }
      }
    }

    if (!matched && currentMessage) {
      // Continuation of previous message (multi-line support)
      // Only append if it doesn't look like a new message start
      if (!line.match(/^\[?\d{1,2}[\/\.\-]/) && currentMessage.content.length < 10000) {
        currentMessage.content += "\n" + line;
      }
    }
  }

  if (currentMessage) messages.push(currentMessage);

  // Filter out system messages and deduplicate/validate
  return messages.filter(m => !m.isSystemMessage && m.sender.trim().length > 0 && m.content.trim().length > 0);
}
