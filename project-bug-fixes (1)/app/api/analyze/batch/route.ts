import { batchAnalyzeSentiment } from "@/lib/ai-sentiment";
import { batchAnalyzeToxicity } from "@/lib/ai-toxicity";
import { batchAnalyzeSpam } from "@/lib/ai-spam";

export const runtime = "nodejs";

interface BatchRequestBody {
  messages: string[];
  type: "sentiment" | "toxicity" | "spam";
}

export async function POST(request: Request) {
  try {
    const body: BatchRequestBody = await request.json();

    if (!Array.isArray(body.messages) || body.messages.length === 0) {
      return Response.json(
        { error: "Missing or invalid messages array" },
        { status: 400 }
      );
    }

    if (!["sentiment", "toxicity", "spam"].includes(body.type)) {
      return Response.json(
        { error: "Invalid analysis type" },
        { status: 400 }
      );
    }

    let results;

    switch (body.type) {
      case "sentiment":
        results = await batchAnalyzeSentiment(body.messages, false);
        break;
      case "toxicity":
        results = await batchAnalyzeToxicity(body.messages, false);
        break;
      case "spam":
        results = await batchAnalyzeSpam(body.messages, false);
        break;
    }

    return Response.json(results, {
      headers: {
        "Content-Type": "application/json",
      },
    });
  } catch (error) {
    console.error("Batch analysis error:", error);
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
