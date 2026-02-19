import { analyzeSentimentKeyword } from "@/lib/ai-sentiment";
import type { SentimentAnalysis } from "@/lib/extended-types";

export const runtime = "nodejs";

interface RequestBody {
  content: string;
}

export async function POST(request: Request) {
  try {
    const body: RequestBody = await request.json();

    if (!body.content || typeof body.content !== "string") {
      return Response.json(
        { error: "Missing or invalid content field" },
        { status: 400 }
      );
    }

    // Currently using keyword-based analysis
    // Can be extended to use Claude, Groq, or other LLMs
    const sentiment = analyzeSentimentKeyword(body.content);

    return Response.json(sentiment as SentimentAnalysis, {
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Sentiment analysis error:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Internal server error",
      },
      { status: 500 }
    );
  }
}
