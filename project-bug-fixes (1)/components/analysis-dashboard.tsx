"use client";

import {
  MessageSquare,
  Users,
  Type,
  Image,
  Link2,
  Clock,
  ArrowLeft,
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/stat-card";
import { HealthGauge } from "@/components/health-gauge";
import { MetricBar } from "@/components/metric-bar";
import { AIInsights } from "@/components/ai-insights";
import type { AnalysisResult, ChatMessage } from "@/lib/whatsapp-parser";

interface AnalysisDashboardProps {
  result: AnalysisResult;
  fileName: string;
  messages?: ChatMessage[];
  onReset: () => void;
}

const CHART_COLORS = [
  "oklch(0.72 0.19 155)",
  "oklch(0.65 0.18 250)",
  "oklch(0.75 0.15 55)",
  "oklch(0.60 0.20 330)",
  "oklch(0.70 0.15 30)",
  "oklch(0.65 0.16 180)",
  "oklch(0.72 0.14 290)",
  "oklch(0.68 0.17 120)",
];

const EMOTION_COLORS: Record<string, string> = {
  joy: "oklch(0.75 0.15 85)",
  anger: "oklch(0.58 0.22 27)",
  sadness: "oklch(0.65 0.18 250)",
  fear: "oklch(0.60 0.20 330)",
  surprise: "oklch(0.75 0.15 55)",
  love: "oklch(0.65 0.20 350)",
  neutral: "oklch(0.55 0.02 260)",
};

function formatHour(hour: number): string {
  if (hour === 0) return "12 AM";
  if (hour === 12) return "12 PM";
  return hour < 12 ? `${hour} AM` : `${hour - 12} PM`;
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover px-3 py-2 shadow-lg">
      <p className="text-xs text-muted-foreground">{label}</p>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      {payload.map((entry: any, index: number) => (
        <p key={index} className="text-sm font-medium" style={{ color: entry.color }}>
          {entry.name}: {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
        </p>
      ))}
    </div>
  );
}

export function AnalysisDashboard({ result, fileName, messages, onReset }: AnalysisDashboardProps) {
  const {
    totalMessages,
    totalParticipants,
    totalWords,
    totalMedia,
    totalLinks,
    dateRange,
    userStats,
    hourlyActivity,
    dailyActivity,
    topEmojis,
    overallEmotions,
    healthScore,
    toxicityLevel,
    spamLevel,
    engagementScore,
    responseRate,
  } = result;

  const emotionData = Object.entries(overallEmotions)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({
      emotion: key.charAt(0).toUpperCase() + key.slice(1),
      value,
      fill: EMOTION_COLORS[key] || CHART_COLORS[0],
    }));

  const radarData = Object.entries(overallEmotions).map(([key, value]) => ({
    subject: key.charAt(0).toUpperCase() + key.slice(1),
    value,
    fullMark: 100,
  }));

  const userMessageData = userStats.slice(0, 10).map((u, i) => ({
    name: u.name.length > 12 ? u.name.substring(0, 12) + "..." : u.name,
    messages: u.messageCount,
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));

  const dateRangeStr = `${dateRange.start.toLocaleDateString()} - ${dateRange.end.toLocaleDateString()}`;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={onReset}
              className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              aria-label="Go back to upload"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">New Analysis</span>
            </button>
            <div className="h-5 w-px bg-border" />
            <div>
              <h1 className="text-sm font-semibold text-foreground">
                WhatsApp Analyzer
              </h1>
              <p className="text-xs text-muted-foreground">{fileName}</p>
            </div>
          </div>
          <Badge variant="secondary" className="text-xs font-mono">
            {dateRangeStr}
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
        {/* Top Stats */}
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
          <StatCard
            title="Messages"
            value={totalMessages}
            icon={MessageSquare}
          />
          <StatCard
            title="Participants"
            value={totalParticipants}
            icon={Users}
          />
          <StatCard
            title="Words"
            value={totalWords}
            icon={Type}
          />
          <StatCard
            title="Media"
            value={totalMedia}
            icon={Image}
          />
          <StatCard
            title="Links"
            value={totalLinks}
            icon={Link2}
          />
        </div>

        {/* Health Score Section */}
        <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Card className="border-border bg-card lg:col-span-1">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Group Health Score
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4 pt-2">
              <HealthGauge score={healthScore} label="Overall Health" />
              <div className="w-full flex flex-col gap-3">
                <MetricBar
                  label="Engagement"
                  value={engagementScore}
                  color="oklch(0.72 0.19 155)"
                />
                <MetricBar
                  label="Response Rate"
                  value={responseRate}
                  color="oklch(0.65 0.18 250)"
                />
                <MetricBar
                  label="Toxicity"
                  value={toxicityLevel}
                  color="oklch(0.58 0.22 27)"
                />
                <MetricBar
                  label="Spam Level"
                  value={spamLevel}
                  color="oklch(0.75 0.15 55)"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="border-border bg-card lg:col-span-2">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                Daily Activity
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyActivity}>
                    <defs>
                      <linearGradient id="colorActivity" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="oklch(0.72 0.19 155)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="oklch(0.72 0.19 155)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      tickFormatter={formatDate}
                      tick={{ fill: "oklch(0.65 0 0)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: "oklch(0.65 0 0)", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="count"
                      name="Messages"
                      stroke="oklch(0.72 0.19 155)"
                      strokeWidth={2}
                      fill="url(#colorActivity)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs Section */}
        <Tabs defaultValue="activity" className="mt-6">
          <TabsList className="bg-secondary">
            <TabsTrigger value="activity">Activity</TabsTrigger>
            <TabsTrigger value="emotions">Emotions</TabsTrigger>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="safety">Safety</TabsTrigger>
          </TabsList>

          {/* Activity Tab */}
          <TabsContent value="activity" className="mt-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Hourly Activity */}
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    <Clock className="h-4 w-4" />
                    Hourly Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={hourlyActivity}>
                        <XAxis
                          dataKey="hour"
                          tickFormatter={formatHour}
                          tick={{ fill: "oklch(0.65 0 0)", fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          interval={2}
                        />
                        <YAxis
                          tick={{ fill: "oklch(0.65 0 0)", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar
                          dataKey="count"
                          name="Messages"
                          fill="oklch(0.65 0.18 250)"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Top Contributors */}
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    <Users className="h-4 w-4" />
                    Top Contributors
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={userMessageData} layout="vertical">
                        <XAxis
                          type="number"
                          tick={{ fill: "oklch(0.65 0 0)", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                        />
                        <YAxis
                          type="category"
                          dataKey="name"
                          tick={{ fill: "oklch(0.65 0 0)", fontSize: 11 }}
                          axisLine={false}
                          tickLine={false}
                          width={100}
                        />
                        <Tooltip content={<CustomTooltip />} />
                        <Bar dataKey="messages" name="Messages" radius={[0, 4, 4, 0]}>
                          {userMessageData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Top Emojis */}
              {topEmojis.length > 0 && (
                <Card className="border-border bg-card lg:col-span-2">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                      Most Used Emojis
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-4">
                      {topEmojis.map((item, i) => (
                        <div
                          key={i}
                          className="flex items-center gap-2 rounded-lg bg-secondary px-4 py-2"
                        >
                          <span className="text-2xl">{item.emoji}</span>
                          <span className="text-sm font-mono text-muted-foreground">
                            {item.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          {/* Emotions Tab */}
          <TabsContent value="emotions" className="mt-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Emotion Distribution Pie */}
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    Emotion Distribution
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={emotionData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={100}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          {emotionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.fill} />
                          ))}
                        </Pie>
                        <Tooltip content={<CustomTooltip />} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-2 flex flex-wrap justify-center gap-3">
                    {emotionData.map((item, i) => (
                      <div key={i} className="flex items-center gap-1.5">
                        <div
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: item.fill }}
                        />
                        <span className="text-xs text-muted-foreground">
                          {item.emotion} ({item.value}%)
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Emotion Radar */}
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    Emotion Radar
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="h-72">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={radarData}>
                        <PolarGrid stroke="oklch(0.27 0.008 260)" />
                        <PolarAngleAxis
                          dataKey="subject"
                          tick={{ fill: "oklch(0.65 0 0)", fontSize: 11 }}
                        />
                        <PolarRadiusAxis
                          tick={{ fill: "oklch(0.65 0 0)", fontSize: 9 }}
                          axisLine={false}
                        />
                        <Radar
                          name="Emotion"
                          dataKey="value"
                          stroke="oklch(0.72 0.19 155)"
                          fill="oklch(0.72 0.19 155)"
                          fillOpacity={0.2}
                          strokeWidth={2}
                        />
                        <Tooltip content={<CustomTooltip />} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Per-user emotions */}
              <Card className="border-border bg-card lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    Emotions by Member
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col gap-4">
                    {userStats.slice(0, 8).map((user, i) => {
                      const topEmotion = Object.entries(user.emotionScores)
                        .filter(([key]) => key !== "neutral")
                        .sort(([, a], [, b]) => b - a)[0];

                      return (
                        <div key={i} className="flex items-center gap-4">
                          <div className="w-28 shrink-0 truncate text-sm text-foreground">
                            {user.name}
                          </div>
                          <div className="flex flex-1 gap-0.5 h-5 rounded-md overflow-hidden">
                            {Object.entries(user.emotionScores)
                              .filter(([, val]) => val > 0)
                              .map(([emotion, val], j) => (
                                <div
                                  key={j}
                                  className="h-full transition-all duration-500"
                                  style={{
                                    width: `${val}%`,
                                    backgroundColor: EMOTION_COLORS[emotion] || CHART_COLORS[0],
                                    minWidth: val > 0 ? "2px" : "0",
                                  }}
                                  title={`${emotion}: ${val}%`}
                                />
                              ))}
                          </div>
                          {topEmotion && (
                            <Badge variant="outline" className="shrink-0 text-xs">
                              {topEmotion[0]}
                            </Badge>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members" className="mt-4">
            <Card className="border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Member Statistics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="pb-3 text-left font-medium text-muted-foreground">Member</th>
                        <th className="pb-3 text-right font-medium text-muted-foreground">Messages</th>
                        <th className="pb-3 text-right font-medium text-muted-foreground hidden sm:table-cell">Words</th>
                        <th className="pb-3 text-right font-medium text-muted-foreground hidden md:table-cell">Avg Length</th>
                        <th className="pb-3 text-right font-medium text-muted-foreground hidden md:table-cell">Media</th>
                        <th className="pb-3 text-right font-medium text-muted-foreground hidden lg:table-cell">Links</th>
                        <th className="pb-3 text-right font-medium text-muted-foreground">Share</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userStats.map((user, i) => (
                        <tr
                          key={i}
                          className="border-b border-border/50 last:border-0"
                        >
                          <td className="py-3 text-foreground font-medium">
                            <div className="flex items-center gap-2">
                              <div
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                              />
                              <span className="truncate max-w-32">{user.name}</span>
                            </div>
                          </td>
                          <td className="py-3 text-right font-mono text-foreground">
                            {user.messageCount.toLocaleString()}
                          </td>
                          <td className="py-3 text-right font-mono text-muted-foreground hidden sm:table-cell">
                            {user.wordCount.toLocaleString()}
                          </td>
                          <td className="py-3 text-right font-mono text-muted-foreground hidden md:table-cell">
                            {user.avgMessageLength} words
                          </td>
                          <td className="py-3 text-right font-mono text-muted-foreground hidden md:table-cell">
                            {user.mediaCount}
                          </td>
                          <td className="py-3 text-right font-mono text-muted-foreground hidden lg:table-cell">
                            {user.linkCount}
                          </td>
                          <td className="py-3 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <div className="h-1.5 w-16 overflow-hidden rounded-full bg-secondary hidden sm:block">
                                <div
                                  className="h-full rounded-full"
                                  style={{
                                    width: `${(user.messageCount / totalMessages) * 100}%`,
                                    backgroundColor: CHART_COLORS[i % CHART_COLORS.length],
                                  }}
                                />
                              </div>
                              <span className="font-mono text-xs text-muted-foreground">
                                {((user.messageCount / totalMessages) * 100).toFixed(1)}%
                              </span>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Safety Tab */}
          <TabsContent value="safety" className="mt-4">
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Toxicity Overview */}
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    Toxicity Analysis
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center gap-6">
                    <HealthGauge
                      score={Math.max(0, 100 - toxicityLevel)}
                      label="Safety Score"
                    />
                    <div className="w-full flex flex-col gap-3">
                      {userStats.slice(0, 8).map((user, i) => (
                        <MetricBar
                          key={i}
                          label={user.name.length > 15 ? user.name.substring(0, 15) + "..." : user.name}
                          value={user.toxicityScore}
                          color={
                            user.toxicityScore > 50
                              ? "oklch(0.58 0.22 27)"
                              : user.toxicityScore > 20
                              ? "oklch(0.75 0.15 55)"
                              : "oklch(0.72 0.19 155)"
                          }
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Spam Overview */}
              <Card className="border-border bg-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    Spam Detection
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center gap-6">
                    <HealthGauge
                      score={Math.max(0, 100 - spamLevel)}
                      label="Spam-Free Score"
                    />
                    <div className="w-full flex flex-col gap-3">
                      {userStats.slice(0, 8).map((user, i) => (
                        <MetricBar
                          key={i}
                          label={user.name.length > 15 ? user.name.substring(0, 15) + "..." : user.name}
                          value={user.spamScore}
                          color={
                            user.spamScore > 50
                              ? "oklch(0.58 0.22 27)"
                              : user.spamScore > 20
                              ? "oklch(0.75 0.15 55)"
                              : "oklch(0.72 0.19 155)"
                          }
                        />
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Safety Summary */}
              <Card className="border-border bg-card lg:col-span-2">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                    Safety Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-lg bg-secondary p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">
                        Overall Toxicity
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono text-foreground">
                        {toxicityLevel}%
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {toxicityLevel < 10
                          ? "Very clean group"
                          : toxicityLevel < 30
                          ? "Mostly clean"
                          : toxicityLevel < 60
                          ? "Some concerns"
                          : "Needs moderation"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-secondary p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">
                        Spam Level
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono text-foreground">
                        {spamLevel}%
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {spamLevel < 10
                          ? "Spam-free"
                          : spamLevel < 30
                          ? "Low spam"
                          : spamLevel < 60
                          ? "Moderate spam"
                          : "High spam content"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-secondary p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">
                        Engagement
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono text-foreground">
                        {engagementScore}%
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {engagementScore > 70
                          ? "Well balanced"
                          : engagementScore > 40
                          ? "Somewhat uneven"
                          : "Dominated by few"}
                      </p>
                    </div>
                    <div className="rounded-lg bg-secondary p-4">
                      <p className="text-xs text-muted-foreground uppercase tracking-wider">
                        Response Rate
                      </p>
                      <p className="mt-1 text-2xl font-bold font-mono text-foreground">
                        {responseRate}%
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {responseRate > 60
                          ? "Very active"
                          : responseRate > 30
                          ? "Moderately active"
                          : "Low activity"}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>

        {/* AI Insights Section */}
        {messages && messages.length > 0 && <AIInsights messages={messages} />}
      </main>
    </div>
  );
}
