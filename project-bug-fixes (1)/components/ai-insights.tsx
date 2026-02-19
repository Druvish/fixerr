"use client";

import { useState, useEffect } from "react";
import { AlertCircle, Zap, TrendingUp, Eye, Shield, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { ChatMessage } from "@/lib/whatsapp-parser";
import { summarizeConversation, summarizeAllUsers } from "@/lib/ai-summarization";
import { analyzeUserAnomalies } from "@/lib/ai-anomaly";
import { detectTrends, detectCommunityEvents } from "@/lib/ai-trends";

interface AIInsightsProps {
  messages: ChatMessage[];
}

export function AIInsights({ messages }: AIInsightsProps) {
  const [activeTab, setActiveTab] = useState<
    "summary" | "users" | "anomalies" | "trends" | "events"
  >("summary");
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Lazy load and process data
  useEffect(() => {
    if (!messages || messages.length === 0) {
      setIsLoading(false);
      return;
    }

    try {
      const conversationSummary = summarizeConversation(messages);
      const userSummaries = summarizeAllUsers(messages);
      const trends = detectTrends(messages);
      const communityEvents = detectCommunityEvents(messages);

      // Analyze top users for anomalies
      const userAnomalies = userSummaries
        .map((user) => analyzeUserAnomalies(messages, user.userName))
        .filter((a) => a.overallAnomalyScore > 20)
        .sort((a, b) => b.overallAnomalyScore - a.overallAnomalyScore);

      setData({
        conversationSummary,
        userSummaries,
        trends,
        communityEvents,
        userAnomalies,
      });
    } catch (error) {
      console.error("Error processing AI insights:", error);
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [messages]);

  if (!messages || messages.length === 0) {
    return null;
  }

  if (isLoading) {
    return (
      <Card className="mt-6">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-primary" />
            <CardTitle>AI Insights</CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Loading insights...</p>
        </CardContent>
      </Card>
    );
  }

  if (!data) {
    return null;
  }

  const { conversationSummary, userSummaries, trends, communityEvents, userAnomalies } = data;

  const getSeverityColor = (score: number) => {
    if (score < 25) return "text-green-600";
    if (score < 50) return "text-yellow-600";
    if (score < 75) return "text-orange-600";
    return "text-red-600";
  };

  const getRoleColor = (role: string) => {
    const colors: Record<string, string> = {
      leader: "bg-purple-100 text-purple-800",
      active_participant: "bg-blue-100 text-blue-800",
      occasional: "bg-gray-100 text-gray-800",
      passive: "bg-gray-100 text-gray-800",
      silent: "bg-slate-100 text-slate-800",
    };
    return colors[role] || colors.passive;
  };

  return (
    <Card className="mt-6">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-primary" />
          <CardTitle>AI Insights</CardTitle>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2">
            {[
              { id: "summary", label: "Summary", icon: Eye },
              { id: "users", label: "Users", icon: Shield },
              { id: "anomalies", label: "Anomalies", icon: AlertTriangle },
              { id: "trends", label: "Trends", icon: TrendingUp },
              { id: "events", label: "Events", icon: AlertCircle },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id as any)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  activeTab === id
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-muted-foreground hover:bg-secondary/80"
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Summary Tab */}
          {activeTab === "summary" && (
            <div className="space-y-4">
              <div className="bg-secondary/50 p-4 rounded-lg">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {conversationSummary.overall}
                </p>
              </div>

              <div>
                <h4 className="font-semibold text-sm mb-3">Key Topics</h4>
                <div className="space-y-2">
                  {conversationSummary.keyTopics.map((topic, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg"
                    >
                      <div>
                        <p className="font-medium text-sm capitalize">
                          {topic.topic.replace(/_/g, " ")}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {topic.messageCount} messages
                        </p>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {topic.sentiment}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>

              {conversationSummary.importantDecisions.length > 0 && (
                <div>
                  <h4 className="font-semibold text-sm mb-3">Important Decisions</h4>
                  <ul className="space-y-2">
                    {conversationSummary.importantDecisions.slice(0, 5).map((decision, i) => (
                      <li key={i} className="text-sm flex gap-2">
                        <span className="text-primary">•</span>
                        <span className="text-muted-foreground">{decision}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Users Tab */}
          {activeTab === "users" && (
            <div className="space-y-3">
              {userSummaries.slice(0, 5).map((user) => (
                <div key={user.userName} className="p-3 bg-secondary/30 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-sm">{user.userName}</p>
                      <Badge className={`${getRoleColor(user.role)} mt-1 text-xs`}>
                        {user.role.replace(/_/g, " ")}
                      </Badge>
                    </div>
                    <Badge variant="outline" className="capitalize">
                      {user.sentimentTrend}
                    </Badge>
                  </div>
                  {user.mainTopics.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Topics: {user.mainTopics.join(", ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Anomalies Tab */}
          {activeTab === "anomalies" && (
            <div className="space-y-3">
              {userAnomalies.length > 0 ? (
                userAnomalies.map((anomaly) => (
                  <div
                    key={anomaly.userName}
                    className="p-3 bg-secondary/30 rounded-lg border border-yellow-200/50"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-medium text-sm">{anomaly.userName}</p>
                      <div className="flex items-center gap-2">
                        <div
                          className={`px-2 py-1 rounded text-xs font-medium ${getSeverityColor(
                            anomaly.overallAnomalyScore
                          )}`}
                        >
                          {anomaly.riskLevel.toUpperCase()}
                        </div>
                        <span className={`text-sm font-medium ${getSeverityColor(anomaly.overallAnomalyScore)}`}>
                          {anomaly.overallAnomalyScore}%
                        </span>
                      </div>
                    </div>
                    {anomaly.anomalies.length > 0 && (
                      <ul className="space-y-1 ml-4">
                        {anomaly.anomalies.slice(0, 2).map((anom, i) => (
                          <li key={i} className="text-xs text-muted-foreground">
                            • {anom.description}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  No significant anomalies detected
                </p>
              )}
            </div>
          )}

          {/* Trends Tab */}
          {activeTab === "trends" && (
            <div className="space-y-3">
              {trends.slice(0, 5).map((trend) => (
                <div key={trend.id} className="p-3 bg-secondary/30 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm capitalize">
                      {trend.topic.replace(/_/g, " ")}
                    </p>
                    <Badge variant="outline" className="text-xs">
                      {trend.trajectory}
                    </Badge>
                  </div>
                  <div className="space-y-1 text-xs text-muted-foreground">
                    <p>Mentions: {trend.frequency}</p>
                    <p>Related users: {trend.relatedUsers.length}</p>
                    {trend.keyPhrases.length > 0 && (
                      <p>Key phrases: {trend.keyPhrases.slice(0, 2).join(", ")}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Events Tab */}
          {activeTab === "events" && (
            <div className="space-y-3">
              {communityEvents.slice(0, 5).map((event, i) => (
                <div key={i} className="p-3 bg-secondary/30 rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-medium text-sm">{event.date}</p>
                    <Badge variant="outline" className="text-xs capitalize">
                      {event.eventType}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{event.description}</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Participants: {event.participantCount}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
