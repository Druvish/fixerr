import type { AnalysisResult, ChatMessage } from "./whatsapp-parser";
import type { AIAnalysisResult } from "./extended-types";
import { summarizeConversation, summarizeAllUsers } from "./ai-summarization";
import { detectTrends, detectCommunityEvents } from "./ai-trends";
import { analyzeUserAnomalies } from "./ai-anomaly";

/**
 * Generate a JSON report with complete analysis
 */
export function generateJSONReport(
  result: AnalysisResult,
  messages: ChatMessage[],
  fileName: string
): string {
  const conversationSummary = summarizeConversation(messages);
  const userSummaries = summarizeAllUsers(messages);
  const trends = detectTrends(messages);
  const events = detectCommunityEvents(messages);
  const anomalies = userSummaries
    .map((user) => analyzeUserAnomalies(messages, user.userName))
    .filter((a) => a.overallAnomalyScore > 20);

  const report = {
    metadata: {
      fileName,
      generatedAt: new Date().toISOString(),
      totalMessages: result.totalMessages,
      totalParticipants: result.totalParticipants,
      dateRange: {
        start: result.dateRange.start.toISOString(),
        end: result.dateRange.end.toISOString(),
      },
    },
    summary: {
      conversationSummary,
      userSummaries,
      trends: trends.slice(0, 10),
      events: events.slice(0, 10),
      anomalies,
    },
    analytics: result,
  };

  return JSON.stringify(report, null, 2);
}

/**
 * Generate a CSV report with user statistics
 */
export function generateCSVReport(result: AnalysisResult): string {
  let csv =
    "User,Messages,Words,Media,Links,Avg Length,Emojis,Toxicity,Spam Score,Joy,Anger,Sadness,Fear,Surprise,Love\n";

  for (const user of result.userStats) {
    csv += `"${user.name.replace(/"/g, '""')}",`;
    csv += `${user.messageCount},`;
    csv += `${user.wordCount},`;
    csv += `${user.mediaCount},`;
    csv += `${user.linkCount},`;
    csv += `${user.avgMessageLength},`;
    csv += `${user.emojiCount},`;
    csv += `${user.toxicityScore},`;
    csv += `${user.spamScore},`;
    csv += `${user.emotionScores.joy},`;
    csv += `${user.emotionScores.anger},`;
    csv += `${user.emotionScores.sadness},`;
    csv += `${user.emotionScores.fear},`;
    csv += `${user.emotionScores.surprise},`;
    csv += `${user.emotionScores.love}\n`;
  }

  return csv;
}

/**
 * Generate an HTML report for viewing in browser
 */
export function generateHTMLReport(
  result: AnalysisResult,
  messages: ChatMessage[],
  fileName: string
): string {
  const conversationSummary = summarizeConversation(messages);
  const userSummaries = summarizeAllUsers(messages);
  const trends = detectTrends(messages);
  const events = detectCommunityEvents(messages);

  const dateRange = `${result.dateRange.start.toLocaleDateString()} - ${result.dateRange.end.toLocaleDateString()}`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WhatsApp Group Analysis Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: #f8f9fa;
      padding: 20px;
      color: #333;
    }
    .container {
      max-width: 1200px;
      margin: 0 auto;
      background: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    h1 { color: #2d3748; margin-bottom: 10px; }
    h2 { color: #4a5568; margin-top: 30px; margin-bottom: 20px; border-bottom: 2px solid #3b82f6; padding-bottom: 10px; }
    h3 { color: #718096; margin-top: 20px; margin-bottom: 15px; }
    .stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
      gap: 20px;
      margin: 20px 0;
    }
    .stat-box {
      background: #f7fafc;
      padding: 20px;
      border-radius: 8px;
      border-left: 4px solid #3b82f6;
      text-align: center;
    }
    .stat-box .value { font-size: 32px; font-weight: bold; color: #3b82f6; }
    .stat-box .label { font-size: 12px; color: #718096; text-transform: uppercase; margin-top: 5px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 20px 0;
      font-size: 14px;
    }
    th, td { padding: 12px; text-align: left; border-bottom: 1px solid #e2e8f0; }
    th { background: #f7fafc; font-weight: 600; }
    tr:hover { background: #f7fafc; }
    .summary-box {
      background: #edf2f7;
      padding: 20px;
      border-radius: 8px;
      margin: 15px 0;
      line-height: 1.6;
    }
    .badge {
      display: inline-block;
      padding: 4px 12px;
      background: #3b82f6;
      color: white;
      border-radius: 20px;
      font-size: 12px;
      font-weight: 600;
      margin-right: 5px;
      margin-bottom: 5px;
    }
    .badge.positive { background: #10b981; }
    .badge.negative { background: #ef4444; }
    .badge.neutral { background: #6b7280; }
    ul { margin-left: 20px; margin-top: 10px; }
    li { margin-bottom: 8px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>WhatsApp Group Analysis Report</h1>
    <p>Analysis Date: ${new Date().toLocaleDateString()} | File: ${fileName}</p>
    
    <h2>Executive Summary</h2>
    <div class="summary-box">
      <p>${conversationSummary.overall}</p>
    </div>
    
    <div class="stats">
      <div class="stat-box">
        <div class="value">${result.totalMessages}</div>
        <div class="label">Total Messages</div>
      </div>
      <div class="stat-box">
        <div class="value">${result.totalParticipants}</div>
        <div class="label">Participants</div>
      </div>
      <div class="stat-box">
        <div class="value">${result.healthScore}</div>
        <div class="label">Health Score</div>
      </div>
      <div class="stat-box">
        <div class="value">${result.engagementScore}</div>
        <div class="label">Engagement</div>
      </div>
    </div>

    <h2>Key Topics & Trends</h2>
    ${conversationSummary.keyTopics
      .map(
        (topic) => `
      <h3>${topic.topic.replace(/_/g, " ")}</h3>
      <p>${topic.messageCount} messages | Sentiment: <span class="badge ${
          topic.sentiment === "positive"
            ? "positive"
            : topic.sentiment === "negative"
              ? "negative"
              : "neutral"
        }">${topic.sentiment}</span></p>
    `
      )
      .join("")}

    <h2>Important Decisions</h2>
    <ul>
      ${conversationSummary.importantDecisions.slice(0, 10).map((d) => `<li>${d}</li>`).join("")}
    </ul>

    <h2>Top Contributors</h2>
    <table>
      <thead>
        <tr>
          <th>User</th>
          <th>Messages</th>
          <th>Words</th>
          <th>Toxicity</th>
          <th>Spam</th>
          <th>Role</th>
        </tr>
      </thead>
      <tbody>
        ${result.userStats
          .slice(0, 10)
          .map(
            (user) =>
              `<tr>
          <td>${user.name}</td>
          <td>${user.messageCount}</td>
          <td>${user.wordCount}</td>
          <td>${user.toxicityScore}</td>
          <td>${user.spamScore}</td>
          <td>${userSummaries.find((u) => u.userName === user.name)?.role.replace(/_/g, " ") || "N/A"}</td>
        </tr>`
          )
          .join("")}
      </tbody>
    </table>

    <h2>Safety & Community Health</h2>
    <div class="stats">
      <div class="stat-box">
        <div class="value">${result.toxicityLevel}</div>
        <div class="label">Toxicity Level</div>
      </div>
      <div class="stat-box">
        <div class="value">${result.spamLevel}</div>
        <div class="label">Spam Level</div>
      </div>
      <div class="stat-box">
        <div class="value">${result.responseRate}%</div>
        <div class="label">Response Rate</div>
      </div>
    </div>

    <h2>Detected Events</h2>
    <ul>
      ${events
        .slice(0, 10)
        .map((e) => `<li><strong>${e.date}</strong>: ${e.description} (${e.participantCount} participants)</li>`)
        .join("")}
    </ul>

    <footer style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #718096;">
      <p>Generated by WhatsApp Group Analyzer | All analysis performed locally for complete privacy</p>
    </footer>
  </div>
</body>
</html>`;
}

/**
 * Download report with filename
 */
export function downloadReport(content: string, fileName: string, type: "json" | "csv" | "html") {
  const blob = new Blob([content], {
    type:
      type === "json"
        ? "application/json"
        : type === "csv"
          ? "text/csv"
          : "text/html",
  });

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${fileName.replace(/\.[^.]*$/, "")}-report.${type}`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
