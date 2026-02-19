import { useCallback, useState } from "react";
import { parseWhatsAppChat } from "@/lib/whatsapp-parser";
import { analyzeChat } from "@/lib/chat-analyzer";
import type { ChatMessage, AnalysisResult } from "@/lib/whatsapp-parser";

export function useWorkerAnalyzer() {
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const parseChat = useCallback(
    (content: string): Promise<ChatMessage[]> => {
      return new Promise((resolve, reject) => {
        try {
          setProgress(10);
          setError(null);
          
          setTimeout(() => {
            setProgress(30);
          }, 50);

          const messages = parseWhatsAppChat(content);
          
          setTimeout(() => {
            setProgress(70);
          }, 100);

          if (!messages || messages.length === 0) {
            reject(new Error("No valid messages found in the chat export"));
            return;
          }

          setProgress(100);
          resolve(messages);
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : "Failed to parse chat";
          setError(errorMsg);
          reject(new Error(errorMsg));
        }
      });
    },
    []
  );

  const analyzeMessages = useCallback(
    (messages: ChatMessage[]): Promise<AnalysisResult> => {
      return new Promise((resolve, reject) => {
        try {
          setProgress(40);
          setError(null);
          
          setTimeout(() => {
            setProgress(60);
          }, 50);

          const result = analyzeChat(messages);
          
          setTimeout(() => {
            setProgress(100);
          }, 100);

          if (!result) {
            reject(new Error("Analysis failed"));
            return;
          }

          resolve(result);
        } catch (err) {
          const errorMsg = err instanceof Error ? err.message : "Analysis failed";
          setError(errorMsg);
          reject(new Error(errorMsg));
        }
      });
    },
    []
  );

  const parseAndAnalyze = useCallback(
    async (content: string): Promise<{ result: AnalysisResult; messages: ChatMessage[] }> => {
      try {
        setError(null);
        setProgress(0);

        // Parse the chat
        const messages = await parseChat(content);
        
        if (!messages || messages.length === 0) {
          throw new Error("No valid messages found in the chat export");
        }

        // Analyze the messages
        const result = await analyzeMessages(messages);

        if (!result) {
          throw new Error("Analysis returned empty result");
        }

        return { result, messages };
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Processing failed";
        setError(errorMsg);
        throw err;
      }
    },
    [parseChat, analyzeMessages]
  );

  const terminate = useCallback(() => {
    // No cleanup needed in this implementation
  }, []);

  return {
    parseAndAnalyze,
    progress,
    error,
    terminate,
  };
}
