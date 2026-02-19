"use client";

import { useState, useCallback, useEffect } from "react";
import { MessageSquareText } from "lucide-react";
import { FileUpload } from "@/components/file-upload";
import { AnalysisDashboard } from "@/components/analysis-dashboard";
import { parseWhatsAppChat } from "@/lib/whatsapp-parser";
import { analyzeChat } from "@/lib/chat-analyzer";
import type { AnalysisResult, ChatMessage } from "@/lib/whatsapp-parser";

const FEATURES = [
  {
    icon: MessageSquareText,
    title: "Activity Insights",
    description: "Track message frequency, peak hours, and daily patterns.",
  },
  {
    icon: MessageSquareText,
    title: "Emotion Analysis",
    description: "Understand emotional tones with advanced NLP.",
  },
  {
    icon: MessageSquareText,
    title: "Toxicity Detection",
    description: "Identify harmful content and toxic behavior patterns.",
  },
  {
    icon: MessageSquareText,
    title: "Spam Scanning",
    description: "Detect spam messages and suspicious content.",
  },
  {
    icon: MessageSquareText,
    title: "Health Score",
    description: "Get a comprehensive group health score.",
  },
  {
    icon: MessageSquareText,
    title: "Member Stats",
    description: "Detailed per-member breakdown and engagement.",
  },
];

export default function HomePage() {
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [fileName, setFileName] = useState<string>("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  const handleFileLoaded = useCallback(
    (content: string, name: string) => {
      setIsLoading(true);
      setFileName(name);
      setError(null);
      setProgress(0);

      // Use requestAnimationFrame to allow UI update before heavy processing
      requestAnimationFrame(() => {
        try {
          setProgress(30);
          const parsedMessages = parseWhatsAppChat(content);
          
          if (!parsedMessages || parsedMessages.length === 0) {
            setError("Failed to parse chat file. Please check the format.");
            setAnalysisResult(null);
            setMessages([]);
            setIsLoading(false);
            return;
          }

          setProgress(70);
          const result = analyzeChat(parsedMessages);
          
          setProgress(100);
          setAnalysisResult(result);
          setMessages(parsedMessages);
          setIsLoading(false);
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : "An error occurred";
          console.error("[v0] Processing error:", err);
          setError(errorMsg);
          setAnalysisResult(null);
          setIsLoading(false);
        }
      });
    },
    []
  );

  const handleReset = useCallback(() => {
    setAnalysisResult(null);
    setMessages([]);
    setFileName("");
    setError(null);
    setProgress(0);
  }, []);

  if (analysisResult) {
    return (
      <AnalysisDashboard
        result={analysisResult}
        fileName={fileName}
        messages={messages}
        onReset={handleReset}
      />
    );
  }

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#1a1a2e", color: "#f0f0f0" }}>
      {/* Navigation */}
      <nav style={{ borderBottom: "1px solid #333", padding: "1rem", backgroundColor: "#1a1a2e" }}>
        <div style={{ maxWidth: "80rem", margin: "0 auto", display: "flex", justifyContent: "space-between", alignItems: "center", paddingLeft: "1rem", paddingRight: "1rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <MessageSquareText style={{ width: "1.25rem", height: "1.25rem", color: "#00ff88" }} />
            <span style={{ fontSize: "0.875rem", fontWeight: "600" }}>
              WhatsApp Analyzer
            </span>
          </div>
          <span style={{ fontSize: "0.75rem", color: "#888", fontFamily: "monospace" }}>v1.0</span>
        </div>
      </nav>

      {/* Hero */}
      <section style={{ maxWidth: "80rem", margin: "0 auto", padding: "4rem 1rem" }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ padding: "0.5rem 0.75rem", border: "1px solid #333", backgroundColor: "#2a2a3e", borderRadius: "9999px", fontSize: "0.75rem", color: "#aaa", display: "inline-flex", alignItems: "center", gap: "0.375rem" }}>
            <div style={{ width: "0.375rem", height: "0.375rem", borderRadius: "50%", backgroundColor: "#00ff88" }} />
            100% private, processed in your browser
          </div>

          <h1 style={{ marginTop: "1.5rem", fontSize: "3rem", fontWeight: "700", lineHeight: "1.2", color: "#f0f0f0" }}>
            Analyze Your WhatsApp <span style={{ color: "#00ff88" }}>Group Chats</span>
          </h1>

          <p style={{ marginTop: "1rem", maxWidth: "42rem", fontSize: "1rem", color: "#aaa", lineHeight: "1.6" }}>
            Upload your exported WhatsApp chat and get instant analytics on activity patterns, emotions, toxicity, spam detection, and group health.
          </p>

          {/* Upload */}
          <div style={{ marginTop: "2.5rem", width: "100%", maxWidth: "28rem" }}>
            <FileUpload onFileLoaded={handleFileLoaded} isLoading={isLoading} />
            
            {/* Progress */}
            {isLoading && progress > 0 && (
              <div style={{ marginTop: "1.5rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.875rem" }}>
                  <span style={{ color: "#aaa" }}>Analyzing...</span>
                  <span style={{ fontFamily: "monospace", fontSize: "0.75rem", color: "#00ff88" }}>{progress}%</span>
                </div>
                <div style={{ height: "0.5rem", width: "100%", borderRadius: "9999px", backgroundColor: "#2a2a3e", overflow: "hidden" }}>
                  <div
                    style={{
                      height: "100%",
                      backgroundColor: "#00ff88",
                      width: `${progress}%`,
                      transition: "width 0.3s ease-out"
                    }}
                  />
                </div>
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={{ marginTop: "1.5rem", padding: "1rem", borderRadius: "0.5rem", border: "1px solid #ff4444", backgroundColor: "#3a1a1a" }}>
                <p style={{ fontSize: "0.875rem", fontWeight: "500", color: "#ff4444" }}>Error</p>
                <p style={{ fontSize: "0.875rem", color: "#ff6666", marginTop: "0.25rem" }}>{error}</p>
              </div>
            )}
          </div>

          {/* How to export */}
          <div style={{ marginTop: "2rem", borderRadius: "0.5rem", border: "1px solid #333", backgroundColor: "#2a2a3e", padding: "1rem", maxWidth: "28rem", textAlign: "left" }}>
            <p style={{ fontSize: "0.75rem", fontWeight: "500", marginBottom: "0.5rem" }}>How to export WhatsApp chat:</p>
            <ol style={{ fontSize: "0.75rem", color: "#aaa", display: "flex", flexDirection: "column", gap: "0.25rem", marginLeft: "1rem" }}>
              <li>Open the group chat</li>
              <li>Tap group name → More → Export chat</li>
              <li>Choose "Without media"</li>
              <li>Save as .txt and upload here</li>
            </ol>
          </div>
        </div>
      </section>

      {/* Features */}
      <section style={{ borderTop: "1px solid #333", backgroundColor: "#242436", padding: "4rem 1rem" }}>
        <div style={{ maxWidth: "80rem", margin: "0 auto" }}>
          <h2 style={{ textAlign: "center", fontSize: "0.875rem", fontWeight: "500", textTransform: "uppercase", letterSpacing: "0.1em", color: "#aaa" }}>
            Features
          </h2>
          <div style={{ marginTop: "2rem", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
            {FEATURES.map((feature, i) => (
              <div key={i} style={{ borderRadius: "0.75rem", border: "1px solid #333", backgroundColor: "#2a2a3e", padding: "1.25rem" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "2.25rem", height: "2.25rem", borderRadius: "0.5rem", backgroundColor: "rgba(0, 255, 136, 0.1)" }}>
                  <feature.icon style={{ width: "1rem", height: "1rem", color: "#00ff88" }} />
                </div>
                <h3 style={{ marginTop: "0.75rem", fontSize: "0.875rem", fontWeight: "600", color: "#f0f0f0" }}>{feature.title}</h3>
                <p style={{ marginTop: "0.25rem", fontSize: "0.75rem", color: "#aaa" }}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: "1px solid #333", padding: "1.5rem 1rem" }}>
        <div style={{ maxWidth: "80rem", margin: "0 auto" }}>
          <p style={{ textAlign: "center", fontSize: "0.75rem", color: "#aaa" }}>
            Your data never leaves your browser. All processing is local.
          </p>
        </div>
      </footer>
    </div>
  );
}
